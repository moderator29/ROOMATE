/**
 * The carriageway has to fit what we put on it.
 *
 * `lanes.ts` decides where traffic drives and `generate.ts` decides where
 * cars park, and until 8 December neither knew about the other: the near
 * lane's centre line landed 4.2 m from the block edge and the parked row
 * 4.1 m from it, so the traffic drove through the parked cars. On screen
 * that is a pile-up, and no amount of better geometry would have fixed it.
 *
 * This is the arithmetic that stops it coming back. It lives here because
 * the lanes are a client concern and the layout is a world one, and this is
 * the only place that can see both.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, VEHICLE_KINDS } from '@roomate/content';
import type { TrafficLane } from '@roomate/sim';
import { generateDistrict } from '@roomate/world';
import { lanesOfDistrict } from './lanes.ts';

const layout = generateDistrict(MARKET_ROW);
const lanes = lanesOfDistrict(layout);
const parked = layout.dressing.filter((piece) => piece.kind === 'car');

/** The widest thing that can be parked, and the widest that can drive past it. */
const WIDEST = Math.max(...VEHICLE_KINDS.map((kind) => kind.width));

/** Distance from a point to a lane's centre line, as a segment not a line. */
function toLane(
  point: { readonly x: number; readonly z: number },
  lane: TrafficLane,
): number {
  const dx = lane.toX - lane.fromX;
  const dz = lane.toZ - lane.fromZ;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared === 0) return Math.hypot(point.x - lane.fromX, point.z - lane.fromZ);
  const t = Math.max(
    0,
    Math.min(1, ((point.x - lane.fromX) * dx + (point.z - lane.fromZ) * dz) / lengthSquared),
  );
  return Math.hypot(point.x - (lane.fromX + t * dx), point.z - (lane.fromZ + t * dz));
}

describe('the carriageway fits the traffic and the parking', () => {
  it('has lanes and parked cars to compare', () => {
    expect(lanes.length).toBeGreaterThan(8);
    expect(parked.length).toBeGreaterThan(40);
  });

  it('never runs a lane through a parked car', () => {
    let closest = Number.POSITIVE_INFINITY;
    for (const car of parked) {
      for (const lane of lanes) closest = Math.min(closest, toLane(car, lane));
    }
    /* Two vehicles touch when their centre lines are a width apart. */
    expect(closest).toBeGreaterThan(WIDEST);
  });

  it('keeps the parked row off the pavement', () => {
    for (const block of layout.blocks) {
      for (const car of parked) {
        const insideX = car.x > block.x && car.x < block.x + block.width;
        const insideZ = car.z > block.z && car.z < block.z + block.depth;
        expect(insideX && insideZ).toBe(false);
      }
    }
  });
});
