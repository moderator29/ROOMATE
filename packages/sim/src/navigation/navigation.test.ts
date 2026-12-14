/**
 * Distance, time, hours and discovery: real numbers, nearest first.
 */

import { describe, expect, it } from 'vitest';
import { CORNER_SHOP, LAMPSIDE, MARKET_BUILDING, SEED_CITY, SHOWROOM } from '@roomate/content';
import { discover, filtersPresent, searchScore } from './discover.js';
import { minutesAtSpeed, straightMetres, walkRoute, type StreetNetwork } from './distance.js';
import { isOpenAt, openStateAt } from './hours.js';
import { buildRegistry, defaultRegistryInput } from './registry.js';

/** Two streets crossing at the origin, like a plus sign. */
const PLUS: StreetNetwork = {
  lines: [
    { from: { x: -100, z: 0 }, to: { x: 100, z: 0 } },
    { from: { x: 0, z: -100 }, to: { x: 0, z: 100 } },
  ],
  reachM: 20,
};

describe('walking distance', () => {
  it('goes round the corner, not through the block', () => {
    const route = walkRoute(PLUS, { x: 50, z: 5 }, { x: 5, z: 50 });
    expect(route.basis).toBe('street');
    // 5 to the street, 50 to the junction, 50 up, 5 to the door.
    expect(route.metres).toBeCloseTo(110, 5);
    expect(route.metres).toBeGreaterThan(straightMetres({ x: 50, z: 5 }, { x: 5, z: 50 }));
    expect(route.points[0]).toEqual({ x: 50, z: 5 });
    expect(route.points[route.points.length - 1]).toEqual({ x: 5, z: 50 });
  });

  it('walks straight along one street', () => {
    const route = walkRoute(PLUS, { x: -40, z: 2 }, { x: 40, z: 2 });
    expect(route.metres).toBeCloseTo(84, 5);
  });

  it('says so when it has to fall back to the straight line', () => {
    const far = walkRoute(PLUS, { x: 0, z: 0 }, { x: 400, z: 300 });
    expect(far.basis).toBe('straight');
    expect(far.metres).toBe(500);
    expect(walkRoute(null, { x: 0, z: 0 }, { x: 3, z: 4 }).metres).toBe(5);
  });

  it('turns metres into sim minutes at a speed', () => {
    expect(minutesAtSpeed(4600, 4.6)).toBeCloseTo(60, 5);
    expect(minutesAtSpeed(100, 0)).toBe(0);
  });
});

describe('opening hours', () => {
  it('opens and shuts within a day', () => {
    const hours = { opens: 8 * 60, closes: 20 * 60 };
    expect(isOpenAt(hours, 7 * 60 + 59)).toBe(false);
    expect(isOpenAt(hours, 8 * 60)).toBe(true);
    expect(isOpenAt(hours, 20 * 60)).toBe(false);
    expect(openStateAt(hours, 9 * 60)).toEqual({ open: true, changesAt: 20 * 60 });
    expect(openStateAt(hours, 21 * 60)).toEqual({ open: false, changesAt: 8 * 60 });
  });

  it('stays open across midnight for a late bar', () => {
    const late = { opens: 22 * 60, closes: 4 * 60 };
    expect(isOpenAt(late, 23 * 60)).toBe(true);
    expect(isOpenAt(late, 2 * 60)).toBe(true);
    expect(isOpenAt(late, 12 * 60)).toBe(false);
  });

  it('never shuts with no hours', () => {
    expect(openStateAt(null, 3 * 60)).toEqual({ open: true, changesAt: null });
  });
});

describe('discovery', () => {
  const registry = buildRegistry(defaultRegistryInput());

  it('lists what is nearest first, and leaves the areas out', () => {
    const nearCorner = registry.byId.get(CORNER_SHOP)?.point ?? { x: 0, z: 0 };
    const list = discover(registry, { from: nearCorner, city: SEED_CITY }, null, 4.6);
    expect(list[0]?.record.id).toBe(CORNER_SHOP);
    for (let k = 1; k < list.length; k += 1) {
      const prev = list[k - 1];
      const next = list[k];
      if (prev === undefined || next === undefined) continue;
      if (prev.record.status === next.record.status) {
        expect(prev.metres).toBeLessThanOrEqual(next.metres);
      }
    }
    expect(list.some((entry) => entry.record.kind === 'district')).toBe(false);
  });

  it('filters by category', () => {
    const food = discover(
      registry,
      { from: { x: 0, z: 0 }, city: SEED_CITY, filter: 'food' },
      null,
      4.6,
    );
    expect(food.length).toBeGreaterThan(0);
    expect(food.every((entry) => entry.record.filter === 'food')).toBe(true);
    expect(food.some((entry) => entry.record.id === MARKET_BUILDING)).toBe(true);
  });

  it('searches real records by name, purpose, activity and keyword', () => {
    const sofa = discover(
      registry,
      { from: { x: 0, z: 0 }, city: SEED_CITY, search: 'sofa' },
      null,
      4.6,
    );
    expect(sofa[0]?.record.id).toBe(SHOWROOM);
    const doctor = discover(
      registry,
      { from: { x: 0, z: 0 }, city: SEED_CITY, search: 'doctor' },
      null,
      4.6,
    );
    expect(doctor[0]?.record.filter).toBe('health');
    const lamp = discover(
      registry,
      { from: { x: 0, z: 0 }, city: SEED_CITY, search: 'lamps' },
      null,
      4.6,
    );
    expect(lamp.some((entry) => entry.record.id === LAMPSIDE)).toBe(true);
    const shop = registry.byId.get(CORNER_SHOP);
    if (shop === undefined) throw new Error('corner shop missing');
    expect(searchScore(shop, 'zebra piano', registry)).toBe(0);
  });

  it('offers only the filters something stands behind', () => {
    const present = filtersPresent(registry, ['food', 'services', 'transport', 'area']);
    expect(present).toContain('food');
    expect(present).toContain('transport');
    expect(present).not.toContain('services');
    expect(present).not.toContain('area');
  });
});
