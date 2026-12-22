/**
 * Puts one paw on a place and a turn in the world, `weight` of the way from
 * where he is posed, by an arm with its elbow out to his side and the turn
 * shared down it (`armReach.ts`).
 */

import { Quaternion, Vector3, type Object3D } from 'three';
import type { Arm } from '../pawGrip.ts';
import { reachTo, type ArmPose, type ArmRest } from './armReach.ts';

const from = new Vector3();
const elbowAt = new Vector3();
const wristAt = new Vector3();
const world = new Quaternion();
const parentWorld = new Quaternion();
const back = new Quaternion();

/** Sets a bone's turn in the world. */
export function setWorldTurn(bone: Object3D, turn: Quaternion): void {
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parentWorld);
    bone.quaternion.copy(parentWorld.invert().multiply(turn));
  } else bone.quaternion.copy(turn);
  bone.updateMatrixWorld(true);
}

/** `body` is which way he faces, in the world. Returns the arm it took. */
export function reachIn(
  { upper, fore, hand }: Arm,
  rest: ArmRest,
  body: Quaternion,
  place: Vector3,
  turn: Quaternion,
  weight: number,
): ArmPose {
  upper.getWorldPosition(from);
  fore.getWorldPosition(elbowAt);
  hand.getWorldPosition(wristAt);
  back.copy(body).invert();
  const pose = reachTo(
    rest,
    new Vector3(),
    place.clone().sub(from).applyQuaternion(back),
    turn.clone().premultiply(back),
    [from.distanceTo(elbowAt), elbowAt.distanceTo(wristAt)],
  );
  for (const [bone, to] of [
    [upper, pose.upper],
    [fore, pose.fore],
  ] as const) {
    bone.getWorldQuaternion(world);
    setWorldTurn(bone, world.slerp(to.premultiply(body), weight));
  }
  hand.getWorldQuaternion(world);
  setWorldTurn(hand, world.slerp(turn, weight));
  return pose;
}
