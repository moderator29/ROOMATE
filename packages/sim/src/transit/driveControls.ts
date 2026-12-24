/**
 * The stick and the pedals, as a car reads them.
 *
 * The stick is the car's, not the screen's: across is the wheel and up is
 * go, whichever way the lens looks. The left thumb can do all of it; with
 * the right thumb on a pedal the left only steers.
 *
 * Brake and reverse are one pedal, as on any phone. Rolling forward it
 * brakes, and the car stops and stays stopped however long it is held.
 * Pressed again at a standstill, it backs up.
 */

import { DRIVE_STICK } from '@roomate/content';
import { isParked, type DriveInput, type DriveState } from './driving.js';

/** What is held down this frame. */
export interface DriveHands {
  /** The stick in screen terms: x to the right, z down, each -1 to 1. */
  readonly x: number;
  readonly z: number;
  readonly go: boolean;
  readonly back: boolean;
}

/** Which way the car is set to go: what the second pedal does, and what the dash says. */
export type DriveGear = 'drive' | 'stopped' | 'reverse';

export interface DriveControls {
  readonly gear: DriveGear;
  /** The brake has been held since the car was rolling: it will not back up until it is let go. */
  readonly held: boolean;
}

export const HANDS_OFF: DriveControls = { gear: 'stopped', held: false };

/** A share past a dead zone, rescaled so that it starts from nothing. */
function past(share: number, dead: number): number {
  return Math.max(0, Math.min(1, (Math.abs(share) - dead) / (1 - dead))) * Math.sign(share);
}

/** The wheel for a push across, 1 full lock to the left. */
export function steerOf(x: number): number {
  const share = past(x, DRIVE_STICK.steerDead);
  return share === 0 ? 0 : -Math.sign(share) * Math.abs(share) ** DRIVE_STICK.steerCurve;
}

/** One frame of the controls: what the car is asked for, and what they remember. */
export function driveAsk(
  was: DriveControls,
  hands: DriveHands,
  state: DriveState,
): { readonly input: DriveInput; readonly controls: DriveControls } {
  /* The stick's travel is a circle: spread to a square, the corner is all of both. */
  const length = Math.hypot(hands.x, hands.z);
  const spread = length === 0 ? 0 : length / Math.max(Math.abs(hands.x), Math.abs(hands.z));
  const steer = steerOf(hands.x * spread);
  const up = past(-hands.z * spread, DRIVE_STICK.goDead);
  const back = hands.back ? 1 : Math.max(0, -up);
  const go = hands.go ? 1 : Math.max(0, up);

  const stopped = isParked(state);
  if (back > 0) {
    const held = was.held || (!stopped && state.speedMps > 0);
    if (held) {
      const gear = stopped ? 'stopped' : 'drive';
      return { input: { throttle: 0, steer, brake: true }, controls: { gear, held } };
    }
    return {
      input: { throttle: -back, steer, brake: false },
      controls: { gear: 'reverse', held: false },
    };
  }
  const gear = go > 0 ? 'drive' : stopped ? 'stopped' : state.speedMps < 0 ? 'reverse' : 'drive';
  return { input: { throttle: go, steer, brake: false }, controls: { gear, held: false } };
}
