import { describe, expect, it } from 'vitest';
import { MARKET_HALL_INTERIOR } from './marketHall.js';
import { MARKET_STALLS } from './marketHallDressing.js';
import { MARKET_HALL_CROWD } from './marketHallPeople.js';

const { objects, width, depth } = MARKET_HALL_INTERIOR;
const solid = objects.filter((one) => one.solid && (one.elevation ?? 0) < 1);

/** Half a lane two people pass in, and the room somebody standing takes up. */
const HALF_LANE_M = 0.6;
const BODY_M = 0.25;
const CELL_M = 0.1;

const standing = [
  ...MARKET_HALL_CROWD.posted,
  ...MARKET_HALL_CROWD.visitors.flatMap(({ stand }) => stand ?? []),
];

/** Whether a lane's width is clear round a point, with every trader and shopper in place. */
function clear(x: number, z: number): boolean {
  if (x < HALF_LANE_M || z < HALF_LANE_M || x > width - HALF_LANE_M || z > depth - HALF_LANE_M)
    return false;
  const inThing = solid.some((one) => {
    const turned = Math.round(one.rotation / 90) % 2 !== 0;
    const [w, d] = turned ? [one.depth, one.width] : [one.width, one.depth];
    const out = Math.hypot(
      Math.max(0, Math.abs(x - one.x) - w / 2),
      Math.max(0, Math.abs(z - one.z) - d / 2),
    );
    return out < HALF_LANE_M;
  });
  return (
    !inThing && standing.every((one) => Math.hypot(one.x - x, one.z - z) >= HALF_LANE_M + BODY_M)
  );
}

/** Everywhere the lane reaches from the door. */
function reached(): (x: number, z: number, within: number) => boolean {
  const key = (i: number, k: number): string => `${String(i)},${String(k)}`;
  const start = [Math.round(12 / CELL_M), Math.round(12.2 / CELL_M)] as const;
  const seen = new Set([key(...start)]);
  const cells: (readonly [number, number])[] = [start];
  for (const [i, k] of cells)
    for (const [di, dk] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const next = [i + di, k + dk] as const;
      if (seen.has(key(...next)) || !clear(next[0] * CELL_M, next[1] * CELL_M)) continue;
      seen.add(key(...next));
      cells.push(next);
    }
  return (x, z, within) =>
    cells.some(([i, k]) => Math.hypot(i * CELL_M - x, k * CELL_M - z) < within);
}

describe('the market hall', () => {
  it('lets two people pass on the way to every stall and to the counter, traders and shoppers in place', () => {
    const lane = reached();
    const missed = MARKET_STALLS.filter((stall) => {
      const front = stall.z + (stall.facing === 0 ? 1 : -1) * (stall.depth / 2);
      /* Somebody may stand at the middle of it: along the rest of its front there is room. */
      return ![-0.4, 0, 0.4].some((share) => lane(stall.x + stall.width * share, front, 1));
    });
    expect(missed.map(({ id }) => id)).toEqual([]);
    expect(lane(12, 2.7, 0.4)).toBe(true);
  });

  it('has a trader behind every stall, facing whoever buys', () => {
    for (const stall of MARKET_STALLS) {
      const keeper = MARKET_HALL_CROWD.posted.find(({ id }) => id === `market-keeper-${stall.id}`);
      expect(keeper?.facing, stall.id).toBe(stall.facing);
      const behind = (stall.z - (keeper?.z ?? 0)) * (stall.facing === 0 ? 1 : -1);
      expect(behind, stall.id).toBeGreaterThan(stall.depth / 2 + BODY_M);
    }
  });

  it('is full of stalls from the door: none further off than a street is wide', () => {
    for (const side of [-1, 1])
      expect(
        MARKET_STALLS.some(
          (one) => (one.x - 12) * side > 0 && Math.hypot(one.x - 12, one.z - 12.2) < 6,
        ),
      ).toBe(true);
  });
});
