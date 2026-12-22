/**
 * Being put down somewhere, as against walking there.
 *
 * On arriving on a street (the first time, out of a shop, off the map) the
 * view starts behind him. The bearing used to carry over: it began at the
 * house's fixed angle, or at whatever the last street had left it at, and
 * was kept for as long as nothing stood behind the lens, so he arrived
 * facing along the shops and the game looked at a wall.
 */

import { CAMERA_ARRIVAL } from '@roomate/content';

/** Whether he was put down here rather than walked: no last place, or further off than any step. */
export function putDown(
  last: { readonly x: number; readonly z: number } | null,
  x: number,
  z: number,
): boolean {
  return last === null || Math.hypot(x - last.x, z - last.z) > CAMERA_ARRIVAL.putDownMetres;
}

/** The lens's bearing behind somebody facing this way. Facing is in radians, 0 towards +Z. */
export function bearingBehind(facing: number): number {
  return (facing * 180) / Math.PI + 180;
}
