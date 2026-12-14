import { describe, expect, it } from 'vitest';
import { PEOPLE_PLACEMENT } from '@roomate/content';
import { hasRoom, seatFirst, standAt } from './placement.js';

const indoor = PEOPLE_PLACEMENT.indoor;

describe('seatFirst', () => {
  const bench = [0, 0.6, 1.2, 1.8].map((x, i) => ({ key: `b#${i}`, x, z: 0 }));

  it('leaves a seat between strangers while it can', () => {
    const first = seatFirst(bench, new Set(), [], indoor);
    expect(first?.key).toBe('b#0');
    const second = seatFirst(bench, new Set(['b#0']), [{ x: 0, z: 0 }], indoor);
    expect(second?.key).toBe('b#2');
  });

  it('fills in once there is no gap left, and says so when full', () => {
    const taken = new Set(['b#0', 'b#2']);
    const sat = [bench[0] ?? { x: 0, z: 0 }, bench[2] ?? { x: 1.2, z: 0 }];
    expect(seatFirst(bench, taken, sat, indoor)?.key).toBe('b#1');
    expect(seatFirst(bench, new Set(bench.map((b) => b.key)), sat, indoor)).toBeNull();
  });
});

describe('standAt', () => {
  it('never stands anybody inside the gap', () => {
    expect(hasRoom({ x: 0, z: 0 }, [{ x: indoor.minGap * 0.9, z: 0 }], indoor)).toBe(false);
    expect(hasRoom({ x: 0, z: 0 }, [{ x: indoor.minGap * 1.1, z: 0 }], indoor)).toBe(true);
  });

  it('caps how many stand near one spot', () => {
    const two = [
      { x: 0.8, z: 0 },
      { x: -0.8, z: 0 },
    ];
    expect(hasRoom({ x: 0, z: 0 }, two, indoor)).toBe(false);
  });

  it('takes the first spot with room that is not blocked', () => {
    const tries = [
      { x: 0, z: 0 },
      { x: 5, z: 0 },
      { x: 10, z: 0 },
    ];
    const standing = [{ x: 0.1, z: 0 }];
    expect(standAt(tries, standing, indoor, (spot) => spot.x === 5)).toEqual({ x: 10, z: 0 });
    expect(standAt(tries, standing, indoor)).toEqual({ x: 5, z: 0 });
  });

  it('keeps the street wider than a room', () => {
    expect(PEOPLE_PLACEMENT.outdoor.minGap).toBeGreaterThan(PEOPLE_PLACEMENT.indoor.minGap);
  });
});
