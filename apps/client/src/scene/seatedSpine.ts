/**
 * Leaning back on a seat that has a back.
 *
 * The founder's picture of 22 December: a raccoon on a sofa sat bolt upright
 * with a hand of air behind him. A sofa cut for a raccoon still has to leave
 * his knees past its front edge, so his hips cannot reach the backrest and
 * nobody sitting straight can lean on it. A person slouches: his pelvis
 * rolls back until his back meets the cushion, his chest curls forward again
 * over it and his head comes level to look at the room. This draws that over
 * whatever clip he plays, by the angle `reclineFor` (`restFit.ts`) finds for
 * his own back on this seat.
 *
 * It turns the hip bone, which carries the thighs: call it before `bendLegs`.
 */

import { Quaternion, Vector3, type Object3D } from 'three';
import { LAPTOP, REST } from '@roomate/content';

export interface Trunk {
  readonly hips: Object3D;
  /** From his waist up to his chest. */
  readonly spine: readonly Object3D[];
  /** His neck, then his head. */
  readonly neck: readonly Object3D[];
}

/** The bones he leans with, or null if his rig has no such trunk. */
export function findTrunk(find: (name: string) => Object3D | undefined): Trunk | null {
  const bones = (...names: readonly string[]): Object3D[] =>
    names.flatMap((name) => find(`mixamorig:${name}`) ?? []);
  const hips = find('mixamorig:Hips');
  const spine = bones('Spine', 'Spine1', 'Spine2');
  const neck = bones('Neck', 'Head');
  return hips === undefined || spine.length === 0 || neck.length === 0
    ? null
    : { hips, spine, neck };
}

const side = new Vector3();
const axis = new Vector3();
const parent = new Quaternion();
const turn = new Quaternion();

function tip(bone: Object3D, about: Vector3, angle: number): void {
  axis.copy(about);
  if (bone.parent !== null) {
    axis.applyQuaternion(bone.parent.getWorldQuaternion(parent).invert());
  }
  bone.quaternion.premultiply(turn.setFromAxisAngle(axis, angle));
  bone.updateMatrixWorld(true);
}

/**
 * Leans him back `angle` radians, and `over` to his right, on to the arm he
 * has out. `forward` is the way he faces, level, in the world.
 */
export function leanBack(trunk: Trunk, forward: Vector3, angle: number, over = 0): void {
  if (Math.abs(angle) < 1e-4) return;
  side.set(forward.z, 0, -forward.x).normalize();
  const { curl, level } = REST.seat.recline;
  tip(trunk.hips, side, -angle);
  for (const bone of trunk.spine) {
    tip(bone, side, (angle * curl) / trunk.spine.length);
    tip(bone, forward, over / trunk.spine.length);
  }
  for (const bone of trunk.neck) {
    tip(bone, side, (angle * level) / trunk.neck.length);
    tip(bone, forward, -over / trunk.neck.length);
  }
}

/** Leans him in over what he is at by `angle` radians, from his waist up, his face still on it. */
export function leanIn(trunk: Trunk, forward: Vector3, angle: number): void {
  if (angle < 1e-4) return;
  side.set(forward.z, 0, -forward.x).normalize();
  for (const bone of trunk.spine) tip(bone, side, angle / trunk.spine.length);
  for (const bone of trunk.neck)
    tip(bone, side, (-angle * LAPTOP.leanIn.level) / trunk.neck.length);
}
