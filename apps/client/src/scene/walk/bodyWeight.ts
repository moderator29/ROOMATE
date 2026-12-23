/**
 * Weight: a body that has to push to get going and catch itself to stop.
 *
 * The sim changes his speed and heading in a tenth of a second and never
 * varies it. What makes that read as a heavy animal rather than a counter
 * on a board is what the body does about it: he leans into a start, sits
 * back on his heels to stop, tips in towards a turn, and on a reversal sits
 * down over the planted foot before he drives off it the other way. All of
 * that is one rule: every change of velocity is a push, the body leans the
 * way of the push on a spring, and a big push bends his knees.
 *
 * The lean is kept in the world, not in the body: on a reversal the body
 * swings round under it, so the same lean that was back on his heels is
 * forward over his toes once he has turned. That is the plant and the push,
 * and nothing has to know that a reversal is happening.
 *
 * Pure numbers; `GAIT_FEEL.weight` holds the tuning, `GaitManner.heavy` each
 * raccoon's own.
 */

import { GAIT_FEEL } from '@roomate/content';

export interface BodyWeight {
  /** The lean over the floor, radians, along the world's X and Z. */
  leanX: number;
  leanZ: number;
  leanVX: number;
  leanVZ: number;
  /** How far he has sat down over his feet, metres per metre of leg. */
  crouch: number;
  crouchV: number;
  /** His velocity last frame, metres a second. */
  vx: number;
  vz: number;
}

export function createBodyWeight(): BodyWeight {
  return { leanX: 0, leanZ: 0, leanVX: 0, leanVZ: 0, crouch: 0, crouchV: 0, vx: 0, vz: 0 };
}

const clamp = (value: number, most: number): number => Math.min(most, Math.max(-most, value));

/** The longest step the springs take: a slow frame is walked in several. */
const LONGEST_STEP = 1 / 120;

/**
 * One frame. `heavy` is over 1 for a raccoon who takes longer to gather
 * himself: a slower, bigger, longer settle.
 */
export function stepBodyWeight(
  body: BodyWeight,
  delta: number,
  speed: number,
  facing: number,
  heavy = 1,
): void {
  if (delta <= 0) return;
  const feel = GAIT_FEEL.weight;
  const vx = Math.sin(facing) * speed;
  const vz = Math.cos(facing) * speed;
  const pushX = vx - body.vx;
  const pushZ = vz - body.vz;
  body.vx = vx;
  body.vz = vz;
  const push = Math.hypot(pushX, pushZ);
  /* A spring kicked by the push: how far it goes is the kick over its rate. */
  const rate = feel.leanRate / heavy;
  body.leanVX += pushX * feel.leanPerSpeed * rate;
  body.leanVZ += pushZ * feel.leanPerSpeed * rate;
  const sink = feel.crouchRate / heavy;
  body.crouchV += Math.max(0, push - feel.crouchFrom * delta) * feel.crouchPerSpeed * sink * heavy;

  const steps = Math.max(1, Math.ceil(delta / LONGEST_STEP));
  const dt = delta / steps;
  for (let i = 0; i < steps; i += 1) {
    body.leanVX += (-body.leanX * rate - 2 * feel.leanDamping * body.leanVX) * rate * dt;
    body.leanVZ += (-body.leanZ * rate - 2 * feel.leanDamping * body.leanVZ) * rate * dt;
    body.leanX += body.leanVX * dt;
    body.leanZ += body.leanVZ * dt;
    body.crouchV += (-body.crouch * sink - 2 * feel.crouchDamping * body.crouchV) * sink * dt;
    body.crouch += body.crouchV * dt;
  }
}

export interface BodyLean {
  /** Radians forward over his toes; under 0, back on his heels. */
  readonly pitch: number;
  /** Radians to his left. */
  readonly roll: number;
  /** Metres per metre of leg the body sits down. */
  readonly crouch: number;
}

/** The lean as the body wears it, facing the way it faces now. */
export function leanOf(body: BodyWeight, facing: number): BodyLean {
  const { mostLean, mostCrouch } = GAIT_FEEL.weight;
  const sin = Math.sin(facing);
  const cos = Math.cos(facing);
  return {
    pitch: clamp(body.leanX * sin + body.leanZ * cos, mostLean),
    roll: clamp(body.leanX * cos - body.leanZ * sin, mostLean),
    crouch: Math.min(mostCrouch, Math.max(-mostCrouch / 4, body.crouch)),
  };
}
