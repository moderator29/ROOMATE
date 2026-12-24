import { describe, expect, it } from 'vitest';
import { vehicleKind } from '@roomate/content';
import {
  HANDS_OFF,
  driveAsk,
  steerOf,
  type DriveControls,
  type DriveHands,
} from './driveControls.js';
import { isParked, parkedAt, stepDrive, topSpeedOf, type DriveState } from './driving.js';

const CAR = vehicleKind('hatchback');
const REST: DriveHands = { x: 0, z: 0, go: false, back: false };
const ALONG_Z = 0;

interface Drive {
  readonly state: DriveState;
  readonly controls: DriveControls;
}

function hold(from: Drive, hands: Partial<DriveHands>, seconds: number, road?: number): Drive {
  let { state, controls } = from;
  for (let i = 0; i < seconds * 60; i += 1) {
    const ask = driveAsk(controls, { ...REST, ...hands }, state);
    controls = ask.controls;
    state = stepDrive(state, { ...ask.input, road }, CAR, 1 / 60);
  }
  return { state, controls };
}

const PARKED: Drive = { state: parkedAt(0, 0, 0), controls: HANDS_OFF };

describe('the stick at the wheel', () => {
  it('steers gently at first, fully at the end, and not at all for a thumb a little off', () => {
    expect(steerOf(0.1)).toBe(0);
    expect(Math.abs(steerOf(0.5))).toBeLessThan(0.35);
    expect(steerOf(1)).toBe(-1);
    expect(steerOf(-1)).toBe(1);
  });

  it('turns to the right for a push to the right, whichever way he drives', () => {
    /* Facing +Z with +Y up, right is -X. */
    expect(hold(PARKED, { x: 0.7, z: -0.7 }, 3).state.x).toBeLessThan(-1);
    expect(hold(PARKED, { x: 0.7, go: true }, 3).state.x).toBeLessThan(-1);
  });

  it('gives all of the go and all of the wheel in the corner', () => {
    const { input } = driveAsk(
      HANDS_OFF,
      { ...REST, x: Math.SQRT1_2, z: -Math.SQRT1_2 },
      PARKED.state,
    );
    expect(input.throttle).toBeCloseTo(1);
    expect(input.steer).toBeCloseTo(-1);
  });

  it('holds half speed for half a push', () => {
    const { speedMps } = hold(PARKED, { z: -0.6 }, 20).state;
    expect(speedMps).toBeCloseTo(topSpeedOf(CAR) * 0.5, 1);
  });
});

describe('the brake that is also reverse', () => {
  it('stops the car and keeps it stopped while it is held', () => {
    const rolling = hold(PARKED, { go: true }, 3);
    const stopped = hold(rolling, { back: true }, 6);
    expect(isParked(stopped.state)).toBe(true);
    expect(stopped.controls.gear).toBe('stopped');
  });

  it('backs up when it is let go and pressed again', () => {
    const stopped = hold(hold(PARKED, { go: true }, 3), { back: true }, 4);
    const again = hold(hold(stopped, {}, 0.2), { back: true }, 2);
    expect(again.controls.gear).toBe('reverse');
    expect(again.state.speedMps).toBeLessThan(-1);
  });

  it('does the same from the stick alone', () => {
    const stopped = hold(hold(PARKED, { z: -1 }, 3), { z: 1 }, 5);
    expect(isParked(stopped.state)).toBe(true);
    expect(hold(hold(stopped, {}, 0.1), { z: 1 }, 2).state.speedMps).toBeLessThan(-1);
  });

  it('brakes out of reverse before it pulls away', () => {
    const backing = hold(PARKED, { back: true }, 3);
    const next = hold(backing, { go: true }, 0.2).state.speedMps;
    expect(next - backing.state.speedMps).toBeGreaterThan(1.2);
  });
});

describe('holding a lane', () => {
  const rolling: Drive = {
    state: { ...parkedAt(0, 0, 0.1), speedMps: 8 },
    controls: HANDS_OFF,
  };

  it('straightens to the street once nobody steers', () => {
    expect(Math.abs(hold(rolling, { go: true }, 4, ALONG_Z).state.facing)).toBeLessThan(0.005);
    expect(hold(rolling, { go: true }, 4).state.facing).toBeCloseTo(0.1);
  });

  it('knows a street runs both ways, and leaves a car crossing it alone', () => {
    const other = { ...rolling, state: { ...rolling.state, facing: Math.PI + 0.1 } };
    expect(hold(other, { go: true }, 4, ALONG_Z).state.facing).toBeCloseTo(Math.PI, 2);
    const across = { ...rolling, state: { ...rolling.state, facing: 0.8 } };
    expect(hold(across, { go: true }, 4, ALONG_Z).state.facing).toBeCloseTo(0.8);
  });

  it('does not swerve at top speed: full lock is never sharper than a street corner', () => {
    const top = { ...rolling, state: { ...parkedAt(0, 0, 0), speedMps: topSpeedOf(CAR) } };
    expect(Math.abs(hold(top, { x: 1, go: true }, 1).state.facing)).toBeLessThan(0.6);
  });
});
