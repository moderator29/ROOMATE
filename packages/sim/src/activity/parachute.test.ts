import { describe, expect, it } from 'vitest';
import { PARACHUTE } from '@roomate/content';
import { createRng } from '../core/rng.js';
import {
  JUMP_PHASES,
  NO_INPUT,
  createJump,
  isAirborne,
  jumpPrompt,
  stepJump,
  tandemAssist,
  type JumpInput,
  type JumpKind,
  type JumpState,
} from './parachute.js';

const FRAME = 1 / 30;

/** A jumper who steers for the target and does what the screen asks. */
function pilot(state: JumpState, flare: boolean): JumpInput {
  const wanted = Math.atan2(-state.x, -state.z);
  let diff = wanted - state.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const prompt = jumpPrompt(state);
  const inWindow =
    state.altitude <= PARACHUTE.flareWindow.from && state.altitude >= PARACHUTE.flareWindow.to;
  return {
    jump: prompt === 'jump',
    pull: prompt === 'pull' && state.altitude < 1200,
    flare: flare && prompt === 'flare' && inWindow,
    steer: state.phase === 'canopy' ? Math.max(-1, Math.min(1, diff * 2)) : 0,
  };
}

function fly(
  kind: JumpKind,
  seed: number,
  decide: (s: JumpState) => JumpInput,
): { end: JumpState; phases: string[]; seconds: number } {
  let state = createJump(kind, createRng(seed)).state;
  const phases: string[] = [state.phase];
  let seconds = 0;
  while (state.phase !== 'landed' && seconds < 900) {
    state = stepJump(state, decide(state), FRAME);
    seconds += FRAME;
    if (phases[phases.length - 1] !== state.phase) phases.push(state.phase);
  }
  return { end: state, phases, seconds };
}

describe('the jump', () => {
  it('runs every phase in order, from the bench to the grass', () => {
    const { end, phases } = fly('tandem', 3, (s) => pilot(s, true));
    expect(phases).toEqual(JUMP_PHASES);
    expect(end.landing).not.toBeNull();
    expect(end.pulledBy).toBe('instructor');
  });

  it('takes real time: a jump is minutes, never a button', () => {
    const { seconds } = fly('tandem', 3, (s) => pilot(s, true));
    expect(seconds).toBeGreaterThan(120);
  });

  it('nobody leaves the solo door without pressing jump', () => {
    let state = createJump('solo', createRng(1)).state;
    state = stepJump(state, NO_INPUT, 60);
    expect(state.phase).toBe('door');
    state = stepJump(state, NO_INPUT, 30);
    expect(state.phase).toBe('door');
    expect(jumpPrompt(state)).toBe('jump');
    state = stepJump(state, { ...NO_INPUT, jump: true }, FRAME);
    expect(state.phase).toBe('freefall');
  });

  it('cannot be walked away from once the plane is up', () => {
    let state = createJump('tandem', createRng(1)).state;
    expect(isAirborne(state)).toBe(false);
    state = stepJump(state, NO_INPUT, 27);
    expect(state.phase).toBe('climb');
    expect(isAirborne(state)).toBe(true);
  });

  it('settles at terminal speed in freefall', () => {
    let state = createJump('solo', createRng(2)).state;
    state = stepJump(state, NO_INPUT, 60);
    state = stepJump(state, { ...NO_INPUT, jump: true }, FRAME);
    state = stepJump(state, NO_INPUT, 20);
    expect(state.phase).toBe('freefall');
    expect(state.sink).toBeGreaterThan(PARACHUTE.terminal * 0.95);
    expect(state.sink).toBeLessThanOrEqual(PARACHUTE.terminal);
  });

  it('fires the automatic opener for a solo jumper who never pulls', () => {
    const { end, phases } = fly('solo', 4, (s) => ({ ...pilot(s, true), pull: false }));
    expect(phases).toContain('canopy');
    expect(end.pulledBy).toBe('auto');
    expect(end.phase).toBe('landed');
  });

  it('lands soft with a flare in the window, and rolls without one', () => {
    const flared = fly('tandem', 5, (s) => pilot(s, true)).end;
    const none = fly('tandem', 5, (s) => pilot(s, false)).end;
    expect(flared.landing?.soft).toBe(true);
    expect(none.landing?.soft).toBe(false);
  });

  it('wastes a flare pulled too high', () => {
    const early = fly('tandem', 5, (s) => {
      const base = pilot(s, false);
      return { ...base, flare: s.phase === 'canopy' && s.inflating <= 0 && s.altitude > 100 };
    }).end;
    expect(early.flareSpent).toBe(true);
    expect(early.landing?.soft).toBe(false);
  });

  it('lands near the target when steered, and grades the distance', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { end } = fly('tandem', seed, (s) => pilot(s, true));
      expect(end.landing?.distance).toBeLessThanOrEqual(PARACHUTE.grade.decent);
      expect(end.landing?.grade).not.toBe('rough');
    }
  });

  it('lands somewhere else when nobody steers', () => {
    const steered = fly('tandem', 6, (s) => pilot(s, true)).end;
    const drifting = fly('tandem', 6, (s) => ({ ...pilot(s, true), steer: 0 })).end;
    expect(drifting.x).not.toBeCloseTo(steered.x, 0);
  });

  it('gives the same landing for the same seed and inputs at any frame rate', () => {
    const at = (dt: number): JumpState => {
      let state = createJump('tandem', createRng(9)).state;
      let t = 0;
      while (state.phase !== 'landed' && t < 900) {
        state = stepJump(state, NO_INPUT, dt);
        t += dt;
      }
      return state;
    };
    const fine = at(0.1);
    const coarse = at(0.5);
    expect(coarse.landing?.distance).toBeCloseTo(fine.landing?.distance ?? -1, 1);
  });
});

describe('the tandem instructor', () => {
  it('flies an untouched tandem to the ring and lands it soft', () => {
    for (const seed of [1, 2, 3]) {
      const { end } = fly('tandem', seed, (s) => tandemAssist(s, NO_INPUT));
      expect(end.landing?.soft).toBe(true);
      expect(end.landing?.distance).toBeLessThanOrEqual(PARACHUTE.grade.decent);
    }
  });

  it('never helps a solo jumper', () => {
    const state = createJump('solo', createRng(1)).state;
    const canopy = { ...state, phase: 'canopy' as const, altitude: 5 };
    expect(tandemAssist(canopy, NO_INPUT)).toEqual(NO_INPUT);
  });
});
