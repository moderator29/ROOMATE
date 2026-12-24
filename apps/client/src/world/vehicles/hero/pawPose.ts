/**
 * Where his paws and forearms are for a wheel turned this far. The paws are
 * fixed to the rim at ten to two and go round with it; each forearm bends at
 * the wrist and points back to an elbow below the picture.
 */

import { Matrix4, Quaternion, Vector3 } from 'three';
import { DRIVER_PAWS, DRIVER_WHEEL, HERO_CAR, RIDER_SEAT } from '@roomate/content';
import { STEERING_MOUNT, STEERING_RIM_M } from './cabin.ts';
import type { PawMesh } from './pawMesh.ts';
import type { PlanarPose } from '../seat.ts';

const inward = new Vector3();
const forward = new Vector3();
const palm = new Vector3();
const fingers = new Vector3();
const thumb = new Vector3();
const spot = new Vector3();

/** How far round a paw is for the wheel at `angle`: with the rim at first, then letting it slide. */
export function pawTurn(
  side: 1 | -1,
  angle: number,
  { up, down }: { readonly up: number; readonly down: number } = DRIVER_WHEEL.slips,
): number {
  const most = angle * side > 0 ? up : down;
  return most * Math.tanh(angle / most);
}

/** One paw on the rim, in the wheel's own frame. `side` is 1 for the left paw, which is on +X. */
export function pawOnRim(side: 1 | -1, scale: number): Matrix4 {
  const { pawAt } = DRIVER_WHEEL;
  spot.set(side * Math.sin(pawAt), Math.cos(pawAt), 0).multiplyScalar(STEERING_RIM_M);
  return pawHolding(side, scale, pawAt, DRIVER_PAWS.roll, spot.clone());
}

/** One paw on a straight grip, in the bars' own frame: as at the very top of a rim, thumbs inward. */
export function pawOnBar(side: 1 | -1, scale: number): Matrix4 {
  return pawHolding(
    side,
    scale,
    0,
    RIDER_SEAT.roll,
    new Vector3(side * RIDER_SEAT.bars.pawM, 0, 0),
  );
}

/** A paw closed round a rim that runs as it does this far round a wheel, at `held`. */
function pawHolding(
  side: 1 | -1,
  scale: number,
  pawAt: number,
  roll: number,
  held: Vector3,
): Matrix4 {
  const into = new Matrix4();
  const { climb, offPalmM, alongShare, longM } = DRIVER_PAWS;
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
  held.addScaledVector(palm, -side * offPalmM).addScaledVector(fingers, -alongShare * longM);
  into.setPosition(held);
  return into.scale(palm.set(scale, scale, scale));
}

const wrist = new Vector3();
const elbowNow = new Vector3();
const elbowAt = new Vector3();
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
function foreFor(elbow: Vector3, paw: Matrix4, fore: Matrix4, into: Matrix4): Matrix4 {
  into.multiplyMatrices(paw, fore);
  wrist.setFromMatrixPosition(paw);
  elbowNow.setFromMatrixPosition(into).sub(wrist).normalize();
  elbowTo.copy(elbow).sub(wrist).normalize();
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
  const under = (1 - up) * DRIVER_PAWS.riseM;
  for (const s of [0, 1] as const) {
    const side = s === 0 ? 1 : -1;
    const paw = joints[s === 0 ? 0 : 2];
    turned.makeRotationZ(pawTurn(side, angle)).premultiply(column);
    paw.multiplyMatrices(turned, rest[s]);
    paw.elements[13] -= under;
    paw.elements[14] -= under * 0.6;
    const [out, high, ahead] = DRIVER_PAWS.elbow;
    elbowAt.set(HERO_CAR.seats.driver.x + side * out, high, ahead);
    foreFor(elbowAt, paw, paws.fore[s], joints[s === 0 ? 1 : 3]);
  }
}

/** The same for two paws on a two-wheeler's bars, in the bars' own frame: they turn with it. */
export function poseOnBars(
  paws: PawMesh,
  rest: readonly [Matrix4, Matrix4],
  up: number,
  { joints }: PawJoints,
): void {
  const [bx, by, bz] = RIDER_SEAT.bars.at;
  const [out, high, ahead] = RIDER_SEAT.elbow;
  for (const s of [0, 1] as const) {
    const side = s === 0 ? 1 : -1;
    const paw = joints[s === 0 ? 0 : 2].copy(rest[s]);
    paw.elements[13] -= (1 - up) * DRIVER_PAWS.riseM;
    elbowAt.set(side * out - bx, high - by, ahead - bz);
    foreFor(elbowAt, paw, paws.fore[s], joints[s === 0 ? 1 : 3]);
  }
}

/**
 * Where his two wrists go to hold the wheel, seen from outside, in the world:
 * the car at `pose`, the wheel at `angle` and this far back on its column.
 */
export function rimWrists(
  pose: PlanarPose,
  angle: number,
  backM: number,
  out: readonly [Vector3, Vector3],
): readonly [Vector3, Vector3] {
  const sin = Math.sin(pose.facing);
  const cos = Math.cos(pose.facing);
  const { pawAt, slips, wristM } = DRIVER_WHEEL.outside;
  out.forEach((at, i) => {
    const side = i === 0 ? 1 : -1;
    const round = side * pawAt - pawTurn(side, angle, slips);
    at.set(Math.sin(round), Math.cos(round), 0)
      .multiplyScalar(STEERING_RIM_M)
      .setZ(-backM - wristM)
      .applyMatrix4(column)
      .multiplyScalar(HERO_CAR.fit);
    const { x, z } = at;
    at.setX(pose.x + x * cos + z * sin).setZ(pose.z - x * sin + z * cos);
  });
  return out;
}
