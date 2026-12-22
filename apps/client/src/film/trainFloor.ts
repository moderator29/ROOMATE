/**
 * The floor of film 2's train shot: open platform, open car, and between the
 * two only the clear width of one doorway. Whoever steps aside for somebody
 * steps along the queue there, never into a leaf or the frame.
 */

import { HERO_RAIL_TRACK, HERO_TRAIN_DOORS, RIVERSIDE_CENTRAL } from '@roomate/content';

const T = RIVERSIDE_CENTRAL.train;
const P = RIVERSIDE_CENTRAL.platforms;
const door = HERO_TRAIN_DOORS.find((d) => d.car === 1 && d.door === 1);
if (door === undefined) throw new Error('The hero train has lost the door its riders board by.');
const [doorX, , carSideZ] = door.at;
const platformEdgeZ = P.islands[0] - (P.width / 2) * HERO_RAIL_TRACK.side;

/** A raccoon's half width at the shoulders and belly, the widest of the cast. */
const BODY_HALF_M = 0.27;
/** What each leaf keeps in the frame when it is fully open (`Train.tsx`). */
const LEAF_LEFT_M = 0.05;

/** The doorway a body boards through, and the strip it crosses from platform to car. */
export const BOARDING = {
  doorX,
  carSideZ,
  halfM: BODY_HALF_M,
  /** How far off the doorway's middle his own middle may be. */
  clearM: T.doorWidth / 2 - LEAF_LEFT_M - BODY_HALF_M,
  fromZ: Math.min(platformEdgeZ, carSideZ) - BODY_HALF_M,
  toZ: Math.max(platformEdgeZ, carSideZ) + BODY_HALF_M,
} as const;

/** Whether a rider can stand at a spot. */
export function trainFloor(x: number, z: number): boolean {
  if (z < BOARDING.fromZ || z > BOARDING.toZ) return true;
  return Math.abs(x - doorX) <= BOARDING.clearM;
}
