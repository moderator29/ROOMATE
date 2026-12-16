import { describe, expect, it } from 'vitest';
import { runShop, shopAt } from '@roomate/sim';
import { mallUnitSpots, mallUnitsWithSpots } from './mallUnitSpots.ts';

const UNITS = mallUnitsWithSpots();

describe("the mall's shops, read as flow spots", () => {
  it('finds shops with tills and shelves to run the flows in', () => {
    expect(UNITS.length).toBeGreaterThan(3);
  });

  it.each(UNITS)(
    '%s: a day of shopping runs, with sales, and nobody walks out of the unit',
    (id) => {
      const spots = mallUnitSpots(id);
      if (spots === null) throw new Error('no spots');
      const run = runShop(spots, {
        seed: 3,
        shoppers: 12,
        everyS: 9,
        staff: 1,
        checkEveryS: 10,
        untilS: 240,
      });
      expect(run.sales.length).toBeGreaterThan(0);
      const xs = [spots.door, spots.stockroom, ...spots.shelves, ...spots.tills].map((s) => s.x);
      const zs = [spots.door, spots.stockroom, ...spots.shelves, ...spots.tills].map((s) => s.z);
      const pad = 4;
      for (let t = 0; t <= run.untilS; t += 1) {
        for (const p of shopAt(run, t).people) {
          expect(p.x).toBeGreaterThan(Math.min(...xs) - pad);
          expect(p.x).toBeLessThan(Math.max(...xs) + pad);
          expect(p.z).toBeGreaterThan(Math.min(...zs) - pad);
          expect(p.z).toBeLessThan(Math.max(...zs) + pad);
        }
      }
    },
  );
});

describe("the mall's shops, walked round their fittings", () => {
  it.each(UNITS)('%s: nobody walks through a counter, a shelf or a table', (id) => {
    const spots = mallUnitSpots(id);
    if (spots === null) throw new Error('no spots');
    const blocks = spots.blocked ?? [];
    expect(blocks.length).toBeGreaterThan(0);
    const run = runShop(spots, {
      seed: 5,
      shoppers: 10,
      everyS: 8,
      staff: 1,
      checkEveryS: 10,
      untilS: 200,
    });
    const within = (x: number, z: number): boolean =>
      blocks.some((b) => Math.abs(x - b.x) < b.halfX && Math.abs(z - b.z) < b.halfZ);
    /* Mid-walk: a spot itself may stand against a fixture, so the first and last steps are left out. */
    const endM = 0.35;
    for (const person of run.people) {
      for (const leg of person.legs) {
        const way = [leg.a, ...(leg.via ?? []), leg.b];
        const total = way.reduce((n, q, i) => {
          const p = way[i - 1];
          return p === undefined ? n : n + Math.hypot(q.x - p.x, q.z - p.z);
        }, 0);
        let gone = 0;
        for (let i = 1; i < way.length; i += 1) {
          const p = way[i - 1];
          const q = way[i];
          if (p === undefined || q === undefined) continue;
          const run = Math.hypot(q.x - p.x, q.z - p.z);
          for (let m = 0; m <= run; m += 0.05) {
            const at = gone + m;
            if (at < endM || at > total - endM) continue;
            const x = p.x + ((q.x - p.x) * m) / run;
            const z = p.z + ((q.z - p.z) * m) / run;
            expect(
              within(x, z),
              `${person.id} through a fixture at ${x.toFixed(2)},${z.toFixed(2)}`,
            ).toBe(false);
          }
          gone += run;
        }
      }
    }
  });

  it.each(UNITS)('%s: the stockroom door is clear of the fit', (id) => {
    const spots = mallUnitSpots(id);
    if (spots === null) throw new Error('no spots');
    const { x, z } = spots.stockroom;
    for (const b of spots.blocked ?? []) {
      expect(Math.abs(x - b.x) >= b.halfX || Math.abs(z - b.z) >= b.halfZ).toBe(true);
    }
  });
});
