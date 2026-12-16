/**
 * Traffic lights: found where streets meet, never green both ways, and
 * obeyed — nobody enters a junction on red, nothing collides, and both
 * streets get through.
 */

import { describe, expect, it } from 'vitest';
import { SIGNAL_TIMING, vehicleKind } from '@roomate/content';
import { isStopAspect } from '../road/signal.js';
import {
  signalAspect,
  signalCycleSeconds,
  trafficJunctions,
  type TrafficJunction,
} from './signals.js';
import {
  createTraffic,
  seedTraffic,
  stepTraffic,
  tightestVehicleDistance,
  trafficLane,
  vehiclePose,
  type TrafficLane,
  type TrafficState,
} from './traffic.js';

/** Two streets crossing, each with a lane in both directions, keeping right. */
const LANES: readonly TrafficLane[] = [
  trafficLane('main-east', { x: -110, z: 2.6 }, { x: 110, z: 2.6 }),
  trafficLane('main-west', { x: 110, z: -2.6 }, { x: -110, z: -2.6 }),
  trafficLane('cross-north', { x: -2.6, z: -70 }, { x: -2.6, z: 70 }),
  trafficLane('cross-south', { x: 2.6, z: 70 }, { x: 2.6, z: -70 }),
];

function onlyJunction(): TrafficJunction {
  const junctions = trafficJunctions(LANES);
  const junction = junctions[0];
  if (junction === undefined) throw new Error('no junction');
  return junction;
}

describe('where the lights are', () => {
  it('finds one junction where two streets cross, with both streets on it', () => {
    const junctions = trafficJunctions(LANES);
    expect(junctions).toHaveLength(1);
    const junction = onlyJunction();
    expect(Math.hypot(junction.x, junction.z)).toBeLessThan(1);
    expect(junction.approaches).toHaveLength(4);
    const axisOf = (id: string): number | undefined =>
      junction.approaches.find((a) => a.laneId === id)?.axis;
    expect(axisOf('main-east')).toBe(axisOf('main-west'));
    expect(axisOf('cross-north')).toBe(axisOf('cross-south'));
    expect(axisOf('main-east')).not.toBe(axisOf('cross-north'));
  });

  it('puts the stop line before the first lane crossed, and the box after the last', () => {
    for (const approach of onlyJunction().approaches) {
      const lane = LANES.find((l) => l.id === approach.laneId);
      if (lane === undefined) throw new Error('lane');
      const middle = lane.length / 2;
      expect(approach.stopAlongM).toBeLessThan(middle - 2.6);
      expect(approach.clearAlongM).toBeGreaterThan(middle + 2.6);
    }
  });

  it('works the same list out once', () => {
    expect(trafficJunctions(LANES)).toBe(trafficJunctions(LANES));
  });

  it("lights only the road's signalled nodes, under their own ids", () => {
    const lanes = [...LANES];
    expect(trafficJunctions(lanes, [])).toHaveLength(0);
    const named = trafficJunctions(lanes, [{ id: 'row-x1z1', x: 0.4, z: -0.3 }]);
    expect(named.map((j) => j.id)).toEqual(['row-x1z1']);
    expect(trafficJunctions(lanes, [{ id: 'far', x: 60, z: 60 }])).toHaveLength(0);
  });
});

describe('the painted stop line', () => {
  const STOP_M = 15.8;
  const nodes = [{ id: 'jn-painted', x: 0, z: 0, stopM: STOP_M }];

  it('stops a nose on the paint, the set-back from the centre, and clears as far past it', () => {
    const lanes = [...LANES];
    const junction = trafficJunctions(lanes, nodes)[0];
    if (junction === undefined) throw new Error('no junction');
    for (const approach of junction.approaches) {
      const lane = lanes.find((l) => l.id === approach.laneId);
      if (lane === undefined) throw new Error('lane');
      expect(approach.stopAlongM).toBeCloseTo(lane.length / 2 - STOP_M, 5);
      expect(approach.clearAlongM).toBeCloseTo(lane.length / 2 + STOP_M, 5);
    }
  });

  it('holds a red queue behind the paint: no stopped nose over the line', () => {
    const lanes = [...LANES];
    const junction = trafficJunctions(lanes, nodes)[0];
    if (junction === undefined) throw new Error('no junction');
    const dt = 1 / 30;
    let state = seedTraffic(createTraffic('painted'), lanes, 8);
    let held = 0;
    for (let clock = 0; clock < 120; clock += dt) {
      state = stepTraffic(state, lanes, dt, { hour: 8, clockSeconds: clock + dt, signals: nodes });
      for (const vehicle of state.vehicles) {
        const approach = junction.approaches.find((a) => a.laneId === vehicle.laneId);
        if (approach === undefined || vehicle.speedMps > 0.05) continue;
        if (!isStopAspect(signalAspect(junction, approach.axis, clock + dt))) continue;
        const nose = vehicle.alongM + vehicleKind(vehicle.kindId).length / 2;
        if (nose > approach.clearAlongM) continue;
        expect(nose, vehicle.laneId).toBeLessThanOrEqual(approach.stopAlongM + 0.05);
        if (approach.stopAlongM - nose < 1) held += 1;
      }
    }
    expect(held).toBeGreaterThan(0);
  });

  it("takes which street is group 0 from the road's poles when it is given", () => {
    const lanes = [...LANES];
    const along = trafficJunctions(lanes, [{ id: 'jn-x', x: 0, z: 0, groupZeroHeading: 0 }])[0];
    const across = trafficJunctions(
      [...LANES],
      [{ id: 'jn-z', x: 0, z: 0, groupZeroHeading: Math.PI / 2 }],
    )[0];
    expect(along?.approaches.find((a) => a.laneId === 'main-east')?.axis).toBe(0);
    expect(across?.approaches.find((a) => a.laneId === 'main-east')?.axis).toBe(1);
    expect(across?.approaches.find((a) => a.laneId === 'cross-north')?.axis).toBe(0);
  });
});

describe('what the lights show', () => {
  const junction = onlyJunction();
  const cycle = signalCycleSeconds();

  it('never shows green both ways, and leaves an all-red to clear the box', () => {
    let allRed = 0;
    for (let t = 0; t < cycle * 2; t += 0.1) {
      const a = signalAspect(junction, 0, t);
      const b = signalAspect(junction, 1, t);
      expect(isStopAspect(a) || isStopAspect(b), `t=${t.toFixed(1)}`).toBe(true);
      if (a === 'red' && b === 'red') allRed += 0.1;
    }
    expect(allRed).toBeGreaterThan(SIGNAL_TIMING.allRed * 2 * 2 - 0.5);
  });

  it('gives each street its green, its amber and its red every cycle', () => {
    for (const axis of [0, 1] as const) {
      const seen = new Set<string>();
      for (let t = 0; t < cycle; t += 0.25) seen.add(signalAspect(junction, axis, t));
      expect([...seen].sort()).toEqual(['amber', 'green', 'red', 'redAmber']);
    }
  });

  it('is a function of the clock: the same second, the same light', () => {
    expect(signalAspect(junction, 0, 123.4)).toBe(signalAspect(junction, 0, 123.4 + cycle * 7));
  });
});

describe('traffic obeys the lights', () => {
  function run(
    seconds: number,
    visit: (state: TrafficState, clock: number, before: TrafficState) => void,
  ): TrafficState {
    const dt = 1 / 30;
    let state = seedTraffic(createTraffic('signals'), LANES, 8);
    for (let clock = 0; clock < seconds; clock += dt) {
      const before = state;
      state = stepTraffic(state, LANES, dt, { hour: 8, clockSeconds: clock + dt });
      visit(state, clock + dt, before);
    }
    return state;
  }

  it('enters the junction only on green or amber', () => {
    const junction = onlyJunction();
    let entries = 0;
    run(150, (state, clock, before) => {
      for (const vehicle of state.vehicles) {
        const was = before.vehicles.find((v) => v.id === vehicle.id);
        const approach = junction.approaches.find((a) => a.laneId === vehicle.laneId);
        if (was === undefined || approach === undefined) continue;
        const half = vehicleKind(vehicle.kindId).length / 2;
        const noseBefore = was.alongM + half;
        const noseNow = vehicle.alongM + half;
        if (
          noseBefore < approach.stopAlongM &&
          noseNow > approach.stopAlongM + 0.01 &&
          vehicle.alongM > was.alongM
        ) {
          entries += 1;
          const aspect = signalAspect(junction, approach.axis, clock);
          expect(
            aspect === 'red' || aspect === 'redAmber',
            `${vehicle.laneId} at ${clock.toFixed(2)}`,
          ).toBe(false);
        }
      }
    });
    expect(entries).toBeGreaterThan(5);
  });

  it('gets both streets through, and nobody touches anybody', () => {
    const moved = new Map<string, number>();
    let tightest = Number.POSITIVE_INFINITY;
    run(150, (state, _clock, before) => {
      tightest = Math.min(tightest, tightestVehicleDistance(state, LANES));
      for (const vehicle of state.vehicles) {
        const was = before.vehicles.find((v) => v.id === vehicle.id);
        if (was === undefined) continue;
        const lane = LANES.find((l) => l.id === vehicle.laneId);
        if (lane === undefined) continue;
        const step = (vehicle.alongM - was.alongM + lane.length) % lane.length;
        moved.set(lane.id, (moved.get(lane.id) ?? 0) + step);
      }
    });
    for (const lane of LANES) expect(moved.get(lane.id) ?? 0, lane.id).toBeGreaterThan(100);
    expect(tightest).toBeGreaterThan(2);
  });

  it('queues at the line on red, not in the middle of the junction', () => {
    const junction = onlyJunction();
    run(120, (state, clock) => {
      for (const vehicle of state.vehicles) {
        if (vehicle.speedMps > 0.05) continue;
        const approach = junction.approaches.find((a) => a.laneId === vehicle.laneId);
        if (approach === undefined) continue;
        if (!isStopAspect(signalAspect(junction, approach.axis, clock))) continue;
        const lane = LANES.find((l) => l.id === vehicle.laneId);
        if (lane === undefined) continue;
        const pose = vehiclePose(lane, vehicle);
        /* A stopped car is never inside the box of crossing lanes. */
        expect(Math.max(Math.abs(pose.x), Math.abs(pose.z)), vehicle.laneId).toBeGreaterThan(2.6);
      }
    });
  });

  it('runs the same with the same clock: lights do not break replay', () => {
    const a = run(40, () => undefined);
    const b = run(40, () => undefined);
    expect(a.vehicles).toEqual(b.vehicles);
  });
});
