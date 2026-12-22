import { type Object3D, type Quaternion, Vector3 } from 'three';
import { aim } from './seatedLegs.ts';

/**
 * Legs that lie on the mattress, not in it.
 *
 * Lying on his side his upper leg falls forward and down, and its knee and
 * ankle came out lower than his hip's own side. The bed's support used to
 * answer that by lifting ALL of him until the lowest ankle cleared the
 * mattress: he slept propped on one foot, his hips and head a hand's length
 * in the air and the pillow unused under his chin (measured 22 December:
 * hip joint 0.185 m over where it should rest, one ankle carrying him).
 * Now only his hips, chest and head carry him, and a leg that would be in
 * the mattress is turned up at the hip, then at the knee, until it rests on it.
 */

const at = new Vector3();
const from = new Vector3();
const way = new Vector3();

/** One bone turned so the joint after it is no lower than `floor` (world metres). */
function raise(bone: Object3D, joint: Object3D, floor: number, weight: number): void {
  /* The turn keeps the bone's length, so the height is closed on in a few steps. */
  for (let pass = 0; pass < 3; pass += 1) {
    joint.getWorldPosition(at);
    if (at.y >= floor - 1e-4) return;
    bone.getWorldPosition(from);
    at.y = floor;
    aim(bone, joint, way.subVectors(at, from).normalize(), weight);
  }
}

/**
 * Rest one leg on a surface at `surfaceY` (world metres): the knee at least
 * `kneeM` over it and the ankle at least `ankleM`, by `weight` from 0 (as
 * the clip has it) to 1. The bones it turns are noted in `were` first, as
 * they stood, so the caller can put them back before the next frame's clip.
 */
export function restLegOn(
  thigh: Object3D,
  knee: Object3D,
  ankle: Object3D,
  surfaceY: number,
  kneeM: number,
  ankleM: number,
  weight: number,
  were: { bone: Object3D; turn: Quaternion }[],
): void {
  if (weight <= 0) return;
  were.push(
    { bone: thigh, turn: thigh.quaternion.clone() },
    { bone: knee, turn: knee.quaternion.clone() },
  );
  raise(thigh, knee, surfaceY + kneeM, weight);
  raise(knee, ankle, surfaceY + ankleM, weight);
}
