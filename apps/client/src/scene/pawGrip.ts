/**
 * Paws closed on a point each: a steering wheel's rim at ten to two.
 *
 * The founder, 16 December: the driver's paws hung in the air in front of
 * the wheel, still, while the car drove. A clip cannot know where a given
 * car's wheel is, so this draws over it: each arm is a two-bone chain, the
 * shoulder fixed, the paw put on its target, and the elbow kept bending the
 * way the clip bent it. Worked in the world, bone to bone (as `seatedLegs`
 * is), so it does not care how a rig's bones are oriented.
 */

import { Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import type { Leg } from './seatedLegs.ts';

/**
 * How far down the thigh each resting wrist lies, left then right: the paw
 * reaches on over the knee. Not the same, for nobody sits like a statue.
 */
const PAW_ALONG_THIGH = [0.34, 0.5] as const;
/** How far a resting paw is turned down from the thigh, so it hangs over the knee, as a slope. */
const PAW_DROOP = 0.45;

export interface Arm {
  readonly upper: Object3D;
  readonly fore: Object3D;
  readonly hand: Object3D;
}

/** A Mixamo rig's two arms, left then right, or none if a bone is missing. */
export function findArms(find: (name: string) => Object3D | undefined): Arm[] {
  const arms: Arm[] = [];
  for (const side of ['Left', 'Right']) {
    const upper = find(`mixamorig:${side}Arm`);
    const fore = find(`mixamorig:${side}ForeArm`);
    const hand = find(`mixamorig:${side}Hand`);
    if (upper && fore && hand) arms.push({ upper, fore, hand });
  }
  return arms.length === 2 ? arms : [];
}

const shoulder = new Vector3();
const elbow = new Vector3();
const wrist = new Vector3();
const toTarget = new Vector3();
const pole = new Vector3();
const bend = new Vector3();
const aimAt = new Vector3();
const was = new Vector3();
const place = new Vector3();
const size = new Vector3();

/**
 * Where the elbow goes so a chain of `upper` then `fore` metres reaches from
 * `from` to `to`, bending towards `towards` (a point the elbow leans to).
 * Written into `out`. A target out of reach is met at full stretch.
 */
export function elbowFor(
  from: Vector3,
  to: Vector3,
  towards: Vector3,
  upper: number,
  fore: number,
  out: Vector3,
): Vector3 {
  toTarget.subVectors(to, from);
  const reach = Math.min(Math.max(toTarget.length(), 1e-4), (upper + fore) * 0.999);
  toTarget.normalize();
  const along = (upper * upper - fore * fore + reach * reach) / (2 * reach);
  const off = Math.sqrt(Math.max(upper * upper - along * along, 0));
  pole.subVectors(towards, from);
  pole.addScaledVector(toTarget, -pole.dot(toTarget));
  if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0).addScaledVector(toTarget, -toTarget.y);
  pole.normalize();
  return out.copy(from).addScaledVector(toTarget, along).addScaledVector(pole, off);
}

const turn = new Quaternion();
const held = new Quaternion();
const undo = new Quaternion();

/** The turn that takes the way from `at` to `end` round to `to`, by `weight`. */
function turnTowards(at: Vector3, end: Vector3, to: Vector3, weight: number): Quaternion {
  was.subVectors(end, at).normalize();
  aimAt.subVectors(to, at).normalize();
  return turn.setFromUnitVectors(was, aimAt.lerpVectors(was, aimAt, weight).normalize());
}

/**
 * Puts a turn in the world on a bone whose parent is held `parent` in the world.
 * Made one long again each time: a clip that holds still never rewrites the
 * bone, so the rounding of every frame would build up until the arm flew off.
 */
function turnBone(bone: Object3D, parent: Quaternion, by: Quaternion): void {
  bone.quaternion
    .premultiply(parent)
    .premultiply(by)
    .premultiply(undo.copy(parent).invert())
    .normalize();
}

/**
 * Puts each paw on its target, `weight` 0 the clip alone and 1 fully on.
 * Every sitter pays for this every frame, so the skeleton is read once, both
 * turns are worked out from that, and the arm's matrices are made once.
 */
export function gripPaws(arms: readonly Arm[], targets: readonly Vector3[], weight: number): void {
  if (weight <= 0.001) return;
  arms.forEach((arm, i) => {
    const target = targets[i];
    if (target === undefined) return;
    arm.upper.updateWorldMatrix(true, false);
    arm.fore.updateWorldMatrix(false, false);
    arm.hand.updateWorldMatrix(false, false);
    shoulder.setFromMatrixPosition(arm.upper.matrixWorld);
    elbow.setFromMatrixPosition(arm.fore.matrixWorld);
    wrist.setFromMatrixPosition(arm.hand.matrixWorld);
    const upper = shoulder.distanceTo(elbow);
    const fore = elbow.distanceTo(wrist);
    if (upper < 1e-4 || fore < 1e-4) return;
    elbowFor(shoulder, target, elbow, upper, fore, bend);
    if (arm.upper.parent === null) held.identity();
    else arm.upper.parent.matrixWorld.decompose(place, held, size);
    turnTowards(shoulder, elbow, bend, weight);
    turnBone(arm.upper, held, turn);
    /* What hangs off the upper arm has gone round with it. */
    held.multiply(arm.upper.quaternion);
    elbow.sub(shoulder).applyQuaternion(turn).add(shoulder);
    wrist.sub(shoulder).applyQuaternion(turn).add(shoulder);
    turnTowards(elbow, wrist, target, weight);
    turnBone(arm.fore, held, turn);
    arm.upper.updateMatrixWorld(true);
  });
}

/** Each forearm and paw as his model has it, from the bone before. */
const own = new WeakMap<Object3D, Vector3>();

function lengthen(bone: Object3D, by: number): void {
  let was = own.get(bone);
  if (was === undefined) {
    was = bone.position.clone();
    own.set(bone, was);
  }
  bone.position.copy(was).multiplyScalar(by);
}

/** His arms as long as his model has them. */
export function ownArms(arms: readonly Arm[]): void {
  for (const { fore, hand } of arms) {
    lengthen(fore, 1);
    lengthen(hand, 1);
  }
}

/** `gripPaws`, with arms that give up to `most` times their length to get there. */
export function reachPaws(
  arms: readonly Arm[],
  targets: readonly Vector3[],
  weight: number,
  most: number,
): void {
  ownArms(arms);
  arms.forEach((arm, i) => {
    const target = targets[i];
    if (target === undefined) return;
    arm.upper.updateWorldMatrix(true, true);
    shoulder.setFromMatrixPosition(arm.upper.matrixWorld);
    elbow.setFromMatrixPosition(arm.fore.matrixWorld);
    wrist.setFromMatrixPosition(arm.hand.matrixWorld);
    const long = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
    const by = Math.min(most, Math.max(1, (shoulder.distanceTo(target) * 1.02) / long));
    lengthen(arm.fore, 1 + (by - 1) * weight);
    lengthen(arm.hand, 1 + (by - 1) * weight);
  });
  gripPaws(arms, targets, weight);
}

const lap = [new Vector3(), new Vector3()] as const;
const kneeAt = new Vector3();

/**
 * Lays each paw on its own thigh, for a sitter with nothing in them. The
 * clip's arms are one length and the cast's are twenty, so on most of them
 * "paws on the knees" was paws held out over nothing. `liftM` is how far
 * his wrist rides over the thigh bone: the thigh's own thickness.
 */
export function restPaws(
  arms: readonly Arm[],
  legs: readonly Leg[],
  liftM: number,
  weight: number,
): void {
  legs.forEach((leg, i) => {
    const at = lap[i === 0 ? 0 : 1];
    leg.thigh.getWorldPosition(at);
    leg.shin.getWorldPosition(kneeAt);
    along[i === 0 ? 0 : 1].subVectors(kneeAt, at).normalize();
    at.lerp(kneeAt, PAW_ALONG_THIGH[i === 0 ? 0 : 1]);
    at.y += liftM;
  });
  gripPaws(arms, lap, weight);
  arms.forEach((arm, i) => {
    layPalm(arm.hand, along[i === 0 ? 0 : 1], i === 0 ? 1 : -1, weight);
  });
}

const along = [new Vector3(), new Vector3()] as const;
const fingers = new Vector3();
const palm = new Vector3();
const thumb = new Vector3();
const basis = new Matrix4();
const laid = new Quaternion();

/**
 * Turns a paw palm down with its fingers along the thigh. Left as the clip
 * had them, they pointed at the floor and in at each other, and a sitter
 * held both paws in a clump over his lap. The rigs are all one family: a
 * hand's own y runs to the fingers and its x out of the palm, mirrored on
 * the right (`side` -1).
 */
function layPalm(hand: Object3D, thigh: Vector3, side: 1 | -1, weight: number): void {
  if (weight <= 0.001 || hand.parent === null) return;
  fingers.copy(thigh);
  fingers.y -= PAW_DROOP;
  fingers.normalize();
  palm
    .set(0, -side, 0)
    .addScaledVector(fingers, side * fingers.y)
    .normalize();
  thumb.crossVectors(palm, fingers);
  laid.setFromRotationMatrix(basis.makeBasis(palm, fingers, thumb));
  hand.parent.matrixWorld.decompose(place, held, size);
  hand.quaternion.slerp(held.invert().multiply(laid), weight);
  hand.updateMatrixWorld(true);
}
