/**
 * The first look: on coming home the lens stands a quarter to the front of
 * him, so the player sees his own face once before he sees his back; on
 * coming into any other place it stands behind him, and the place is seen
 * first. Then it eases round to where the rig would have it.
 *
 * It is an extra turn on top of the rig's own bearing, held for a moment
 * and then eased to nothing. It ends early the moment he walks, and it
 * starts from the turn already on screen, so nothing jumps.
 *
 * The hold is counted from the moment the player can see him, not from the
 * moment the scene was mounted: a room still under its loading veil, or a
 * raccoon not yet drawn, spends none of it (`stepArrival`). Pure: the rig
 * says what is on screen and keeps the state.
 */

import { CAMERA_ARRIVAL } from '@roomate/content';

/** The short way round from one bearing to another, in degrees, -180 to 180. */
function turnBetween(from: number, to: number): number {
  return ((((to - from + 540) % 360) + 360) % 360) - 180;
}

/** Whether an arrival turns the lens at all: in a room, and nowhere under the sky. */
export function takesFirstLook(
  indoors: boolean,
  openAir: boolean,
  reducedMotion: boolean,
): boolean {
  return indoors && !openAir && !reducedMotion;
}

/**
 * The first look's turn. At home it is his own face. Anywhere else the first
 * thing to see is the place, past his back: he comes in facing it, so a lens
 * turned to his face looks back at the door. The market hall was an empty
 * corner and a window, with every stall behind the lens.
 */
export function firstTurn(home: boolean, facing: number, bearing: number, range: number): number {
  return home ? arrivalTurn(facing, bearing, range) : behindTurn(facing, bearing, range);
}

/**
 * How long the first look is held while he stands still. His face at home is
 * a glance; a place is looked at until he walks, or a club entered from the
 * side showed its hall for two seconds and then swung back to its own door.
 */
export function firstHold(home: boolean): number {
  return home ? CAMERA_ARRIVAL.holdMs : Number.POSITIVE_INFINITY;
}

/** The least turn that brings the lens round behind him, held as `arrivalTurn` holds it. */
function behindTurn(facing: number, bearing: number, range: number): number {
  const off = turnBetween(bearing, facing + 180);
  const past = Math.max(0, Math.abs(off) - CAMERA_ARRIVAL.behindDegrees);
  return Math.sign(off) * Math.min(range, past);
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
 * first, and anywhere but home only when he walks.
 */
export function arrivalShare(
  sinceMs: number,
  leftAtMs: number | null,
  tuning: typeof CAMERA_ARRIVAL = CAMERA_ARRIVAL,
  holdMs: number = tuning.holdMs,
): number {
  const easeFrom = Math.min(holdMs, leftAtMs ?? Number.POSITIVE_INFINITY);
  if (sinceMs <= easeFrom) return 1;
  const t = Math.min(1, (sinceMs - easeFrom) / tuning.easeMs);
  /* In and out, so it neither starts nor lands with a jolt. */
  return 1 - t * t * (3 - 2 * t);
}

/** The first look as the rig keeps it between frames. */
export interface ArrivalClock {
  /** The extra turn taken when he arrived, in degrees. */
  readonly turn: number;
  /** How long the turn is held if he stands still (`firstHold`). */
  readonly holdMs: number;
  /** How long the player has been able to see him. */
  sinceMs: number;
  /** When, on that clock, he first walked; null until he does. */
  leftAtMs: number | null;
}

/**
 * One frame of the first look; returns how much of the turn is left.
 *
 * `seen` is whether the player can see him this frame: the veil is off and
 * his body is drawn. Until then the lens waits at the front quarter and the
 * clock stands still, so the two seconds are never spent behind a cover.
 * Walking is counted even unseen: someone who is already moving is not
 * turned to face the lens. A long frame counts for a short one, so a hitch
 * as the room appears does not spend the hold.
 */
export function stepArrival(
  clock: ArrivalClock,
  deltaMs: number,
  seen: boolean,
  walking: boolean,
  tuning: typeof CAMERA_ARRIVAL = CAMERA_ARRIVAL,
): number {
  if (seen) clock.sinceMs += Math.min(deltaMs, tuning.longestFrameMs);
  if (walking && clock.leftAtMs === null) clock.leftAtMs = clock.sinceMs;
  return arrivalShare(clock.sinceMs, clock.leftAtMs, tuning, clock.holdMs);
}
