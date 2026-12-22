/**
 * A raccoon on a bike: hips on the saddle, feet on the pedals, hands on
 * the grips.
 *
 * Two-bone reaches on the model's own skeleton: the knee or elbow is bent
 * until hip-to-ankle (shoulder-to-wrist) is the right length, then the
 * upper bone is swung so the end lands on the target. Every target is a
 * share of the rider's own leg length (`RIDE_POSE`), and the bike is built
 * in the same units (`world/transit/bicycles.ts`), so a long-legged raccoon
 * rides a bigger bike and the feet meet the pedals on every model.
 */

import { Quaternion, Vector3, type Object3D } from 'three';
import { RIDE_POSE } from '@roomate/content';
import type { LifeRig } from './motionLife.ts';

const UP = new Vector3(0, 1, 0);
const root = new Vector3();
const mid = new Vector3();
const end = new Vector3();
const toEnd = new Vector3();
const toTarget = new Vector3();
const a = new Vector3();
const b = new Vector3();
const axis = new Vector3();
const hinge = new Vector3();
const swing = new Quaternion();
const parentTurn = new Quaternion();
const worldTurn = new Quaternion();

/** Turns a bone by a rotation given in the world, whatever its parents are doing. */
function turnInWorld(bone: Object3D, turn: Quaternion): void {
  if (bone.parent === null) parentTurn.identity();
  else bone.parent.getWorldQuaternion(parentTurn);
  bone.getWorldQuaternion(worldTurn);
  worldTurn.premultiply(turn);
  bone.quaternion.copy(parentTurn.invert().multiply(worldTurn));
  bone.updateMatrixWorld(true);
}

/**
 * Puts `tip` (the end of `lower`) on `target`, bending at `lower` about
 * `bend` (a world axis), as far as the two bones reach. Exported for the
 * test, which builds a plain chain to check the arithmetic.
 */
export function reachWith(
  upper: Object3D,
  lower: Object3D,
  tip: Object3D,
  target: Vector3,
  bend: Vector3,
): void {
  upper.getWorldPosition(root);
  lower.getWorldPosition(mid);
  tip.getWorldPosition(end);
  const l1 = root.distanceTo(mid);
  const l2 = mid.distanceTo(end);
  if (l1 < 1e-6 || l2 < 1e-6) return;
  const want = Math.min(
    l1 + l2 - 1e-4,
    Math.max(Math.abs(l1 - l2) + 1e-4, root.distanceTo(target)),
  );
  /*
   * The joint's inside angle now, and the one that makes the reach `want`.
   * It turns in the plane the two bones lie in: a leg stands a little out to
   * the side, and turned about the body's own side axis its foot came down
   * half a paw short of the pedal.
   */
  a.subVectors(root, mid).normalize();
  b.subVectors(end, mid).normalize();
  hinge.crossVectors(b, a);
  /* Straight enough to have no plane of its own: bend the way asked. */
  if (hinge.lengthSq() < 1e-4) hinge.copy(bend).addScaledVector(a, -bend.dot(a));
  hinge.normalize();
  /* A joint folded the wrong way is counted back through straight. */
  const folded = hinge.dot(bend) < 0 ? -1 : 1;
  hinge.multiplyScalar(folded);
  const now = folded * Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
  const wanted = Math.acos(
    Math.min(1, Math.max(-1, (l1 * l1 + l2 * l2 - want * want) / (2 * l1 * l2))),
  );
  turnInWorld(lower, swing.setFromAxisAngle(hinge, now - wanted));
  /* Then the whole limb swung from its root so the tip lands on the target. */
  tip.getWorldPosition(end);
  toEnd.subVectors(end, root).normalize();
  toTarget.subVectors(target, root).normalize();
  turnInWorld(upper, swing.setFromUnitVectors(toEnd, toTarget));
}

/** The rider's leg length, hip to ankle, in the skeleton's world units. */
export function legLengthOf(rig: LifeRig): number {
  const [thigh, shin, foot] = [rig.thigh[0], rig.shin[0], rig.foot[0]];
  if (thigh === undefined || shin === undefined || foot === undefined) return 0;
  thigh.getWorldPosition(root);
  shin.getWorldPosition(mid);
  foot.getWorldPosition(end);
  return root.distanceTo(mid) + mid.distanceTo(end);
}

/** How high his ankles are over the ground he stands on, in the skeleton's world units. */
function ankleOver(rig: LifeRig): number {
  const [left, right] = rig.foot;
  if (left === undefined || right === undefined) return 0;
  const ground = rig.root.getWorldPosition(a).y;
  return Math.min(left.getWorldPosition(b).y, right.getWorldPosition(b).y) - ground;
}

/** Where the hips are, between the two thighs, in the world. */
export function hipOf(rig: LifeRig, out: Vector3): Vector3 {
  const [left, right] = rig.thigh;
  if (left === undefined || right === undefined) return rig.root.getWorldPosition(out);
  left.getWorldPosition(a);
  right.getWorldPosition(b);
  return out.addVectors(a, b).multiplyScalar(0.5);
}

const forward = new Vector3();
const side = new Vector3();
const hip = new Vector3();
const target = new Vector3();
const own = new Vector3();
const level = new Quaternion();

/**
 * Seats the rig on a bike with the left pedal at `crank` radians (0 is the
 * top of the stroke, turning forward), the right opposite. With `footDown`
 * the left foot is on the road instead, out to the side, and the whole
 * rider has to come `drop` (leg lengths) lower for it to reach: returned,
 * so the caller can lower the body by it.
 */
export function applyRide(rig: LifeRig, crank: number, footDown = false): number {
  const leg = legLengthOf(rig);
  if (leg <= 0) return 0;
  rig.root.updateMatrixWorld(true);
  const turn = rig.root.getWorldQuaternion(new Quaternion());
  forward.set(0, 0, 1).applyQuaternion(turn).setY(0).normalize();
  side.crossVectors(UP, forward).normalize();

  /* Lean into the bars, and lift the head back up to look down the road. */
  if (rig.spine !== undefined)
    turnInWorld(rig.spine, swing.setFromAxisAngle(side, RIDE_POSE.spine));
  if (rig.neck !== undefined) {
    turnInWorld(rig.neck, swing.setFromAxisAngle(side, -RIDE_POSE.spine * 0.8));
  }

  hipOf(rig, hip);
  const p = RIDE_POSE;
  /* Stopped, the bike's points all sit `drop` higher on the rider. */
  const reachDown = 0.97;
  const over = ankleOver(rig) / leg;
  const outward = p.footDownSide;
  const standing = Math.sqrt(Math.max(0, reachDown * reachDown - outward * outward));
  const groundBelow = p.crankDown + p.bbHeight - over;
  const drop = footDown ? Math.max(0, groundBelow - standing) : 0;

  for (const index of [0, 1] as const) {
    const thigh = rig.thigh[index];
    const shin = rig.shin[index];
    const foot = rig.foot[index];
    if (thigh === undefined || shin === undefined || foot === undefined) continue;
    thigh.getWorldPosition(own);
    foot.getWorldQuaternion(level);
    const across = (own.x - hip.x) * side.x + (own.z - hip.z) * side.z;
    /* The pedals are the bike's, square under his middle: he may stand with one hip ahead. */
    own.copy(hip).addScaledVector(side, across);
    if (footDown && index === 0) {
      target
        .copy(own)
        .addScaledVector(side, Math.sign(across || 1) * outward * leg)
        .addScaledVector(UP, (drop - groundBelow) * leg);
    } else {
      const angle = crank + (index === 0 ? 0 : Math.PI);
      target
        .copy(own)
        .addScaledVector(forward, (p.crankForward + Math.sin(angle) * p.crankRadius) * leg)
        .addScaledVector(UP, (-p.crankDown + over + Math.cos(angle) * p.crankRadius + drop) * leg);
    }
    reachWith(thigh, shin, foot, target, side);
    /* The sole stays as level as he stood: it is the sole that is on the pedal, not his ankle. */
    if (foot.parent !== null) {
      foot.quaternion.copy(foot.parent.getWorldQuaternion(parentTurn).invert()).multiply(level);
      foot.updateMatrixWorld(true);
    }
  }

  for (const index of [0, 1] as const) {
    const arm = rig.arm[index];
    const fore = rig.fore[index];
    const hand = fore?.children.find((child) => child.name.includes('Hand'));
    if (arm === undefined || fore === undefined || hand === undefined) continue;
    arm.getWorldPosition(own);
    const across = (own.x - hip.x) * side.x + (own.z - hip.z) * side.z;
    target
      .copy(hip)
      .addScaledVector(forward, p.gripForward * leg)
      .addScaledVector(UP, (p.gripUp + drop) * leg)
      .addScaledVector(side, Math.sign(across || 1) * p.gripSide * leg);
    /* Elbows bend down and out, not up: about the axis across the arm. */
    axis.copy(side).multiplyScalar(-1);
    reachWith(arm, fore, hand, target, axis);
  }
  return drop;
}
