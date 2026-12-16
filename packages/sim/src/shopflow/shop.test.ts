import { describe, expect, it } from 'vitest';
import { SHOP_FLOW, type FlowSpot, type PlaceFlowSpots } from '@roomate/content';
import { runShop, shopAt, stockAt, type ShopRun } from './shop.js';

const spot = (x: number, z: number, facing = 0): FlowSpot => ({ x, z, facing });

/** A corner shop: one till by the door, four shelves, a stockroom at the back. */
const CORNER: PlaceFlowSpots = {
  placeId: 'test-corner',
  brandId: 'test',
  door: spot(0, 0, Math.PI),
  stockroom: spot(0, 9),
  tills: [
    {
      ...spot(1.5, 1.6, Math.PI / 2),
      id: 'till-1',
      cashier: spot(2.4, 1.6, -Math.PI / 2),
      queue: [spot(1.5, 2.4), spot(1.5, 3.1), spot(1.5, 3.8)],
    },
  ],
  shelves: [
    { ...spot(-2, 3, -Math.PI / 2), id: 'a', holds: ['tea', 'biscuits'], capacity: 6 },
    { ...spot(-2, 5, -Math.PI / 2), id: 'b', holds: ['soap'], capacity: 4 },
    { ...spot(2, 6, Math.PI / 2), id: 'c', holds: ['noodles', 'rice'], capacity: 5 },
    { ...spot(-2, 7, -Math.PI / 2), id: 'd', holds: ['milk'], capacity: 3 },
  ],
};

/** A supermarket: three tills in a row, a long queue lane each, eight aisles' worth of shelves. */
const SUPERMARKET: PlaceFlowSpots = {
  placeId: 'test-super',
  brandId: 'test',
  door: spot(0, 0, Math.PI),
  stockroom: spot(0, 30),
  tills: [-4, 0, 4].map((x, i) => ({
    ...spot(x, 3, Math.PI),
    id: `till-${i}`,
    cashier: spot(x + 1, 2.4, 0),
    queue: [spot(x, 3.8), spot(x, 4.5), spot(x, 5.2), spot(x, 5.9)],
  })),
  shelves: Array.from({ length: 16 }, (_, i) => ({
    ...spot((i % 2 === 0 ? -1 : 1) * 3, 8 + Math.floor(i / 2) * 2.5, 0),
    id: `s${i}`,
    holds: [`item-${i}`],
    capacity: 8,
  })),
};

/** The corner shop with a counter across the back and a gondola down the middle. */
const FITTED: PlaceFlowSpots = {
  ...CORNER,
  placeId: 'test-fitted',
  blocked: [
    { x: 0, z: 8, halfX: 1.4, halfZ: 0.35 },
    { x: 0, z: 4.5, halfX: 0.3, halfZ: 1.6 },
  ],
};

const OPTIONS = { seed: 7, shoppers: 40, everyS: 6, staff: 1, checkEveryS: 10, untilS: 400 };

function frames(run: ShopRun, step = 0.25): ReturnType<typeof shopAt>[] {
  const out: ReturnType<typeof shopAt>[] = [];
  for (let t = 0; t <= run.untilS; t += step) out.push(shopAt(run, t));
  return out;
}

describe.each([CORNER, SUPERMARKET, FITTED])('a day of shopping at $placeId', (place) => {
  const run = runShop(place, OPTIONS);

  it('is the same day every time from the same seed', () => {
    expect(runShop(place, OPTIONS)).toEqual(run);
  });

  it('never takes from an empty shelf or fills one past full', () => {
    for (const shelf of place.shelves) {
      for (const e of run.events.filter((x) => x.shelfId === shelf.id)) {
        const n = stockAt(place, run.events, shelf.id, e.at);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(shelf.capacity);
      }
    }
  });

  it('has shoppers who pick things up, some who put them back, and sales at the tills', () => {
    expect(run.events.some((e) => e.kind === 'take')).toBe(true);
    expect(run.events.some((e) => e.kind === 'return')).toBe(true);
    expect(run.sales.length).toBeGreaterThan(OPTIONS.shoppers / 3);
  });

  it('pays for exactly what was picked up and kept', () => {
    for (const sale of run.sales) {
      const took = run.events.filter((e) => e.who === sale.who);
      const net = took.reduce((n, e) => n - e.delta, 0);
      expect(net).toBe(1);
    }
  });

  it('serves one at a time at each till, and keeps the queue in its spots', () => {
    for (const f of frames(run)) {
      const paying = f.people.filter((p) => p.activity === 'pay');
      for (const till of place.tills) {
        expect(paying.filter((p) => p.x === till.x && p.z === till.z).length).toBeLessThanOrEqual(
          1,
        );
      }
      const queued = f.people.filter((p) => p.activity === 'queue');
      const spots = new Set(queued.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`));
      expect(spots.size).toBe(queued.length);
    }
  });

  it('keeps a cashier at every till the whole day', () => {
    for (const f of frames(run, 5)) {
      expect(f.people.filter((p) => p.role === 'cashier').length).toBe(place.tills.length);
    }
  });

  it('restocks a shelf that runs low, carrying the stock out from the stockroom', () => {
    const fills = run.events.filter((e) => e.kind === 'fill');
    expect(fills.length).toBeGreaterThan(0);
    for (const fill of fills) {
      const f = shopAt(run, fill.at - 0.01);
      const stacker = f.people.find((p) => p.id === fill.who);
      expect(stacker?.activity).toBe('stack');
      expect(stacker?.carrying).toBe('stock');
    }
  });

  it('only holds an item between taking it and paying or putting it back', () => {
    for (const f of frames(run)) {
      for (const p of f.people.filter((x) => x.role === 'shopper')) {
        if (p.activity === 'browse') expect(p.carrying).toBeNull();
        if (p.activity === 'queue' || p.activity === 'pay') expect(p.carrying).not.toBeNull();
      }
    }
  });

  it("walks at a shopper's pace", () => {
    for (const f of frames(run)) {
      for (const p of f.people) {
        expect(p.speed).toBeLessThanOrEqual(Math.max(SHOP_FLOW.walkMps, SHOP_FLOW.staffMps) + 1e-6);
      }
    }
  });
});

describe('a fitted shop', () => {
  const run = runShop(FITTED, OPTIONS);

  it('walks everybody round its counter and its gondola, never through them', () => {
    const blocks = FITTED.blocked ?? [];
    let walked = 0;
    for (const frame of frames(run, 0.1)) {
      for (const p of frame.people) {
        if (p.speed > 0) walked += 1;
        for (const b of blocks) {
          const into = Math.abs(p.x - b.x) < b.halfX && Math.abs(p.z - b.z) < b.halfZ;
          expect(into, `${p.id} in a fixture at ${p.x.toFixed(2)},${p.z.toFixed(2)}`).toBe(false);
        }
      }
    }
    expect(walked).toBeGreaterThan(0);
  });

  it('takes longer over a walk round a fixture than the straight line would', () => {
    const staff = run.people.find((p) => p.role === 'staff');
    const turned = staff?.legs.find((l) => (l.via?.length ?? 0) > 0);
    expect(turned).toBeDefined();
    if (turned === undefined) return;
    const straight = Math.hypot(turned.b.x - turned.a.x, turned.b.z - turned.a.z);
    expect((turned.to - turned.from) * SHOP_FLOW.staffMps).toBeGreaterThan(straight);
  });
});
