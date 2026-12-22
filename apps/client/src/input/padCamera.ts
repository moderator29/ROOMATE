/**
 * A gamepad's right stick and triggers, as the same two things a finger
 * does to the camera: a turn (`orbitGesture.ts`) and a zoom
 * (`zoomGesture.ts`). Nothing here owns state; it moves the rig's own.
 *
 * Rates are per second, so the camera turns at the same speed at any frame
 * rate. The pad itself is `gamepad.ts`: dead zone, standard layout only,
 * and nothing until the stick has been seen at rest.
 */

import { CAMERA_ORBIT, GAMEPAD } from '@roomate/content';
import type { PadRead } from './gamepad.ts';
import { playerTurn, type Orbit } from './orbitGesture.ts';
import { clampPosition } from './zoomGesture.ts';

/** The part of the zoom's state this moves. */
export interface ZoomHeld {
  position: number;
  movedAt: number;
}

/**
 * One frame of the pad on the camera. Returns true if it moved anything.
 * `range` holds the turn indoors, as a drag is held; `top` is the zoom's ceiling.
 */
export function padCamera(
  pad: Pick<PadRead, 'look' | 'zoom'>,
  delta: number,
  orbit: Orbit,
  zoom: ZoomHeld,
  range: number,
  top: number,
  now: number,
): boolean {
  let moved = false;
  if (pad.look.x !== 0 || pad.look.y !== 0) {
    /* Stick right swings the view right, the same way a drag to the left does. */
    const turned = orbit.yaw - pad.look.x * GAMEPAD.orbitDegreesPerSecond * delta;
    const yaw = Number.isFinite(range)
      ? Math.min(range, Math.max(-range, turned))
      : ((((turned + 180) % 360) + 360) % 360) - 180;
    playerTurn.degrees += yaw - orbit.yaw;
    orbit.yaw = yaw;
    orbit.tilt = Math.min(
      CAMERA_ORBIT.tiltRange,
      Math.max(
        -CAMERA_ORBIT.tiltRange,
        orbit.tilt + pad.look.y * GAMEPAD.tiltDegreesPerSecond * delta,
      ),
    );
    orbit.movedAt = now;
    moved = true;
  }
  if (pad.zoom !== 0) {
    /* The right trigger comes in: down the ladder. */
    zoom.position = clampPosition(
      zoom.position - pad.zoom * GAMEPAD.zoomStopsPerSecond * delta,
      top,
    );
    zoom.movedAt = now;
    moved = true;
  }
  return moved;
}
