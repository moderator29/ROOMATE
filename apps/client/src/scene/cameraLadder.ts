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
  CAMERA,
  CAMERA_LADDER,
  ladderIndexOf,
  type CameraLevel,
  type CameraStop,
  type NearWalls,
} from '@roomate/content';
import {
  distanceForAspect,
  pitchForAspect,
  readableDistance,
  streetLens,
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
export function readableCeiling(
  aspect: number,
  viewportHeightPx: number,
  outdoors = false,
): number {
  const top = CAMERA_LADDER.length - 1;
  const readable = (position: number): boolean => {
    const framing = outdoors
      ? streetFramingAt(position, aspect)
      : { ...framingAt(position, aspect), fov: CAMERA.fov };
    return framing.distance <= readableDistance(viewportHeightPx, framing.pitch, framing.fov);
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
 * Where a scene comes to rest on the ladder: the stop it names.
 *
 * Until 14 December this pulled every arrival in until the raccoon filled
 * 28% of the screen (`minRestingFraction`). BUILD-FLOW ruling 3 retired that
 * floor: the game now rests with him at about a fifth of the screen, and out
 * of doors that framing is the street camera's (`streetFramingAt`), not a
 * rung of this ladder. Indoors the flat names the room stop and rests there.
 */
export function restingIndex(level: CameraLevel): number {
  return ladderIndexOf(level);
}

/** The ladder position the street camera rests at: the room stop's slot. */
export const STREET_REST = ladderIndexOf('room');

/** A framing out of doors, which also chooses its own lens. */
export interface StreetFraming extends Framing {
  /** Vertical field of view, in degrees. */
  readonly fov: number;
  /** How far above the usual aim point the camera looks, in metres. */
  readonly aimLift: number;
  /** How far the aim stands to the side of him, in metres. */
  readonly sideShift: number;
}

/** How much closer the street camera comes at the character stop. */
const STREET_CLOSE = 0.65;

/**
 * The camera out of doors, anywhere on the ladder.
 *
 * At and below `STREET_REST` it is the low street camera (`streetLens`)
 * (closer at the character stop). Between there and the building stop it
 * eases — distance in log space, pitch, lens and aim together — onto the
 * ladder's own framing, so a pinch out lifts from a street-level view to
 * the roofs without a cut. Above the building stop it is the ladder.
 * `square` is how much of the picture is a square's rather than a street's.
 */
export function streetFramingAt(position: number, aspect: number, square = 0): StreetFraming {
  const held = Math.min(Math.max(position, 0), CAMERA_LADDER.length - 1);
  const building = ladderIndexOf('building');
  const street = streetLens(aspect, square);
  const level = levelAt(held);
  const nearWalls = stopAt(Math.round(held)).nearWalls;
  if (held === STREET_REST) return { ...street, level, nearWalls };
  if (held < STREET_REST) {
    const t = STREET_REST <= 0 ? 1 : held / STREET_REST;
    const close = Math.log(street.distance * STREET_CLOSE);
    const distance = Math.exp(close + (Math.log(street.distance) - close) * t);
    return { ...street, distance, level, nearWalls };
  }
  if (held >= building) {
    return { ...framingAt(held, aspect), fov: CAMERA.fov, aimLift: 0, sideShift: 0 };
  }
  const t = (held - STREET_REST) / (building - STREET_REST);
  const smooth = t * t * (3 - 2 * t);
  const top = framingAt(building, aspect);
  const distance = Math.exp(
    Math.log(street.distance) + (Math.log(top.distance) - Math.log(street.distance)) * smooth,
  );
  return {
    distance,
    pitch: street.pitch + (top.pitch - street.pitch) * smooth,
    fov: street.fov + (CAMERA.fov - street.fov) * smooth,
    aimLift: street.aimLift * (1 - smooth),
    sideShift: street.sideShift * (1 - smooth),
    level,
    nearWalls,
  };
}

/** The stop a position counts as, for anything that works in whole levels. */
export function levelAt(position: number): CameraLevel {
  return stopAt(Math.round(position)).level;
}

/** True where the camera is still looking into the flat rather than at a world. */
export function isInterior(level: CameraLevel): boolean {
  return level === 'character' || level === 'room';
}
