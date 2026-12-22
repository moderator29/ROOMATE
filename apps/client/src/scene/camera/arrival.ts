/**
 * The first look: on arriving somewhere the lens stands a quarter to the
 * front of him, so the player sees his own face once before he sees his
 * back; then it eases round to where the rig would have it.
 *
 * It is an extra turn on top of the rig's own bearing, held for a moment
 * and then eased to nothing. It ends early the moment he walks, and it
 * starts from the turn already on screen, so nothing jumps. Pure: the rig
 * keeps the clock.
 */

import { CAMERA_ARRIVAL } from '@roomate/content';

/** The short way round from one bearing to another, in degrees, -180 to 180. */
function turnBetween(from: number, to: number): number {
  return ((((to - from + 540) % 360) + 360) % 360) - 180;
}

/**
 * The extra turn that puts the lens a quarter to the front of him.
 *
 * `facing` is the way he looks and `bearing` where the rig's lens stands
 * from him, both in degrees with 0 towards +Z. The lens is in front of him
 * when its bearing is his facing; a quarter off that, on whichever side is
 * the shorter way from where the rig is. `range` holds it as a drag is held
 * indoors, so a room cut for one side is never looked at from the other.
 */
export function arrivalTurn(
  facing: number,
  bearing: number,
  range: number = Number.POSITIVE_INFINITY,
  tuning: typeof CAMERA_ARRIVAL = CAMERA_ARRIVAL,
): number {
  const left = turnBetween(bearing, facing - tuning.frontQuarterDegrees);
  const right = turnBetween(bearing, facing + tuning.frontQuarterDegrees);
  const turn = Math.abs(left) <= Math.abs(right) ? left : right;
  return Number.isFinite(range) ? Math.min(range, Math.max(-range, turn)) : turn;
}

/**
 * How much of that turn is left, 1 to 0: all of it while it is held, then
 * eased out. `sinceMs` is how long since he arrived; `leftAtMs` is when he
 * first walked, or null if he has not: the ease starts at whichever comes
 * first.
 */
export function arrivalShare(
  sinceMs: number,
  leftAtMs: number | null,
  tuning: typeof CAMERA_ARRIVAL = CAMERA_ARRIVAL,
): number {
  const easeFrom = Math.min(tuning.holdMs, leftAtMs ?? Number.POSITIVE_INFINITY);
  if (sinceMs <= easeFrom) return 1;
  const t = Math.min(1, (sinceMs - easeFrom) / tuning.easeMs);
  /* In and out, so it neither starts nor lands with a jolt. */
  return 1 - t * t * (3 - 2 * t);
}
