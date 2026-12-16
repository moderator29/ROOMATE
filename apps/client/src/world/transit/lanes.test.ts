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
import { MARKET_ROW, VEHICLE_KINDS, VEHICLE_LOOK } from '@roomate/content';
import {
  targetVehicleCount,
  trafficCapacity,
  trafficJunctions,
  type TrafficLane,
} from '@roomate/sim';
import { generateDistrict } from '@roomate/world';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { lanesOfDistrict } from './lanes.ts';

const layout = generateDistrict(MARKET_ROW);
const lanes = lanesOfDistrict(layout);
const parked = layout.dressing.filter((piece) => piece.kind === 'car');

/** The widest thing that can be parked, and the widest that can drive past it. */
const WIDEST = Math.max(...VEHICLE_KINDS.map((kind) => kind.width));

/** Distance from a point to a lane's centre line, as a segment not a line. */
function toLane(point: { readonly x: number; readonly z: number }, lane: TrafficLane): number {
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

/*
 * The lane ring's ends (approved 15 December). A vehicle that runs off one
 * end of a lane comes back on at the other: that jump has to happen where
 * no moving vehicle is drawn, which is past `VEHICLE_LOOK.farM` from the
 * eye. The eye is never further out than the district's arena, which is
 * everywhere a raccoon can stand, pavement or road, so every lane end must
 * be more than `farM` from every point of it.
 */
describe('the lane ring wraps out of sight', () => {
  const arena = layout.obstacles.arena;
  const fromArena = (x: number, z: number): number =>
    Math.hypot(
      Math.max(arena.minX - x, 0, x - arena.maxX),
      Math.max(arena.minZ - z, 0, z - arena.maxZ),
    );

  it('puts every wrap point further from anywhere playable than a vehicle is drawn', () => {
    let nearest = Number.POSITIVE_INFINITY;
    for (const lane of lanes) {
      nearest = Math.min(nearest, fromArena(lane.fromX, lane.fromZ), fromArena(lane.toX, lane.toZ));
    }
    expect(nearest).toBeGreaterThan(VEHICLE_LOOK.farM);
  });

  it('keeps every crossing, and so every junction and its lights, where it was', () => {
    const inside = (x: number, z: number): boolean => fromArena(x, z) === 0;
    for (const junction of trafficJunctions(lanes)) {
      expect(inside(junction.x, junction.z)).toBe(true);
    }
    const network = districtRoadNetwork(layout).nodes.filter((node) => node.control === 'signals');
    const ids = new Set(trafficJunctions(lanes, network).map((junction) => junction.id));
    for (const node of network) expect(ids.has(node.id)).toBe(true);
  });

  it('keeps the street’s own order of right of way and its own metres', () => {
    for (const lane of lanes) {
      expect(lane.streetM).toBeDefined();
      expect(lane.priority).toBe(Math.round(lane.streetM ?? 0));
      expect(lane.length).toBeGreaterThan(lane.streetM ?? 0);
    }
  });

  it('scales the fleet so the street still carries the hour’s number', () => {
    const street = lanes.reduce((sum, lane) => sum + (lane.streetM ?? lane.length), 0);
    const all = lanes.reduce((sum, lane) => sum + lane.length, 0);
    const shown = (targetVehicleCount(8, lanes) * street) / all;
    expect(Math.abs(shown - targetVehicleCount(8))).toBeLessThan(1);
    expect(trafficCapacity(lanes)).toBeGreaterThanOrEqual(targetVehicleCount(8, lanes));
  });
});
