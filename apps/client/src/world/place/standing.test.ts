/** Where he stood may be no floor by the time he is back: he is put on the nearest there is, with the room before him. */
import { describe, expect, it } from 'vitest';
import { BEHIND_COUNTERS, INTERIORS, MARKET_HALL_INTERIOR } from '@roomate/content';
import { buildObstacles, findPath, navGridFor } from '@roomate/sim';
import { onFreeFloor } from './standing.ts';

describe('coming back to where he stood', () => {
  it.each(BEHIND_COUNTERS)('puts nobody down behind the counters at $name', ({ x, z, long }) => {
    expect(Object.values(INTERIORS)).toContain(MARKET_HALL_INTERIOR);
    const floor = buildObstacles(MARKET_HALL_INTERIOR);
    for (const share of [-0.45, -0.2, 0, 0.2, 0.45]) {
      const at = onFreeFloor({ x: x + long * share, z, facing: 0 }, floor);
      if (at === null) throw new Error('no floor near');
      expect(
        BEHIND_COUNTERS.some(
          (one) => Math.abs(at.x - one.x) < one.long / 2 && Math.abs(at.z - one.z) < one.deep / 2,
        ),
      ).toBe(false);
      expect(
        findPath(navGridFor(MARKET_HALL_INTERIOR), at, { x: 12, z: 12 }).length,
      ).toBeGreaterThan(0);
    }
  });
});
