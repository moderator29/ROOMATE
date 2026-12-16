/**
 * The nudge (`TRAFFIC.nudge`): an impatient driver held up by somebody in
 * the road creeps on to a hand's width of them, and never touches; every
 * other driver keeps the full stopping gap.
 */

import { describe, expect, it } from 'vitest';
import { TRAFFIC, VEHICLE_KINDS } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { isNudger, stepTraffic, trafficLane, type TrafficState } from './traffic.js';

const LANE = trafficLane('long', { x: 0, z: 0 }, { x: 400, z: 0 });
const KIND = VEHICLE_KINDS.find((k) => k.id === 'hatchback');
const WALKER = { x: 40, z: 0 };

/** The gap from a lone car's bumper to the walker's edge after waiting behind them. */
function gapAfterWaiting(id: number): number {
  if (KIND === undefined) throw new Error('no hatchback');
  let state: TrafficState = {
    rng: createRng(1),
    nextId: id + 1,
    vehicles: [
      {
        id,
        laneId: LANE.id,
        alongM: 20,
        speedMps: 0,
        kindId: KIND.id,
        colour: '#888',
        holdSeconds: 0,
      },
    ],
  };
  let closest = Number.POSITIVE_INFINITY;
  for (let t = 0; t < 20; t += 1 / 30) {
    /* Hour three keeps the street to the one car under test. */
    state = stepTraffic(state, [LANE], 1 / 30, { hour: 3, walkers: [WALKER] });
    const car = state.vehicles.find((v) => v.id === id);
    if (car === undefined) continue;
    const gap = WALKER.x - car.alongM - KIND.length / 2 - TRAFFIC.yieldCorridor.characterRadiusM;
    closest = Math.min(closest, gap);
  }
  return closest;
}

const ids = Array.from({ length: 200 }, (_, i) => i + 1);
const impatient = ids.find((id) => isNudger(id));
const patient = ids.find((id) => !isNudger(id));

describe('the nudge', () => {
  it('is a few drivers, not all of them', () => {
    const share = ids.filter((id) => isNudger(id)).length / ids.length;
    expect(share).toBeGreaterThan(0.05);
    expect(share).toBeLessThan(0.3);
  });

  it('creeps an impatient driver on to a hand’s width, and never touches', () => {
    if (impatient === undefined) throw new Error('no impatient driver');
    const gap = gapAfterWaiting(impatient);
    expect(gap).toBeLessThan(TRAFFIC.nudge.gapM + 0.15);
    expect(gap).toBeGreaterThan(0);
  });

  it('keeps every other driver the full stopping gap away', () => {
    if (patient === undefined) throw new Error('no patient driver');
    expect(gapAfterWaiting(patient)).toBeGreaterThan(TRAFFIC.stopGapM - 0.1);
  });
});
