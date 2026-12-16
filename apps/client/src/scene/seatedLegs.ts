/**
 * Knees bent on a seat.
 *
 * The founder, 15 December: the raccoons look as if they are standing on
 * the chairs and sofas. The generated `sit` clips hold the legs nearly
 * straight under the hips, so on a seat the body reads as upright with its
 * feet through the cushion. This draws over the clip while he sits: each
 * thigh is swung to point forward, level with the seat, and each shin to
 * hang down from the knee. Worked in the world, bone to bone, so it does not
 * care how a rig's bones are oriented, and blended by `weight` so it eases
 * in as he lowers and out as he gets up.
 */

import { Quaternion, Vector3, type Object3D } from 'three';

export interface Leg {
  readonly thigh: Object3D;
  readonly shin: Object3D;
  readonly foot: Object3D;
}

/** A Mixamo rig's two legs, or none if a bone is missing. */
export function findLegs(find: (name: string) => Object3D | undefined): Leg[] {
  const legs: Leg[] = [];
  for (const side of ['Left', 'Right']) {
    const thigh = find(`mixamorig:${side}UpLeg`);
    const shin = find(`mixamorig:${side}Leg`);
    const foot = find(`mixamorig:${side}Foot`);
    if (thigh && shin && foot) legs.push({ thigh, shin, foot });
  }
  return legs.length === 2 ? legs : [];
}

/** How far below level the thigh rests, in radians: a cushion gives a little. */
const THIGH_DROP = 0.12;

const from = new Vector3();
const to = new Vector3();
const a = new Vector3();
const b = new Vector3();
const want = new Vector3();
const DOWN = new Vector3(0, -1, 0);
const turn = new Quaternion();
const world = new Quaternion();
const parent = new Quaternion();

/** Turns `bone` so the line from it to `child` points along `target`. */
export function aim(bone: Object3D, child: Object3D, target: Vector3, weight: number): void {
  bone.getWorldPosition(a);
  child.getWorldPosition(b);
  from.subVectors(b, a);
  if (from.lengthSq() < 1e-8) return;
  from.normalize();
  to.copy(from).lerp(target, weight).normalize();
  turn.setFromUnitVectors(from, to);
  bone.getWorldQuaternion(world);
  world.premultiply(turn);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parent);
    world.premultiply(parent.invert());
  }
  bone.quaternion.copy(world);
  bone.updateMatrixWorld(true);
}

/**
 * Bends both legs into a seated pose. `forward` is the way he faces, level,
 * in the world; `weight` 0 leaves the clip alone and 1 is fully seated.
 */
export function bendLegs(legs: readonly Leg[], forward: Vector3, weight: number): void {
  if (weight <= 0.001) return;
  want.copy(forward).setY(0).normalize().multiplyScalar(Math.cos(THIGH_DROP));
  want.y = -Math.sin(THIGH_DROP);
  for (const leg of legs) {
    aim(leg.thigh, leg.shin, want, weight);
    aim(leg.shin, leg.foot, DOWN, weight);
  }
}
