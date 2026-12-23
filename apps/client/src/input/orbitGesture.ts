/**
 * Drag to orbit, as numbers (VISUAL-REBOOT §2.1). One finger or the mouse
 * dragged across the world turns the camera round the raccoon and tilts it
 * a little. Two fingers are a pinch, which is the zoom's, never a turn.
 */

import { CAMERA_ORBIT } from '@roomate/content';

/** The player's own turn on top of the camera's bearing and pitch, in degrees. */
export interface Orbit {
  yaw: number;
  tilt: number;
  /** When the player last turned it, in milliseconds (`performance.now()`). */
  movedAt: number;
  /** True while a finger or the mouse is down on a drag, moving or not. */
  held?: boolean;
}

/**
 * Every degree the player's own hand has turned the camera, added up and
 * never eased back. A held direction is re-read by exactly this much
 * (`useInput.ts`): the turn he made himself moves "up the screen" with it,
 * the turns the camera makes on its own do not.
 */
export const playerTurn = { degrees: 0 };

/** The turn after a drag of `dx`, `dy` pixels; `range` holds the yaw, as indoors. */
export function orbitBy(
  orbit: Pick<Orbit, 'yaw' | 'tilt'>,
  dx: number,
  dy: number,
  range: number = Number.POSITIVE_INFINITY,
): { readonly yaw: number; readonly tilt: number } {
  const turned = orbit.yaw - dx * CAMERA_ORBIT.degreesPerPixel;
  const yaw = Number.isFinite(range)
    ? Math.min(range, Math.max(-range, turned))
    : ((((turned + 180) % 360) + 360) % 360) - 180;
  const tilt = Math.min(
    CAMERA_ORBIT.tiltRange,
    Math.max(-CAMERA_ORBIT.tiltRange, orbit.tilt + dy * CAMERA_ORBIT.tiltPerPixel),
  );
  return { yaw, tilt };
}

type Turned = Pick<Orbit, 'yaw' | 'tilt'>;

/**
 * Where a drag is measured from. The rig may write the turn while a finger
 * is down (put back to none as he is put down somewhere, or steps out of a
 * car); the drag then goes on from `now` and from where the finger is, and
 * does not throw the old turn back in.
 */
export function rebased(
  start: Turned & { readonly x: number; readonly y: number },
  left: Turned,
  now: Turned,
  finger: { readonly x: number; readonly y: number },
): { x: number; y: number; yaw: number; tilt: number } {
  if (left.yaw === now.yaw && left.tilt === now.tilt) return { ...start };
  return { x: finger.x, y: finger.y, yaw: now.yaw, tilt: now.tilt };
}

/** How long ago the player last turned the lens, in milliseconds: 0 while he is at it, for ever if he never has. */
export function sinceHisTurn(orbit: Orbit, now: number = performance.now()): number {
  if (orbit.held === true) return 0;
  return orbit.movedAt === 0 ? Number.POSITIVE_INFINITY : now - orbit.movedAt;
}

/** True once a press has travelled far enough to be a drag rather than a tap. */
export function isDrag(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) >= CAMERA_ORBIT.slopPixels;
}

/**
 * How much of the player's turn is left after easing back behind him: none
 * while he stands still or has only just set off, all of it gone after
 * `returnMs` more of walking.
 */
export function orbitReturn(walkingMs: number, delta: number): number {
  if (walkingMs < CAMERA_ORBIT.returnAfterMs) return 1;
  return Math.exp((-delta * 1000) / CAMERA_ORBIT.returnMs);
}
