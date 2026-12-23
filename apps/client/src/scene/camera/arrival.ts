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

import { CAMERA_ARRIVAL, CAMERA_FOREGROUND } from '@roomate/content';
import { coveredShare, type Standing } from './foregroundFade.ts';

type ArrivalTuning = { readonly [key in keyof typeof CAMERA_ARRIVAL]: number };

/** The short way round from one bearing to another, in degrees, -180 to 180. */
function turnBetween(from: number, to: number): number {
  return ((((to - from + 540) % 360) + 360) % 360) - 180;
}

/**
 * Whether an arrival turns the lens at all: in a room, and nowhere under the
 * sky. His own face at home is a flourish that swings away by itself, so
 * whoever asked for less motion has none; the place he comes into is a cut,
 * and they see it like anybody else.
 */
export function takesFirstLook(
  indoors: boolean,
  openAir: boolean,
  home: boolean,
  reducedMotion: boolean,
): boolean {
  return indoors && !openAir && !(home && reducedMotion);
}

/** The same first look with nothing eased, for reduced motion. */
export const ARRIVAL_CUT = { ...CAMERA_ARRIVAL, easeMs: 0 } as const;

/**
 * The first look's turn. At home it is his own face. Anywhere else the first
 * thing to see is the place, past his back: he comes in facing it, so a lens
 * turned to his face looks back at the door. The market hall was an empty
 * corner and a window, with every stall behind the lens.
 */
export function firstTurn(
  home: boolean,
  facing: number,
  bearing: number,
  range: number,
  stands?: Stands,
): number {
  return home ? arrivalTurn(facing, bearing, range) : behindTurn(facing, bearing, stands);
}

/** Where he stands on a floor that runs from nought to its width and its depth, in metres. */
export interface Stands {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** What stands there and does not fade for the lens, as the fade sees a piece, and how far off and how high the lens stands. */
  readonly solids?: readonly Standing[] | undefined;
  readonly lens?: { readonly flat: number; readonly y: number };
}

/** Whether something that does not fade is between him and a lens on this bearing. */
function walledOff({ x, z, solids = [], lens }: Stands, bearing: number): boolean {
  if (lens === undefined) return false;
  const way = (bearing * Math.PI) / 180;
  const eye = [x + Math.sin(way) * lens.flat, lens.y, z + Math.cos(way) * lens.flat] as const;
  return solids.some((thing) => coveredShare(thing, eye, [x, 0, z]) > CAMERA_FOREGROUND.coverGone);
}

/** How far the floor runs from him along a bearing, in metres. */
export function floorAlong({ x, z, width, depth }: Stands, bearing: number): number {
  const along = (from: number, way: number, size: number): number =>
    Math.abs(way) < 1e-9 ? Infinity : ((way > 0 ? size : 0) - from) / way;
  const way = (bearing * Math.PI) / 180;
  return Math.min(along(x, Math.sin(way), width), along(z, Math.cos(way), depth));
}

/**
 * How long the first look is held while he stands still. His face at home is
 * a glance; a place is looked at until he walks, or a club entered from the
 * side showed its hall for two seconds and then swung back to its own door.
 */
export function firstHold(home: boolean): number {
  return home ? CAMERA_ARRIVAL.holdMs : Number.POSITIVE_INFINITY;
}

/**
 * The least turn that brings the lens round behind him. It is a cut and not a
 * turn he watches, so it is not held to a drag's range: held, it stood in
 * front of whoever stepped out of a lift that opens towards this camera.
 *
 * Where that looks at a wall beside him with the floor behind the lens (out
 * of a lift in the corner of a corridor), it stands behind his other shoulder.
 * And where it would stand inside a shop front, which does not fade, it comes
 * round him until it is clear.
 */
function behindTurn(facing: number, bearing: number, stands?: Stands): number {
  const off = turnBetween(bearing, facing + 180);
  const past = Math.max(0, Math.abs(off) - CAMERA_ARRIVAL.behindDegrees);
  const least = Math.sign(off) * past;
  if (stands === undefined) return least;
  if (walledOff(stands, bearing + least)) {
    for (let step = 5; step <= 180; step += 5)
      for (const side of [-1, 1])
        if (!walledOff(stands, bearing + least + side * step)) return least + side * step;
  }
  if (past === 0) return least;
  const other = off + Math.sign(off) * CAMERA_ARRIVAL.behindDegrees;
  const sees = (turn: number): number => floorAlong(stands, bearing + turn + 180);
  return sees(least) >= floorAlong(stands, bearing + least) || sees(least) >= sees(other)
    ? least
    : other;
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
  tuning: ArrivalTuning = CAMERA_ARRIVAL,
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
  tuning: ArrivalTuning = CAMERA_ARRIVAL,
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
  tuning: ArrivalTuning = CAMERA_ARRIVAL,
): number {
  if (seen) clock.sinceMs += Math.min(deltaMs, tuning.longestFrameMs);
  if (walking && clock.leftAtMs === null) clock.leftAtMs = clock.sinceMs;
  return arrivalShare(clock.sinceMs, clock.leftAtMs, tuning, clock.holdMs);
}
