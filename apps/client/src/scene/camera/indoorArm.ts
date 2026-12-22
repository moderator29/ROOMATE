/**
 * The indoor camera's spring arm (VISUAL-REBOOT §2.1), as numbers: how
 * long the arm from the raccoon to the lens can be in this room.
 *
 * Two things shorten it. The ceiling: the lens stays under it, so the
 * ceiling and its lights are in frame. And the flat's outer walls: the lens
 * never leaves the flat, so it never looks at the back of a wall with the
 * void behind it. An inner wall does not stop it; that wall fades
 * (`wallFade.ts`), and the next room is seen through it.
 */

import { CAMERA_INDOOR } from '@roomate/content';
import type { RoomSpan } from '../roomFrame.ts';

const STEP = 0.05;

/** The longest arm whose lens is still under the ceiling, at this pitch. */
export function armUnderCeiling(aimY: number, ceiling: number, pitchDegrees: number): number {
  const rise = Math.sin((pitchDegrees * Math.PI) / 180);
  const headroom = ceiling - CAMERA_INDOOR.ceilingClearance - aimY;
  if (rise <= 1e-3) return Number.POSITIVE_INFINITY;
  return Math.max(0, headroom / rise);
}

function inside(rooms: readonly RoomSpan[], x: number, z: number): boolean {
  return rooms.some((r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1]);
}

/** True when a point and a margin round it are all inside the flat. */
function clear(rooms: readonly RoomSpan[], x: number, z: number, margin: number): boolean {
  return (
    inside(rooms, x, z) &&
    inside(rooms, x + margin, z) &&
    inside(rooms, x - margin, z) &&
    inside(rooms, x, z + margin) &&
    inside(rooms, x, z - margin)
  );
}

/**
 * How far the arm can reach from `focus` along `toward` (the flat direction
 * from him to the camera, any length) before the lens would come within
 * `margin` of the flat's outside. Never more than `wanted`. A raccoon
 * standing outside every room (a doorway's threshold) keeps the full arm.
 */
export function armInsideFlat(
  rooms: readonly RoomSpan[],
  focus: readonly [number, number],
  toward: readonly [number, number],
  wanted: number,
  margin: number = CAMERA_INDOOR.wallMargin,
): number {
  if (rooms.length === 0 || !inside(rooms, focus[0], focus[1])) return wanted;
  const length = Math.hypot(toward[0], toward[1]);
  if (length < 1e-6) return wanted;
  const ux = toward[0] / length;
  const uz = toward[1] / length;
  const open = (t: number): boolean => clear(rooms, focus[0] + ux * t, focus[1] + uz * t, margin);
  let reach = 0;
  for (let t = STEP; t <= wanted + 1e-9; t += STEP) {
    if (!open(t)) {
      /* To the millimetre, so walking along a wall does not step the lens. */
      let shut = t;
      for (let i = 0; i < 6; i += 1) {
        const mid = (reach + shut) / 2;
        if (open(mid)) reach = mid;
        else shut = mid;
      }
      break;
    }
    reach = t;
  }
  return Math.min(wanted, reach);
}

/**
 * The arm the indoor camera uses: what the stop asks for, held under the
 * ceiling and inside the flat, and never so short he fills the lens.
 */
export function indoorArm(
  rooms: readonly RoomSpan[],
  focus: readonly [number, number, number],
  toward: readonly [number, number],
  wanted: number,
  ceiling: number,
  pitchDegrees: number,
  aimHeight: number = CAMERA_INDOOR.aimHeight,
): number {
  const aimY = focus[1] + aimHeight;
  const capped = Math.min(wanted, armUnderCeiling(aimY, ceiling, pitchDegrees));
  const kept = armInsideFlat(rooms, [focus[0], focus[2]], toward, capped);
  return Math.max(CAMERA_INDOOR.minArm, kept);
}

/**
 * The pitch that keeps the lens in the building. With his back to an outer
 * wall there is no room behind him for even the shortest arm, and the lens
 * used to go through the wall and look at the back of it. It climbs over
 * him instead: as steep as it takes for the arm to stand in the room there
 * is, never lower than was asked for.
 */
export function pitchInside(
  rooms: readonly RoomSpan[],
  focus: readonly [number, number],
  toward: readonly [number, number],
  arm: number,
  pitchDegrees: number,
): number {
  if (arm <= 0) return pitchDegrees;
  const out = arm * Math.cos((pitchDegrees * Math.PI) / 180);
  const reach = armInsideFlat(rooms, focus, toward, out);
  if (reach >= out) return pitchDegrees;
  const steep = (Math.acos(reach / arm) * 180) / Math.PI;
  return Math.min(CAMERA_INDOOR.steepest, Math.max(pitchDegrees, steep));
}
