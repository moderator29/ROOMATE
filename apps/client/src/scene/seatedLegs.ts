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

import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';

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

/** How far below level the thigh rests, in radians, feet down and feet off the floor. */
const THIGH_DROP = 0.05;
const THIGH_HANG = 0.2;

/** Legs too short for the floor: the shin hangs a little ahead of plumb, left and right. */
const SHIN_AHEAD = [0.1, 0.2] as const;

/**
 * And the foot hangs off the ankle, toes down, radians left and right. Held
 * level in the air it is a doll's foot; no two of anybody's hang the same.
 */
const TOES_DOWN = [0.62, 0.45] as const;

const from = new Vector3();
const to = new Vector3();
const a = new Vector3();
const b = new Vector3();
const want = new Vector3();
const ahead = new Vector3();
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

/** Metres of air under a hanging foot at which it hangs all the way. */
const HANG_FULL_M = 0.08;

/** How far the knees open to each side, as a share of the thigh. */
const KNEE_SPLAY = 0.2;

const side = new Vector3();
const knee = new Vector3();
const footWas = [new Quaternion(), new Quaternion()] as const;

/**
 * Bends both legs into a seated pose. `forward` is the way he faces, level,
 * in the world; `weight` 0 leaves the clip alone and 1 is fully seated.
 *
 * The thighs lie level along the seat and the shins hang from the knee. On a
 * low seat a hanging shin would go through the floor, so with `ankleY`, the
 * height his ankles are at when his soles are down, each shin swings out in
 * front just enough to stand its foot on the floor instead. A foot that
 * reaches the floor keeps the way the clip held it, so a flat sole stays
 * flat; one that does not hangs, toes down.
 */
export function bendLegs(
  legs: readonly Leg[],
  forward: Vector3,
  weight: number,
  ankleY = -Infinity,
): void {
  if (weight <= 0.001) return;
  ahead.copy(forward).setY(0).normalize();
  side.set(ahead.z, 0, -ahead.x);
  legs.forEach((leg, index) => {
    const which = index === 0 ? 0 : 1;
    const was = footWas[which];
    leg.foot.getWorldQuaternion(was);
    leg.thigh.getWorldPosition(a);
    leg.shin.getWorldPosition(knee);
    leg.foot.getWorldPosition(b);
    const shinLength = knee.distanceTo(b);
    /* 0 with a foot on the floor, 1 with the whole ankle's drop under it. */
    const air = MathUtils.clamp((a.y - shinLength - ankleY) / HANG_FULL_M, 0, 1);
    const thighDrop = MathUtils.lerp(THIGH_DROP, THIGH_HANG, air);
    want
      .copy(ahead)
      .multiplyScalar(Math.cos(thighDrop))
      .addScaledVector(side, index === 0 ? KNEE_SPLAY : -KNEE_SPLAY)
      .setY(-Math.sin(thighDrop))
      .normalize();
    aim(leg.thigh, leg.shin, want, weight);
    leg.shin.getWorldPosition(knee);
    const reach = MathUtils.clamp((knee.y - ankleY) / Math.max(1e-4, shinLength), 0, 1);
    const drop = Math.min(reach, Math.cos(SHIN_AHEAD[which] * air));
    want
      .copy(ahead)
      .multiplyScalar(Math.sqrt(1 - drop * drop))
      .setY(-drop);
    aim(leg.shin, leg.foot, want, weight);
    if (air > 0) was.premultiply(turn.setFromAxisAngle(side, TOES_DOWN[which] * air));
    turnTo(leg.foot, was, weight);
  });
}

/** Turns `bone` towards a turn in the world. */
function turnTo(bone: Object3D, target: Quaternion, weight: number): void {
  bone.getWorldQuaternion(world).slerp(target, weight);
  if (bone.parent) world.premultiply(bone.parent.getWorldQuaternion(parent).invert());
  bone.quaternion.copy(world);
  bone.updateMatrixWorld(true);
}
