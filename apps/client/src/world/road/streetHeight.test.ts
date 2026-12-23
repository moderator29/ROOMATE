/**
 * Walked, not looked up: from the road, over the kerb, to every shop door on
 * Market Row and right across the square. No step is higher than a kerb, the
 * ground is never missing, and it is always where the street draws it.
 */

import { describe, expect, it } from 'vitest';
import { KERB, SQUARE_SURFACE_Y } from '@roomate/content';
import { blockGround, facingRadians, streetHeight, streetHoles } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { districtRoads } from './districtRoads.ts';
import { drawnTop } from './drawnGround.testkit.ts';

const STEP_M = 0.05;
const CLOSE_M = 0.03;
const HAIR_M = 0.001;
/** From where the plan stands a raccoon to go in, to the shop front. */
const SILL_M = 1.1;

const roads = districtRoads(MARKET_ROW_LAYOUT);
const height = streetHeight(roads, MARKET_ROW_LAYOUT);
const drawn = drawnTop(roads, blockGround(MARKET_ROW_LAYOUT));

interface Walk {
  readonly faults: readonly string[];
  readonly heights: readonly number[];
}

function walk(from: { x: number; z: number }, to: { x: number; z: number }): Walk {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / STEP_M);
  const faults: string[] = [];
  const heights: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const z = from.z + ((to.z - from.z) * i) / steps;
    const at = `(${x.toFixed(2)}, ${z.toFixed(2)})`;
    const y = height(x, z);
    const before = heights.at(-1);
    const top = drawn(x, z);
    if (top === null) faults.push(`${at}: nothing drawn`);
    /* Dead on the kerb's face the ground is both heights at once, so a hair either side counts. */
    else if ([0, -HAIR_M, HAIR_M].every((d) => Math.abs(top - height(x + d, z + d)) > CLOSE_M)) {
      faults.push(`${at}: said ${y.toFixed(3)}, drawn ${top.toFixed(3)}`);
    }
    if (before !== undefined && Math.abs(y - before) > KERB.height + 1e-6) {
      faults.push(`${at}: a step of ${(y - before).toFixed(3)}`);
    }
    heights.push(y);
  }
  return { faults, heights };
}

describe('the height of the street', () => {
  it('leads from the road to every shop door with one kerb and no hole', () => {
    const faults: string[] = [];
    let doors = 0;
    for (const building of MARKET_ROW_LAYOUT.buildings) {
      const turn = facingRadians(building.facing);
      const door = building.entrance;
      /* Out to the middle of whichever road the door looks onto. */
      let out = 0;
      while (out < 14 && height(door.x + Math.sin(turn) * out, door.z + Math.cos(turn) * out) > 0) {
        out += STEP_M;
      }
      if (out >= 14) continue;
      doors += 1;
      const road = {
        x: door.x + Math.sin(turn) * (out + 2),
        z: door.z + Math.cos(turn) * (out + 2),
      };
      /* On to the door itself: a raccoon goes in from a pace out, where a corner's dropped kerb still slopes. */
      const sill = { x: door.x - Math.sin(turn) * SILL_M, z: door.z - Math.cos(turn) * SILL_M };
      const { faults: found, heights } = walk(road, sill);
      faults.push(...found.map((f) => `${building.id} ${f}`));
      if (heights[0] !== 0) faults.push(`${building.id}: does not start on the road`);
      if (heights.at(-1) !== KERB.height)
        faults.push(`${building.id}: the door is not on the paving`);
    }
    expect(doors).toBeGreaterThan(20);
    expect(faults.length, faults.slice(0, 20).join('\n')).toBe(0);
  });

  it('leads into the square and out of the other side, both ways', () => {
    const square = MARKET_ROW_LAYOUT.square;
    expect(square).not.toBeNull();
    if (square === null) return;
    const x = square.x + square.width / 2;
    const z = square.z + square.depth / 2;
    expect(height(x, z)).toBe(SQUARE_SURFACE_Y);
    const [w, d] = [square.width / 2 + 9, square.depth / 2 + 9];
    for (const [a, b] of [
      [
        { x: x - w, z },
        { x: x + w, z },
      ],
      [
        { x, z: z - d },
        { x, z: z + d },
      ],
    ] as const) {
      const { faults, heights } = walk(a, b);
      expect(faults.length, faults.slice(0, 20).join('\n')).toBe(0);
      expect(heights[0]).toBe(0);
      expect(heights.at(-1)).toBe(0);
    }
  });

  it('has no hole anywhere on Market Row', () => {
    const { arena } = MARKET_ROW_LAYOUT.obstacles;
    const holes = streetHoles(roads, MARKET_ROW_LAYOUT, arena);
    expect(holes.length, JSON.stringify(holes.slice(0, 12))).toBe(0);
  });

  it('refuses a district that lists no slabs, and finds the one a district forgot', () => {
    expect(() => streetHeight(roads, { blocks: [] })).toThrow(/lists no blocks/);
    const { arena } = MARKET_ROW_LAYOUT.obstacles;
    const forgot = { blocks: MARKET_ROW_LAYOUT.blocks.slice(1) };
    expect(streetHoles(roads, forgot, arena).length).toBeGreaterThan(100);
  });
});
