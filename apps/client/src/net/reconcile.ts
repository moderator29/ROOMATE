/**
 * Putting the player's own raccoon back where the server says it is.
 *
 * The client predicts with `stepMovement`, the very function the server runs,
 * so the two normally agree to the millimetre. When they do not — a dropped
 * packet, a wall the server saw first — the fix must never look like a
 * teleport:
 *
 * 1. Take the server's authoritative state.
 * 2. Replay every input the server has not acknowledged yet.
 * 3. Compare that with what we are drawing. A small difference is eased away
 *    over a few frames; only a large one is snapped, because at that size the
 *    player is already somewhere they cannot be.
 *
 * Pure: no clock, no three.js, no network. Tested in reconcile.test.ts.
 */

import { stepMovement, type MoverState, type Obstacles } from '@roomate/sim';
import { NET } from '@roomate/shared';

export interface PendingInput {
  readonly seq: number;
  readonly x: number;
  readonly z: number;
  readonly run: boolean;
  /** The time step the client predicted this input over, in seconds. */
  readonly dt: number;
}

/** Drop everything the server has already applied. */
export function pruneAcknowledged(
  pending: readonly PendingInput[],
  acknowledgedSeq: number,
): PendingInput[] {
  return pending.filter((input) => input.seq > acknowledgedSeq);
}

/** The authoritative state with every unacknowledged input replayed on top. */
export function replay(
  authoritative: MoverState,
  pending: readonly PendingInput[],
  obstacles: Obstacles,
): MoverState {
  let state = authoritative;
  for (const input of pending) {
    state = stepMovement(state, { x: input.x, z: input.z, run: input.run }, input.dt, obstacles);
  }
  return state;
}

/** Differences under this are left alone: easing them would only shimmer. */
const IGNORE_METRES = 0.02;

/** How much of the remaining error is taken out each second. */
const EASE_PER_SECOND = 8;

export interface Correction {
  readonly state: MoverState;
  /** True when the gap was too wide to ease and the raccoon was moved. */
  readonly snapped: boolean;
  readonly errorMetres: number;
}

/**
 * Blend what we are drawing towards where the server says we are.
 * `dt` is the frame time, so the easing runs at the same speed on any device.
 */
export function correct(predicted: MoverState, target: MoverState, dt: number): Correction {
  const errorMetres = Math.hypot(target.x - predicted.x, target.z - predicted.z);

  if (errorMetres < IGNORE_METRES) {
    return { state: predicted, snapped: false, errorMetres };
  }

  if (errorMetres > NET.reconcileSnapMetres) {
    // Past this the player is through a wall or a long way behind; carrying on
    // from the wrong place would be worse than the jump.
    return { state: target, snapped: true, errorMetres };
  }

  const k = Math.min(1, EASE_PER_SECOND * dt);
  return {
    state: {
      x: predicted.x + (target.x - predicted.x) * k,
      z: predicted.z + (target.z - predicted.z) * k,
      // Facing and speed are the player's own; the server's copy lags by a
      // round trip, so taking it here would fight the stick.
      facing: predicted.facing,
      speed: predicted.speed,
    },
    snapped: false,
    errorMetres,
  };
}
