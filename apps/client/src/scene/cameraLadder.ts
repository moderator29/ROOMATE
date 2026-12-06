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

import { CAMERA_LADDER, type CameraLevel, type CameraStop, type NearWalls } from '@roomate/content';
import { distanceForAspect, pitchForAspect } from './cameraFraming.ts';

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

/** The stop a position counts as, for anything that works in whole levels. */
export function levelAt(position: number): CameraLevel {
  return stopAt(Math.round(position)).level;
}

/** True where the camera is still looking into the flat rather than at a world. */
export function isInterior(level: CameraLevel): boolean {
  return level === 'character' || level === 'room';
}
