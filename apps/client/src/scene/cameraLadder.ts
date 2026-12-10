/**
 * One world, five heights.
 *
 * `CAMERA_LADDER` in `packages/content` names the stops — character, room,
 * building, neighbourhood, city. This turns a continuous position on that
 * ladder into a framing: how far back the camera sits, how far down it
 * looks, which level it counts as, and what the near walls do there.
 *
 * Everything is interpolated, and distance is interpolated in log space, so
 * climbing from the flat to the city is one continuous ease and never a cut.
 * Nothing here holds state; the rig owns the position and the world seam
 * owns the ceiling.
 */

import {
  CAMERA_LADDER,
  CAMERA_READABILITY,
  ladderIndexOf,
  type CameraLevel,
  type CameraStop,
  type NearWalls,
} from '@roomate/content';
import {
  characterFraction,
  distanceForAspect,
  pitchForAspect,
  readableDistance,
} from './cameraFraming.ts';

/** The framing at one point on the ladder. */
export interface Framing {
  /** How far back the camera sits, in metres. */
  readonly distance: number;
  /** How far above the horizon it sits, in degrees. */
  readonly pitch: number;
  /** The stop the player would call this: the nearest one. */
  readonly level: CameraLevel;
  readonly nearWalls: NearWalls;
}

function stopAt(index: number): CameraStop {
  const clamped = Math.min(Math.max(index, 0), CAMERA_LADDER.length - 1);
  const stop = CAMERA_LADDER[clamped];
  // CAMERA_LADDER is a non-empty literal and the index is clamped into it,
  // so this only ever guards against the list being emptied by a bad edit.
  if (stop === undefined) throw new Error('The camera ladder has no stops.');
  return stop;
}

/** The distance a stop wants at this viewport. */
function stopDistance(index: number, aspect: number): number {
  return distanceForAspect(aspect, stopAt(index));
}

/** The pitch a stop wants: its own, or the aspect blend for the interiors. */
function stopPitch(index: number, aspect: number): number {
  return stopAt(index).pitch ?? pitchForAspect(aspect);
}

/** Distance and pitch anywhere on the ladder. */
export function framingAt(position: number, aspect: number): Framing {
  const held = Math.min(Math.max(position, 0), CAMERA_LADDER.length - 1);
  const low = Math.floor(held);
  const t = held - low;

  const nearDistance = stopDistance(low, aspect);
  const farDistance = stopDistance(low + 1, aspect);
  const nearPitch = stopPitch(low, aspect);
  const farPitch = stopPitch(low + 1, aspect);

  // Log space: every level is the same proportional step, so the ease reads
  // as one continuous climb rather than a crawl at the bottom and a leap at
  // the top.
  const distance = Math.exp(
    Math.log(nearDistance) + (Math.log(farDistance) - Math.log(nearDistance)) * t,
  );
  const pitch = nearPitch + (farPitch - nearPitch) * t;
  const nearest = stopAt(Math.round(held));
  return { distance, pitch, level: nearest.level, nearWalls: nearest.nearWalls };
}

/**
 * The resting framing is always reachable: however short the window, the
 * player can get back to the camera the game is played at.
 */
const FLOOR = ladderIndexOf('room');

/** How finely the ceiling is searched for. A fortieth of a stop is invisible. */
const CEILING_STEPS = 24;

/**
 * The highest the player may climb on this screen before the raccoon stops
 * being readable.
 *
 * Distance grows as the ladder climbs and the pitch steepens, and both of
 * those make him smaller, so "still readable" is true at the bottom and false
 * at the top and never flips back: a binary search finds the edge. The answer
 * is a position rather than a stop, so a screen with room for most of the
 * neighbourhood gets most of it instead of being sent back down to the
 * building.
 */
export function readableCeiling(aspect: number, viewportHeightPx: number): number {
  const top = CAMERA_LADDER.length - 1;
  const readable = (position: number): boolean => {
    const framing = framingAt(position, aspect);
    return framing.distance <= readableDistance(viewportHeightPx, framing.pitch);
  };
  if (readable(top)) return top;
  let low = FLOOR;
  let high = top;
  for (let i = 0; i < CEILING_STEPS; i += 1) {
    const middle = (low + high) / 2;
    if (readable(middle)) low = middle;
    else high = middle;
  }
  return low;
}

/**
 * The highest *whole stop* a scene may come to rest on and still have the
 * raccoon be the subject of the frame.
 *
 * The ladder is the player's: they may pinch out to a whole street, and
 * `readableCeiling` above is the only thing that stops them. This is the
 * other end of the same idea and applies to nobody but the game itself —
 * the framing a scene hands the player on arrival, which they did not ask
 * for and cannot be blamed for.
 *
 * The flat asks to rest at the room stop and gets it. The street asked for
 * the building stop, 17 m, and the raccoon was 9.1% of the screen there:
 * worse than the flat the founder complained about. This brings that
 * arrival down to the last rung where he is still at least
 * `CAMERA_READABILITY.minRestingFraction` of the height of the screen,
 * without touching the scene, the rung above it, or the pinch.
 *
 * Never below the room stop: on a phone held upright nothing on the ladder
 * clears the fraction, and the answer to a portrait phone is the card
 * asking for it to be turned (CLAUDE.md §3), not a camera inside a wall.
 */
export function restingRung(level: CameraLevel, aspect: number): number {
  const wanted = ladderIndexOf(level);
  for (let index = wanted; index > FLOOR; index -= 1) {
    const framing = framingAt(index, aspect);
    if (characterFraction(framing.distance, framing.pitch) >= CAMERA_READABILITY.minRestingFraction)
      return index;
  }
  return Math.min(wanted, FLOOR);
}

/** The stop a position counts as, for anything that works in whole levels. */
export function levelAt(position: number): CameraLevel {
  return stopAt(Math.round(position)).level;
}

/** True where the camera is still looking into the flat rather than at a world. */
export function isInterior(level: CameraLevel): boolean {
  return level === 'character' || level === 'room';
}
