import { describe, expect, it } from 'vitest';
import type { LiftSpot } from '@roomate/content';
import { liftInit, liftSpec, liftStep, type LiftState } from '../lift/machine.js';
import { liftRider, liftRiderPose, liftRiderStep, type LiftRider } from './liftRide.js';

/** A three-stop lift: landings facing +z into the shaft, the car 1.2 m in. */
const LIFT: LiftSpot = {
  id: 'test-lift',
  landings: [0, 1, 2].map((level) => ({ x: 4, z: 1, facing: 0, level })),
  heights: [0, 4.5, 9],
  insideM: 1.2,
};
const SPEC = liftSpec(LIFT.heights, {
  speed: 1.6,
  accel: 0.8,
  doorTime: 1.4,
  dwell: 2.5,
  chimeLead: 1.2,
});
const DT = 1 / 30;

function ride(
  from: number,
  to: number,
  carAt: number,
): { frames: { rider: LiftRider; state: LiftState }[]; done: boolean } {
  let state = liftInit(SPEC, carAt);
  let rider = liftRider('r', from, to);
  const frames: { rider: LiftRider; state: LiftState }[] = [];
  for (let i = 0; i < 30 * 120 && rider.phase !== 'done'; i += 1) {
    const moved = liftRiderStep(SPEC, state, rider, DT);
    rider = moved.rider;
    state = liftStep(SPEC, moved.state, DT).state;
    frames.push({ rider, state });
  }
  return { frames, done: rider.phase === 'done' };
}

describe.each([
  [0, 2, 2],
  [2, 0, 0],
  [1, 0, 1],
  [0, 1, 0],
])('riding the lift from %i to %i, the car at %i', (from, to, carAt) => {
  const { frames, done } = ride(from, to, carAt);

  it('gets there', () => {
    expect(done).toBe(true);
    const last = frames[frames.length - 1];
    if (last === undefined) throw new Error('no frames');
    const pose = liftRiderPose(LIFT, SPEC, last.state, last.rider);
    expect(pose.level).toBe(to);
    expect(pose.y).toBeCloseTo(LIFT.heights[to] ?? 0, 6);
  });

  it('steps through the doors only with the car level and the doors fully open', () => {
    for (const { rider, state } of frames) {
      if (rider.phase !== 'boarding' && rider.phase !== 'alighting') continue;
      expect(state.v).toBe(0);
      expect(state.openness).toBe(1);
      expect(state.stop).toBe(rider.phase === 'boarding' ? from : to);
    }
  });

  it('is never in the doorway while the car moves', () => {
    for (const { rider, state } of frames) {
      if (state.v !== 0) expect(['waiting', 'riding']).toContain(rider.phase);
    }
  });

  it('rides standing in the car, at its floor', () => {
    for (const { rider, state } of frames) {
      if (rider.phase !== 'riding') continue;
      expect(liftRiderPose(LIFT, SPEC, state, rider).y).toBeCloseTo(state.y, 6);
    }
  });
});
