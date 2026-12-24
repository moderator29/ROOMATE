/**
 * Where his paws and forearms are for a wheel turned this far. The paws are
 * fixed to the rim at ten to two and go round with it; each forearm bends at
 * the wrist and points back to an elbow below the picture.
 */

import { Matrix4, Quaternion, Vector3 } from 'three';
import { DRIVER_PAWS, DRIVER_WHEEL, HERO_CAR } from '@roomate/content';
import { STEERING_MOUNT, STEERING_RIM_M } from './cabin.ts';
import type { PawMesh } from './pawMesh.ts';

const inward = new Vector3();
const forward = new Vector3();
const palm = new Vector3();
const fingers = new Vector3();
const thumb = new Vector3();
const spot = new Vector3();

/** One paw on the rim, in the wheel's own frame. `side` is 1 for the left paw, which is on +X. */
export function pawOnRim(side: 1 | -1, scale: number, into: Matrix4): Matrix4 {
  const { pawAt } = DRIVER_WHEEL;
  const { roll, climb, offPalmM, alongShare, longM } = DRIVER_PAWS;
  inward.set(-side * Math.sin(pawAt), -Math.cos(pawAt), 0);
  forward.set(0, 0, 1);
  /* Up the rim, whichever side: the thumb lies along it. */
  thumb.crossVectors(inward, forward).multiplyScalar(side);
  fingers.copy(forward).multiplyScalar(Math.cos(roll)).addScaledVector(inward, Math.sin(roll));
  /* Turned in the plane of the palm: the fingers up, the thumb back by as much. */
  spot.copy(fingers);
  fingers.multiplyScalar(Math.cos(climb)).addScaledVector(thumb, Math.sin(climb));
  thumb.multiplyScalar(Math.cos(climb)).addScaledVector(spot, -Math.sin(climb));
  /* The left palm looks along its own +x, the right along its -x: +x is one direction either way. */
  palm.crossVectors(fingers, thumb);
  into.makeBasis(palm, fingers, thumb);
  spot
    .set(side * Math.sin(pawAt), Math.cos(pawAt), 0)
    .multiplyScalar(STEERING_RIM_M)
    .addScaledVector(palm, -side * offPalmM)
    .addScaledVector(fingers, -alongShare * longM);
  into.setPosition(spot);
  return into.scale(palm.set(scale, scale, scale));
}

const wrist = new Vector3();
const elbowNow = new Vector3();
const elbowTo = new Vector3();
const turn = new Quaternion();
const about = new Matrix4();
const back = new Matrix4();

/** Drawn out along the way back to the elbow, from the wrist on. */
function lengthen(into: Matrix4, from: Vector3, along: Vector3): Matrix4 {
  const more = DRIVER_PAWS.sleeve - 1;
  const { x, y, z } = along;
  about.set(
    ...[1 + more * x * x, more * x * y, more * x * z, 0],
    ...[more * x * y, 1 + more * y * y, more * y * z, 0],
    ...[more * x * z, more * y * z, 1 + more * z * z, 0],
    ...[0, 0, 0, 1],
  );
  about.setPosition(from);
  back.makeTranslation(-from.x, -from.y, -from.z);
  return into.premultiply(back).premultiply(about);
}

/** The forearm that carries this paw, both in the cabin frame. */
export function foreFor(side: 1 | -1, paw: Matrix4, fore: Matrix4, into: Matrix4): Matrix4 {
  const [out, up, ahead] = DRIVER_PAWS.elbow;
  into.multiplyMatrices(paw, fore);
  wrist.setFromMatrixPosition(paw);
  elbowNow.setFromMatrixPosition(into).sub(wrist).normalize();
  elbowTo
    .set(HERO_CAR.seats.driver.x + side * out, up, ahead)
    .sub(wrist)
    .normalize();
  turn.setFromUnitVectors(elbowNow, elbowTo);
  about.makeRotationFromQuaternion(turn).setPosition(wrist);
  back.makeTranslation(-wrist.x, -wrist.y, -wrist.z);
  into.premultiply(back).premultiply(about);
  return lengthen(into, wrist, elbowTo);
}

const column = new Matrix4()
  .makeRotationX(STEERING_MOUNT.tilt)
  .setPosition(new Vector3(...STEERING_MOUNT.at));
const turned = new Matrix4();

export interface PawJoints {
  /** Paw then forearm, left then right, in the cabin frame. */
  readonly joints: readonly [Matrix4, Matrix4, Matrix4, Matrix4];
}

/** Every joint for the wheel at `angle` (its own rotation about Z) and paws this far up onto it, 0 to 1. */
export function posePaws(
  paws: PawMesh,
  rest: readonly [Matrix4, Matrix4],
  angle: number,
  up: number,
  { joints }: PawJoints,
): void {
  turned.makeRotationZ(angle).premultiply(column);
  const under = (1 - up) * DRIVER_PAWS.riseM;
  for (const s of [0, 1] as const) {
    const side = s === 0 ? 1 : -1;
    const paw = joints[s === 0 ? 0 : 2];
    paw.multiplyMatrices(turned, rest[s]);
    paw.elements[13] -= under;
    paw.elements[14] -= under * 0.6;
    foreFor(side, paw, paws.fore[s], joints[s === 0 ? 1 : 3]);
  }
}
