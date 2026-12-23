/**
 * Which way to point somebody who has to be walked to: at the next turn of
 * the way there, not at him through a wall.
 */

import { FLAT_3B, OFFSCREEN_MARKS } from '@roomate/content';
import { findPath, navGridFor } from '@roomate/sim';

export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** The first turn of the way worth walking to, or the one he is walking to. */
export function nextTurn(from: Spot, to: Spot): Spot {
  const far = ({ x, z }: Spot): boolean =>
    Math.hypot(x - from.x, z - from.z) > OFFSCREEN_MARKS.nextTurnMetres;
  return findPath(navGridFor(FLAT_3B), from, to).find(far) ?? to;
}

/**
 * The bearing on the screen, in degrees, of a spot on the floor: 0 is right,
 * 90 is down, as CSS turns. Under a camera standing at `yaw` round him.
 */
export function bearingOnScreen(from: Spot, to: Spot, yaw: number): number {
  const turn = (yaw * Math.PI) / 180;
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const right = dx * Math.cos(turn) - dz * Math.sin(turn);
  const nearer = dx * Math.sin(turn) + dz * Math.cos(turn);
  return (Math.atan2(nearer, right) * 180) / Math.PI;
}
