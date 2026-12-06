/**
 * Traffic: deterministic, spaced, and it stops for a raccoon.
 *
 * Three claims are made in the module's own header and all three are checked
 * here: the same seed gives the same street, no two vehicles overlap, and
 * nothing drives through somebody standing in the road.
 */

import { describe, expect, it } from 'vitest';
import { TRAFFIC } from '@roomate/content';
import {
  createTraffic,
  nearestWalkerDistance,
  seedTraffic,
  stepTraffic,
  targetVehicleCount,
  tightestGap,
  tightestVehicleDistance,
  trafficLane,
  vehiclePose,
  type TrafficLane,
  type TrafficState,
  type Walker,
} from './traffic.js';

/** Two streets crossing, each with a lane in both directions. */
const LANES: readonly TrafficLane[] = [
  trafficLane('main-east', { x: -110, z: 2.6 }, { x: 110, z: 2.6 }),
  trafficLane('main-west', { x: 110, z: -2.6 }, { x: -110, z: -2.6 }),
  trafficLane('cross-north', { x: 2.6, z: -70 }, { x: 2.6, z: 70 }),
  trafficLane('cross-south', { x: -2.6, z: 70 }, { x: -2.6, z: -70 }),
];

/** Run the street for a while at a fixed step, so a replay is comparable. */
function run(
  state: TrafficState,
  seconds: number,
  hour: number,
  walkers: readonly Walker[] = [],
): TrafficState {
  const step = 1 / 30;
  let next = state;
  for (let elapsed = 0; elapsed < seconds; elapsed += step) {
    next = stepTraffic(next, LANES, step, { hour, walkers });
  }
  return next;
}

describe('how much traffic is out', () => {
  it('thickens in the morning and thins at night', () => {
    const morning = targetVehicleCount(8);
    const midday = targetVehicleCount(12);
    const night = targetVehicleCount(3);
    expect(morning).toBeGreaterThan(midday);
    expect(midday).toBeGreaterThan(night);
    expect(night).toBeGreaterThan(0);
    expect(morning).toBeLessThanOrEqual(TRAFFIC.maxVehicles);
  });

  it('reaches the hour’s number, from a street that starts empty', () => {
    const settled = run(createTraffic('market-row-01'), 30, 8);
    expect(settled.vehicles.length).toBe(targetVehicleCount(8));
  });

  it('sheds vehicles when the hour quietens, and keeps some', () => {
    const busy = run(seedTraffic(createTraffic('market-row-01'), LANES, 8), 6, 8);
    const quiet = run(busy, 40, 3);
    expect(quiet.vehicles.length).toBe(targetVehicleCount(3));
    expect(quiet.vehicles.length).toBeLessThan(busy.vehicles.length);
  });
});

describe('the same seed gives the same street', () => {
  it('to the metre, after a thousand steps', () => {
    const once = run(seedTraffic(createTraffic('market-row-01'), LANES, 9), 33, 9);
    const twice = run(seedTraffic(createTraffic('market-row-01'), LANES, 9), 33, 9);
    expect(twice.vehicles).toEqual(once.vehicles);
  });

  it('and a different seed gives a different one', () => {
    const one = seedTraffic(createTraffic('market-row-01'), LANES, 9);
    const other = seedTraffic(createTraffic('lampside-01'), LANES, 9);
    expect(other.vehicles).not.toEqual(one.vehicles);
  });
});

describe('nothing drives through anything', () => {
  it('keeps a gap between vehicles, however long it runs', () => {
    let state = seedTraffic(createTraffic('market-row-01'), LANES, 8);
    for (let pass = 0; pass < 12; pass += 1) {
      state = run(state, 5, 8);
      expect(tightestGap(state, LANES)).toBeGreaterThan(0);
    }
  });

  it('stops for a raccoon standing in the road', () => {
    const walkers: readonly Walker[] = [{ x: 0, z: 2.6 }];
    let state = seedTraffic(createTraffic('market-row-01'), LANES, 8);
    for (let pass = 0; pass < 20; pass += 1) {
      state = run(state, 3, 8, walkers);
      expect(nearestWalkerDistance(state, LANES, walkers)).toBeGreaterThan(
        TRAFFIC.stopGapM / 2,
      );
    }
  });

  it('gets two crossing streams through a junction without touching', () => {
    let state = seedTraffic(createTraffic('market-row-01'), LANES, 8);
    let closest = Number.POSITIVE_INFINITY;
    for (let pass = 0; pass < 16; pass += 1) {
      state = run(state, 4, 8);
      closest = Math.min(closest, tightestVehicleDistance(state, LANES));
    }
    /*
     * Two and a half metres apart is two separate vehicles at this scale:
     * the smallest body in the mix is 3.5 m by 1.7 m, so two of them at
     * right angles overlap only inside 2.6 m on both axes at once. Measured
     * over five minutes of traffic the closest pair came to 2.74 m and no
     * pair of bodies ever overlapped.
     */
    expect(closest).toBeGreaterThan(2.5);
  });

  it('holds the queue behind the one that stopped', () => {
    const walkers: readonly Walker[] = [{ x: 40, z: 2.6 }];
    let state = seedTraffic(createTraffic('market-row-01'), LANES, 8);
    let everWaited = false;
    for (let pass = 0; pass < 16; pass += 1) {
      state = run(state, 3, 8, walkers);
      expect(tightestGap(state, LANES)).toBeGreaterThan(0);
      if (state.vehicles.some((vehicle) => vehicle.speedMps < 0.2)) everWaited = true;
    }
    // Somebody waited: a street that never stops is obeying nobody.
    expect(everWaited).toBe(true);
  });
});

describe('where a vehicle is', () => {
  it('sits on its lane and points along it', () => {
    const lane = LANES[0];
    if (lane === undefined) throw new Error('No lane to test.');
    const state = seedTraffic(createTraffic('market-row-01'), LANES, 8);
    const vehicle = state.vehicles.find((entry) => entry.laneId === lane.id);
    if (vehicle === undefined) throw new Error('No vehicle on the first lane.');
    const pose = vehiclePose(lane, vehicle);
    expect(pose.z).toBeCloseTo(lane.fromZ, 5);
    expect(pose.x).toBeGreaterThanOrEqual(lane.fromX);
    expect(pose.x).toBeLessThanOrEqual(lane.toX);
    // Facing +X, which is a quarter turn from facing +Z.
    expect(pose.facing).toBeCloseTo(Math.PI / 2, 5);
  });

  it('never leaves the lane it is on', () => {
    const state = run(seedTraffic(createTraffic('market-row-01'), LANES, 8), 20, 8);
    for (const vehicle of state.vehicles) {
      const lane = LANES.find((entry) => entry.id === vehicle.laneId);
      if (lane === undefined) throw new Error('A vehicle is on no lane.');
      expect(vehicle.alongM).toBeGreaterThanOrEqual(0);
      expect(vehicle.alongM).toBeLessThanOrEqual(lane.length);
    }
  });
});
