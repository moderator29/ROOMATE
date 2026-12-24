/** What the traffic does about the car the player is driving. */

import { describe, expect, it } from 'vitest';
import { TRAFFIC, vehicleKind } from '@roomate/content';
import {
  createTraffic,
  footprintBounds,
  seedTraffic,
  stepTraffic,
  trafficLane,
  vehicleGap,
  vehiclePose,
} from '@roomate/sim';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { outlineOf } from './asking.ts';

const LANE = trafficLane(
  'east',
  { x: -110, z: TRAFFIC.laneOffsetM },
  { x: 110, z: TRAFFIC.laneOffsetM },
);
const KIND = vehicleKind('hatchback');
const his = (z: number): DrawnVehicle => ({
  ...{ x: 0, z, facing: -Math.PI / 2, kindId: 'hatchback', colour: '#3f6f8c' },
});

/** Two minutes of a busy lane: the nearest any nose came to his car, and how many got by. */
function twoMinutes(car: DrawnVehicle): { nearest: number; passed: number } {
  const { x, z, facing } = car;
  const box = [footprintBounds(x, z, facing, KIND.length, KIND.width)];
  const walkers = outlineOf(car, []);
  let state = seedTraffic(createTraffic('market-row-01'), [LANE], 8);
  /* Whoever starts on top of him has not driven into him. */
  state = {
    ...state,
    vehicles: state.vehicles.filter((v) => Math.abs(vehiclePose(LANE, v).x) > 25),
  };
  const was = new Map(state.vehicles.map((v) => [v.id, vehiclePose(LANE, v).x]));
  let nearest = Number.POSITIVE_INFINITY;
  let passed = 0;
  for (let t = 0; t < 120; t += 1 / 30) {
    state = stepTraffic(state, [LANE], 1 / 30, { hour: 8, walkers });
    for (const v of state.vehicles) {
      const pose = vehiclePose(LANE, v);
      const kind = vehicleKind(v.kindId);
      const before = was.get(v.id) ?? pose.x;
      if (before < 0 && pose.x >= 0) passed += 1;
      was.set(v.id, pose.x);
      if (Math.abs(pose.x) > 40) continue;
      const body = { ...pose, length: kind.length, width: kind.width, speedMps: v.speedMps };
      nearest = Math.min(nearest, vehicleGap(body, box));
    }
  }
  return { nearest, passed };
}

describe('traffic that meets his car', () => {
  it('stops short of his bonnet when he is coming the wrong way up its lane', () => {
    const { nearest, passed } = twoMinutes(his(TRAFFIC.laneOffsetM));
    expect(passed).toBe(0);
    expect(nearest).toBeGreaterThan(0.5);
  });

  it('drives by when he is in his own lane, or standing at the kerb', () => {
    expect(twoMinutes(his(-TRAFFIC.laneOffsetM)).passed).toBeGreaterThan(1);
    expect(twoMinutes(his(TRAFFIC.laneOffsetM + 2.8)).passed).toBeGreaterThan(1);
  });
});
