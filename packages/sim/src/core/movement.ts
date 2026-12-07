/**
 * One step of a raccoon's movement.
 *
 * The same function runs on the client, to predict, and on the server, to
 * decide. Given the same input and the same starting state it must give the
 * same answer, so it takes its time step as an argument and reads no clock.
 */

import { MOVEMENT } from '@roomate/content';
import { moveWithCollision, type Obstacles, type Position } from '../world/collision.js';

export interface MoverState {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z. */
  readonly facing: number;
  /** Current speed in metres per second. */
  readonly speed: number;
}

export interface MoveInput {
  /** Camera-relative direction, each in -1..1. */
  readonly x: number;
  readonly z: number;
  readonly run: boolean;
}

/** Shortest signed angle from `a` to `b`, in radians. */
function angleDelta(a: number, b: number): number {
  const tau = Math.PI * 2;
  return ((((b - a) % tau) + tau + Math.PI) % tau) - Math.PI;
}

export function stepMovement(
  state: MoverState,
  input: MoveInput,
  dtSeconds: number,
  obstacles: Obstacles,
): MoverState {
  // Clamp the stick so a hand-written client cannot ask for more than full tilt.
  const rawLength = Math.hypot(input.x, input.z);
  const tilt = Math.min(rawLength, 1);

  // Whether this is a run is the input source's decision: the joystick sets it
  // from tilt, the keyboard from Shift. Deciding it here would make every
  // keyboard press a sprint.
  const targetSpeed = tilt < 0.05 ? 0 : (input.run ? MOVEMENT.runSpeed : MOVEMENT.walkSpeed) * tilt;

  // Ease into and out of movement, so stopping is short and smooth.
  const rate = targetSpeed > state.speed ? MOVEMENT.acceleration : MOVEMENT.deceleration;
  const speed =
    targetSpeed > state.speed
      ? Math.min(targetSpeed, state.speed + rate * dtSeconds)
      : Math.max(targetSpeed, state.speed - rate * dtSeconds);

  // Face the way we are going, turning at a limited rate.
  let facing = state.facing;
  if (tilt >= 0.05) {
    const wanted = Math.atan2(input.x, input.z);
    const maxTurn = (MOVEMENT.turnRateDegPerSec * Math.PI) / 180 / (1 / dtSeconds);
    const delta = angleDelta(facing, wanted);
    facing += Math.abs(delta) <= maxTurn ? delta : Math.sign(delta) * maxTurn;
  }

  /*
   * He travels the way he is facing, and he keeps travelling while he slows
   * down.
   *
   * Both halves of that were missing and both read as skating. Movement used
   * to follow the raw stick, so the body slid sideways for the fraction of a
   * second the turn took and only then pointed the right way; and the step
   * was skipped entirely unless the stick was held, so releasing it froze him
   * on the spot while `speed` ran down to zero on its own — a walk clip
   * playing over a raccoon who is not going anywhere. Facing is the heading
   * now, so the body leads the move and a turn is an arc; and the step runs
   * on whatever speed is left, so letting go is a short glide of about a
   * tenth of a metre (`MOVEMENT.deceleration`) rather than a stop dead.
   */
  let moved: Position = { x: state.x, z: state.z };
  if (speed > 0) {
    moved = moveWithCollision(
      moved,
      Math.sin(facing) * speed * dtSeconds,
      Math.cos(facing) * speed * dtSeconds,
      MOVEMENT.radius,
      obstacles,
    );
  }

  return { x: moved.x, z: moved.z, facing, speed };
}

/** The furthest a raccoon could legitimately travel in a time step. */
export function maxTravel(dtSeconds: number): number {
  return MOVEMENT.runSpeed * dtSeconds;
}
