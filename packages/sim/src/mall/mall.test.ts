import { describe, expect, it } from 'vitest';
import { ESCALATOR, MALL_LIFT, MALL_STOREY } from '@roomate/content';
import { escalatorHeight, escalatorPath, escalatorStepU, handrailTravel } from './escalator.js';
import { callLift, liftAt, liftIndicator, stepLift, type LiftState } from './lift.js';

const STOPS = [-5.5, 0, 5.5, 11];

function run(
  state: LiftState,
  seconds: number,
  onStep?: (before: LiftState, after: LiftState) => void,
): LiftState {
  let current = state;
  for (let t = 0; t < seconds; t += 1 / 30) {
    const next = stepLift(current, STOPS, 1 / 30, MALL_LIFT);
    onStep?.(current, next);
    current = next;
  }
  return current;
}

describe('escalator path', () => {
  const path = escalatorPath(MALL_STOREY.height);

  it('is level at both landings and climbs one storey', () => {
    expect(escalatorHeight(path, 0)).toBe(0);
    expect(escalatorHeight(path, path.inclineFrom - path.curve)).toBe(0);
    expect(escalatorHeight(path, path.run)).toBeCloseTo(MALL_STOREY.height, 6);
  });

  it('never climbs faster than the incline and never steps back', () => {
    let last = 0;
    for (let u = 0; u <= path.run; u += 0.01) {
      const y = escalatorHeight(path, u);
      expect(y).toBeGreaterThanOrEqual(last - 1e-9);
      expect(y - last).toBeLessThanOrEqual(path.slope * 0.01 + 1e-9);
      last = y;
    }
  });

  it('tiles its steps exactly along the run', () => {
    expect(path.steps * path.pitch).toBeCloseTo(path.run, 9);
    expect(Math.abs(path.pitch - ESCALATOR.stepDepth)).toBeLessThan(0.05);
  });

  it('moves up steps away from the bottom and down steps towards it, at the rated speed', () => {
    const before = escalatorStepU(path, 3, 0, 'up');
    const after = escalatorStepU(path, 3, 1, 'up');
    const along = ESCALATOR.speed * Math.cos(Math.atan(path.slope));
    expect(after - before).toBeCloseTo(along, 6);
    expect(escalatorStepU(path, 3, 1, 'down')).toBeCloseTo(before - along, 6);
  });

  it('keeps every step on the visible run, wrapping under the comb plates', () => {
    for (let t = 0; t < 60; t += 0.7) {
      for (let i = 0; i < path.steps; i += 1) {
        const u = escalatorStepU(path, i, t, i % 2 === 0 ? 'up' : 'down');
        expect(u).toBeGreaterThanOrEqual(0);
        expect(u).toBeLessThan(path.run);
      }
    }
  });

  it('moves the handrail with the steps', () => {
    expect(handrailTravel(2, 'up')).toBeCloseTo(2 * ESCALATOR.speed, 9);
    expect(handrailTravel(2, 'down')).toBeCloseTo(-2 * ESCALATOR.speed, 9);
  });
});

describe('mall lift', () => {
  it('opens its doors when called at the floor it is on', () => {
    const called = callLift(liftAt(STOPS, 1), STOPS, 1);
    expect(called.phase).toBe('opening');
    const later = run(called, MALL_LIFT.doorSeconds + 0.1);
    expect(later.phase).toBe('open');
    expect(later.doors).toBe(1);
  });

  it('travels to a called floor without jumping, and stops level with it', () => {
    let state = callLift(liftAt(STOPS, 1), STOPS, 3);
    let opened = false;
    state = run(state, 30, (before, after) => {
      expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(MALL_LIFT.speed / 30 + 1e-9);
      if (after.phase === 'moving') expect(after.doors).toBe(0);
      if (after.phase === 'open') opened = true;
    });
    expect(opened).toBe(true);
    expect(state.y).toBe(11);
    expect(liftIndicator(state, STOPS)).toBe(3);
    expect(state.calls).toEqual([]);
  });

  it('takes a believable time between floors', () => {
    let state = callLift(liftAt(STOPS, 1), STOPS, 2);
    let seconds = 0;
    while (state.phase !== 'opening' && seconds < 60) {
      state = stepLift(state, STOPS, 1 / 30, MALL_LIFT);
      seconds += 1 / 30;
    }
    /* 5.5 m at 1 m/s with acceleration and braking: more than 5.5 s, under 9. */
    expect(seconds).toBeGreaterThan(5.5);
    expect(seconds).toBeLessThan(9);
  });

  it('stops on the way for a floor called ahead of it', () => {
    let state = callLift(liftAt(STOPS, 0), STOPS, 3);
    state = run(state, 0.5);
    state = callLift(state, STOPS, 2);
    while (state.phase !== 'opening') state = stepLift(state, STOPS, 1 / 30, MALL_LIFT);
    expect(state.y).toBe(5.5);
    expect(state.calls).toEqual([3]);
  });

  it('ignores a stop it does not have', () => {
    const state = liftAt(STOPS, 1);
    expect(callLift(state, STOPS, 9)).toBe(state);
  });
});
