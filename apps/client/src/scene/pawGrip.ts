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

import { Vector3, type Object3D } from 'three';
import { aim, type Leg } from './seatedLegs.ts';

/** How far down the thigh a resting wrist lies: the paw reaches on to the knee. */
const PAW_ALONG_THIGH = 0.6;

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

/** Puts each paw on its target, `weight` 0 the clip alone and 1 fully on. */
export function gripPaws(arms: readonly Arm[], targets: readonly Vector3[], weight: number): void {
  if (weight <= 0.001) return;
  arms.forEach((arm, i) => {
    const target = targets[i];
    if (target === undefined) return;
    arm.upper.getWorldPosition(shoulder);
    arm.fore.getWorldPosition(elbow);
    arm.hand.getWorldPosition(wrist);
    const upper = shoulder.distanceTo(elbow);
    const fore = elbow.distanceTo(wrist);
    elbowFor(shoulder, target, elbow, upper, fore, bend);
    aim(arm.upper, arm.fore, aimAt.subVectors(bend, shoulder).normalize(), weight);
    arm.fore.getWorldPosition(elbow);
    aim(arm.fore, arm.hand, aimAt.subVectors(target, elbow).normalize(), weight);
  });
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
    at.lerp(leg.shin.getWorldPosition(kneeAt), PAW_ALONG_THIGH);
    at.y += liftM;
  });
  gripPaws(arms, lap, weight);
}
