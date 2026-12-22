/**
 * The indoor camera's spring arm (VISUAL-REBOOT §2.1), as numbers: how
 * long the arm from the raccoon to the lens can be in this room.
 *
 * One thing shortens it: the ceiling. The lens stays under it, so the
 * ceiling and its lights are in frame.
 *
 * It used to be held inside the flat's outer walls as well, so the lens
 * never looked at the back of a wall. That rule went on 22 December 2026
 * with the agreement of lane `bodies`, who wrote it: the house bearing puts
 * the lens south-east of him, so in every room on the south or east edge
 * the arm collapsed to its shortest and his face filled a phone. The lens
 * may stand outside now, and the wall between fades like any other
 * (`wallFade.ts`), with what hangs on it (`foregroundFade.ts`). One rule,
 * not two.
 */

import { CAMERA_INDOOR } from '@roomate/content';

/** The longest arm whose lens is still under the ceiling, at this pitch. */
export function armUnderCeiling(aimY: number, ceiling: number, pitchDegrees: number): number {
  const rise = Math.sin((pitchDegrees * Math.PI) / 180);
  const headroom = ceiling - CAMERA_INDOOR.ceilingClearance - aimY;
  if (rise <= 1e-3) return Number.POSITIVE_INFINITY;
  return Math.max(0, headroom / rise);
}

/**
 * The arm the indoor camera uses: what the stop asks for, held under the
 * ceiling, and never so short he fills the lens.
 */
export function indoorArm(
  wanted: number,
  ceiling: number,
  pitchDegrees: number,
  aimHeight: number = CAMERA_INDOOR.aimHeight,
): number {
  return Math.max(
    CAMERA_INDOOR.minArm,
    Math.min(wanted, armUnderCeiling(aimHeight, ceiling, pitchDegrees)),
  );
}
