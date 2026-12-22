/**
 * Traffic: deterministic, spaced, and it stops for a raccoon.
 *
 * Three claims are made in the module's own header and all three are checked
 * here: the same seed gives the same street, no two vehicles overlap, and
 * nothing drives through somebody standing in the road.
 */

import { describe, expect, it } from 'vitest';
import { TRAFFIC, vehicleKind } from '@roomate/content';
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

  /*
   * Sixty seconds, not thirty. A vehicle only comes on where it can find
   * `reentryGapM` of clear road, so filling a street takes longer the fuller
   * the street is meant to get. These four lanes are 720 m; Market Row's
   * eighteen are 3,388 and reach the hour's number inside thirty. Thirty
   * here would be testing the toy road's length, not the rule.
   *
   * Two minutes since the cap went to forty-two (16 December): forty-two
   * on 720 m is one every seventeen metres, nearly bumper to bumper on
   * the toy road, and finding a clear gap for the last few takes a while.
   */
  it('reaches the hour’s number, from a street that starts empty', () => {
    const settled = run(createTraffic('market-row-01'), 120, 8);
    expect(settled.vehicles.length).toBe(targetVehicleCount(8));
  });

  /*
   * The cap used to be called a draw-call budget, which it never was: the
   * fleet renders in five instanced meshes whatever its size. What does cap
   * it is road, so that is what this checks. If somebody raises the cap past
   * what the lanes can hold, the street stops being traffic and becomes a
   * car park, and this fails before anybody sees it.
   */
  it('keeps the busiest hour inside what the road can hold', () => {
    const laneMetres = LANES.reduce((total, lane) => total + lane.length, 0);
    const perVehicle = laneMetres / TRAFFIC.maxVehicles;
    expect(perVehicle).toBeGreaterThan(TRAFFIC.slowGapM);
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
      expect(nearestWalkerDistance(state, LANES, walkers)).toBeGreaterThan(TRAFFIC.stopGapM / 2);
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

describe('a plain zebra', () => {
  /** A main road with a zebra 20 m short of the lights of the street across it. */
  const zebra = { fromM: 86, toM: 90 };
  const lanes: readonly TrafficLane[] = [
    { ...trafficLane('main-east', { x: -110, z: 2.6 }, { x: 110, z: 2.6 }), zebras: [zebra] },
    ...LANES.slice(1),
  ];
  const dt = 1 / 10;

  /** Four minutes at the busiest hour: the longest anybody stands on the stripes, and how many get by. */
  function watch(walkers: (t: number) => readonly Walker[]): { stood: number; past: number } {
    let state = seedTraffic(createTraffic('zebra'), lanes, 8);
    const still = new Map<number, number>();
    const last = new Map<number, number>();
    let stood = 0;
    let past = 0;
    for (let t = 0; t < 240; t += dt) {
      state = stepTraffic(state, lanes, dt, { hour: 8, clockSeconds: t, walkers: walkers(t) });
      for (const v of state.vehicles) {
        if (v.laneId !== 'main-east') continue;
        const half = vehicleKind(v.kindId).length / 2;
        const over = v.alongM + half > zebra.fromM && v.alongM - half < zebra.toM;
        const held = over && v.speedMps < 0.1 ? (still.get(v.id) ?? 0) + dt : 0;
        still.set(v.id, held);
        stood = Math.max(stood, held);
        const was = last.get(v.id) ?? v.alongM;
        if (was < zebra.toM && v.alongM >= zebra.toM) past += 1;
        last.set(v.id, v.alongM);
      }
    }
    return { stood, past };
  }

  it('is never stood on while the road ahead is full, and the road still moves', () => {
    const { stood, past } = watch(() => []);
    expect(stood).toBeLessThan(2);
    expect(past).toBeGreaterThan(12);
  });

  it('lets traffic by between walkers who keep coming', () => {
    /* One after another over the road at a walk, for four minutes. */
    const { past } = watch((t) => {
      const z = -9 + 1.3 * (t % 14);
      return z < 9 ? [{ x: -22, z }] : [];
    });
    expect(past).toBeGreaterThan(4);
  });
});
