import { describe, expect, it } from 'vitest';
import { MALL_LIFT, MALL_LIFT_TUNING } from '@roomate/content';
import {
  liftBankAssign,
  liftCarCall,
  liftCloseDoors,
  liftDisplayStop,
  liftHallCall,
  liftHoldDoors,
  liftInit,
  liftSpec,
  liftStep,
  type LiftEvent,
  type LiftSpec,
  type LiftState,
} from './machine.js';

const SPEC: LiftSpec = {
  heights: [0, 4.5, 8, 11.5, 15, 18.5],
  speed: 2.5,
  accel: 1,
  doorTime: 1.4,
  dwell: 3.2,
  chimeLead: 0.7,
};

/** Run at a 60 Hz frame for `seconds`, collecting every event. */
function run(
  state: LiftState,
  seconds: number,
  frame = 1 / 60,
): { state: LiftState; events: LiftEvent[] } {
  let s = state;
  const events: LiftEvent[] = [];
  for (let t = 0; t < seconds; t += frame) {
    const step = liftStep(SPEC, s, frame);
    s = step.state;
    events.push(...step.events);
  }
  return { state: s, events };
}

describe('the lift machine', () => {
  it('sits still with its doors shut when nobody calls', () => {
    const { state, events } = run(liftInit(SPEC), 10);
    expect(state.y).toBe(0);
    expect(state.doors).toBe('shut');
    expect(events).toEqual([]);
  });

  it('opens at once for a call on the floor it stands at', () => {
    const called = liftHallCall(SPEC, liftInit(SPEC), 0, 1);
    expect(called.doors).toBe('opening');
    const { state, events } = run(called, SPEC.doorTime + 0.1);
    expect(state.doors).toBe('open');
    expect(state.openness).toBe(1);
    expect(events.map((e) => e.kind)).toEqual(['doors-open']);
  });

  it('carries a car call to the right floor, level, chiming before it stops', () => {
    const called = liftCarCall(SPEC, liftInit(SPEC), 4);
    const { state, events } = run(called, 20);
    expect(state.stop).toBe(4);
    expect(state.y).toBeCloseTo(15, 6);
    expect(state.v).toBe(0);
    const kinds = events.map((e) => e.kind);
    expect(kinds.indexOf('chime')).toBeGreaterThan(kinds.indexOf('departed'));
    expect(kinds.indexOf('chime')).toBeLessThan(kinds.indexOf('arrived'));
  });

  it('never exceeds its speed and never moves with the doors open', () => {
    let s = liftHallCall(SPEC, liftCarCall(SPEC, liftInit(SPEC), 5), 2, 1);
    for (let i = 0; i < 60 * 40; i += 1) {
      const before = s;
      s = liftStep(SPEC, s, 1 / 60).state;
      expect(Math.abs(s.v)).toBeLessThanOrEqual(SPEC.speed + 1e-9);
      if (before.doors !== 'shut') expect(s.y).toBe(before.y);
    }
    expect(s.y).toBeCloseTo(18.5, 6);
  });

  it('stops on the way up for a hall call going up, not for one going down', () => {
    let s = liftCarCall(SPEC, liftInit(SPEC), 5);
    s = liftHallCall(SPEC, s, 2, 1);
    s = liftHallCall(SPEC, s, 3, -1);
    const { events } = run(s, 60);
    const stops = events.flatMap((e) => (e.kind === 'arrived' ? [e.stop] : []));
    expect(stops.slice(0, 2)).toEqual([2, 5]);
    expect(stops).toContain(3);
  });

  it('is the same at 20 and at 144 frames a second', () => {
    const start = liftCarCall(SPEC, liftInit(SPEC), 3);
    const slow = run(start, 12, 1 / 20).state;
    const fast = run(start, 12, 1 / 144).state;
    expect(slow.stop).toBe(3);
    expect(fast.stop).toBe(3);
    expect(slow.y).toBeCloseTo(fast.y, 6);
  });

  it('sends closing doors back open from where they were when a tail is caught, then goes', () => {
    let s = run(liftHallCall(SPEC, liftInit(SPEC), 0, 1), 1.6).state;
    s = liftCarCall(SPEC, s, 3);
    while (s.doors !== 'closing' || s.openness > 0.5) s = liftStep(SPEC, s, 1 / 60).state;
    const caught = s.openness;
    s = liftHoldDoors(SPEC, s);
    expect(s.doors).toBe('opening');
    expect(s.openness).toBe(caught);
    const bounced = run(s, 0.5).state;
    expect(bounced.openness).toBeGreaterThan(caught);
    expect(bounced.y).toBe(0);
    const { state, events } = run(bounced, 20);
    expect(state.stop).toBe(3);
    expect(events.filter((e) => e.kind === 'doors-open').map((e) => e.stop)).toEqual([0, 3]);
  });

  it('shuts open doors at once on the close button, and only open ones', () => {
    const open = run(liftHallCall(SPEC, liftInit(SPEC), 0, 1), 1.6).state;
    expect(open.doors).toBe('open');
    const closing = liftCloseDoors(open);
    expect(closing.doors).toBe('closing');
    expect(run(closing, SPEC.doorTime + 0.1).state.doors).toBe('shut');
    const shut = liftInit(SPEC);
    expect(liftCloseDoors(shut)).toBe(shut);
  });

  it('stops at every floor, in order, when every button is pressed', () => {
    let s = liftInit(SPEC);
    for (const stop of [5, 2, 4, 1, 3]) s = liftCarCall(SPEC, s, stop);
    expect(s.carCalls).toHaveLength(5);
    const { events } = run(s, 60);
    expect(events.filter((e) => e.kind === 'doors-open').map((e) => e.stop)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it('shows the nearest floor on the display while moving', () => {
    const moving = run(liftCarCall(SPEC, liftInit(SPEC), 5), 4).state;
    expect(liftDisplayStop(SPEC, moving)).toBe(
      SPEC.heights.reduce(
        (best, h, i) =>
          Math.abs(h - moving.y) < Math.abs((SPEC.heights[best] ?? 0) - moving.y) ? i : best,
        0,
      ),
    );
  });

  it('sends the idle car that is nearest to a landing call', () => {
    const low = liftInit(SPEC, 0);
    const high = liftInit(SPEC, 5);
    expect(liftBankAssign(SPEC, [low, high], 4, -1)).toBe(1);
    expect(liftBankAssign(SPEC, [low, high], 1, 1)).toBe(0);
  });
});

/*
 * Lane 20's mall lift tests, kept when its machine folded into this one
 * (docs/LANES.md, "Every building works": one lift system).
 */
describe('the mall lift, on the shared machine', () => {
  const MALL = liftSpec([-5.5, 0, 5.5, 11], MALL_LIFT_TUNING);

  function ride(
    state: LiftState,
    seconds: number,
    onStep?: (before: LiftState, after: LiftState) => void,
  ): LiftState {
    let current = state;
    for (let t = 0; t < seconds; t += 1 / 30) {
      const next = liftStep(MALL, current, 1 / 30).state;
      onStep?.(current, next);
      current = next;
    }
    return current;
  }

  it('opens its doors when called at the floor it is on', () => {
    const called = liftCarCall(MALL, liftInit(MALL, 1), 1);
    expect(called.doors).toBe('opening');
    const later = ride(called, MALL_LIFT.doorSeconds + 0.1);
    expect(later.doors).toBe('open');
    expect(later.openness).toBe(1);
  });

  it('travels to a called floor without jumping, and stops level with it', () => {
    let opened = false;
    const state = ride(liftCarCall(MALL, liftInit(MALL, 1), 3), 30, (before, after) => {
      expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(MALL_LIFT.speed / 30 + 1e-9);
      if (after.y !== before.y) expect(after.openness).toBe(0);
      if (after.doors === 'open') opened = true;
    });
    expect(opened).toBe(true);
    expect(state.y).toBe(11);
    expect(liftDisplayStop(MALL, state)).toBe(3);
    expect(state.carCalls).toEqual([]);
  });

  it('takes a believable time between floors', () => {
    let state = liftCarCall(MALL, liftInit(MALL, 1), 2);
    let seconds = 0;
    while (state.doors !== 'opening' && seconds < 60) {
      state = liftStep(MALL, state, 1 / 30).state;
      seconds += 1 / 30;
    }
    /* 5.5 m at 1 m/s with acceleration and braking: more than 5.5 s, under 9. */
    expect(seconds).toBeGreaterThan(5.5);
    expect(seconds).toBeLessThan(9);
  });

  it('stops on the way for a floor called ahead of it', () => {
    let state = ride(liftCarCall(MALL, liftInit(MALL, 0), 3), 0.5);
    state = liftCarCall(MALL, state, 2);
    while (state.doors !== 'opening') state = liftStep(MALL, state, 1 / 30).state;
    expect(state.y).toBe(5.5);
    expect(state.carCalls).toEqual([3]);
  });

  it('ignores a stop it does not have', () => {
    const state = liftInit(MALL, 1);
    expect(liftCarCall(MALL, state, 9)).toBe(state);
    expect(liftHallCall(MALL, state, -1, 1)).toBe(state);
  });
});
