/**
 * The market hall's floor is the shoppers': nobody but a trader is ever
 * behind a counter, and nothing in front of one is any further off for it.
 */
import { describe, expect, it } from 'vitest';
import {
  BEHIND_COUNTERS,
  MARKET_HALL_CROWD,
  MARKET_HALL_INTERIOR as HALL,
  MARKET_STALLS,
  MOVEMENT,
} from '@roomate/content';
import { findPath, navGridFor } from '../ai/navigate.js';
import { isWalkable } from './collision.js';
import { buildObstacles } from './obstacles.js';

const FLOOR = buildObstacles(HALL);
const CELL_M = 0.1;
const key = (i: number, k: number): string => `${String(i)},${String(k)}`;
const free = (x: number, z: number): boolean => isWalkable(x, z, MOVEMENT.radius, FLOOR);

/** Every spot he can walk to from just inside the street door. */
const reached = ((): ReadonlySet<string> => {
  const start = [120, 122] as const;
  const seen = new Set([key(...start)]);
  const cells: (readonly [number, number])[] = [start];
  for (const [i, k] of cells)
    for (const [di, dk] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const [x, z] = [i + di, k + dk];
      if (seen.has(key(x, z)) || !free(x * CELL_M, z * CELL_M)) continue;
      seen.add(key(x, z));
      cells.push([x, z]);
    }
  return seen;
})();
const near = (x: number, z: number, within: number): boolean =>
  [...reached].some((cell) => {
    const [i = 0, k = 0] = cell.split(',').map(Number);
    return Math.hypot(i * CELL_M - x, k * CELL_M - z) < within;
  });

type Behind = (typeof BEHIND_COUNTERS)[number];
const inside = ({ x, z, long, deep }: Behind, at: { x: number; z: number }): boolean =>
  Math.abs(at.x - x) < long / 2 && Math.abs(at.z - z) < deep / 2;

describe('the floor of the market hall', () => {
  it.each(BEHIND_COUNTERS)('has none behind the counters at $name', (behind) => {
    for (let x = -behind.long / 2; x <= behind.long / 2; x += CELL_M / 2)
      for (let z = -behind.deep / 2; z <= behind.deep / 2; z += CELL_M / 2)
        expect(free(behind.x + x, behind.z + z)).toBe(false);
  });

  it('comes to the front of every counter, to every shopper, to every chair, and to the door', () => {
    for (const { id, x, z, width, depth, facing } of MARKET_STALLS)
      for (const share of [-0.4, 0, 0.4]) {
        const front = z + (facing === 0 ? 1 : -1) * (depth / 2 + 0.5);
        expect(near(x + width * share, front, 0.2), id).toBe(true);
      }
    for (const { id, interactAt, restAt } of HALL.objects)
      for (const at of [interactAt, ...(restAt ?? [])])
        if (at !== undefined) expect(near(at.x, at.z, 0.8), id).toBe(true);
    const { visitors, bustle } = MARKET_HALL_CROWD;
    for (const at of [...visitors.flatMap(({ stand }) => stand ?? []), ...(bustle?.spots ?? [])])
      expect(near(at.x, at.z, 0.2)).toBe(true);
  });

  it('has no corner he could stand in and not walk out of', () => {
    const shut: string[] = [];
    for (let i = 3; i < HALL.width / CELL_M - 3; i += 1)
      for (let k = 3; k < HALL.depth / CELL_M - 3; k += 1)
        if (free(i * CELL_M, k * CELL_M) && !reached.has(key(i, k))) shut.push(key(i, k));
    expect(shut).toEqual([]);
  });

  it('leads round an island and never through it', () => {
    const north = { x: 7.4, z: 3.4 };
    const south = { x: 7.4, z: 7.3 };
    const path = findPath(navGridFor(HALL), north, south);
    expect(path.length).toBeGreaterThan(0);
    for (const at of path) expect(BEHIND_COUNTERS.some((behind) => inside(behind, at))).toBe(false);
  });

  it('keeps every trader at their post and nobody else there', () => {
    const { posted, visitors, bustle } = MARKET_HALL_CROWD;
    for (const trader of posted)
      expect(
        BEHIND_COUNTERS.some((behind) => inside(behind, trader)),
        trader.id,
      ).toBe(true);
    const others = [...visitors.flatMap(({ stand }) => stand ?? []), ...(bustle?.spots ?? [])];
    for (const at of others)
      expect(BEHIND_COUNTERS.some((behind) => inside(behind, at))).toBe(false);
  });
});
