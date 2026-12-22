/**
 * Where a driver's paws hold the hero car's steering wheel, in the world.
 *
 * Ten to two on the rim, and round with it: the points are on the wheel, so
 * when it turns they turn, and the arms follow (`scene/pawGrip.ts`). Worked
 * out from the numbers the wheel is built from (`STEERING_MOUNT`,
 * `poseHeroCar`) and not read off the mesh, because the rig that draws the
 * raccoon runs before the car is posed: read off the mesh, a paw at thirty
 * miles an hour trailed the wheel by a frame, a hand's width behind it.
 */

import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { HERO_CAR } from '@roomate/content';
import { STEERING_MOUNT, STEERING_RIM_M } from './cabin.ts';

/** How far round from level each paw holds, radians: ten to two. */
const TEN_TO_TWO = 0.45;
/** The wheel's own turn for a road wheel's angle (`poseHeroCar`). */
export const WHEEL_TURN_PER_STEER = HERO_CAR.steeringRatio * 0.12;

const car = new Matrix4();
const sprung = new Matrix4();
const column = new Matrix4();
const at = new Vector3();
const turn = new Quaternion();
const euler = new Euler();
const size = new Vector3();

export interface DrivenPose {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** The front wheels' angle, radians. */
  readonly steer: number;
  /** The body on its springs, in the drive's own signs (`DrawnVehicle`). */
  readonly roll: number;
  readonly pitch: number;
  readonly bounce: number;
}

export function wheelGrip(pose: DrivenPose, out: readonly [Vector3, Vector3]): void {
  const f = HERO_CAR.fit;
  car.compose(
    at.set(pose.x, 0, pose.z),
    turn.setFromEuler(euler.set(0, pose.facing, 0)),
    size.setScalar(f),
  );
  sprung.compose(
    at.set(0, pose.bounce, 0),
    turn.setFromEuler(euler.set(pose.pitch, 0, -pose.roll)),
    size.setScalar(1),
  );
  const [x, y, z] = STEERING_MOUNT.at;
  column.compose(
    at.set(x, y, z),
    turn.setFromEuler(euler.set(STEERING_MOUNT.tilt, 0, 0)),
    size.setScalar(1),
  );
  car.multiply(sprung).multiply(column);
  const round = -pose.steer * WHEEL_TURN_PER_STEER;
  const [left, right] = out;
  const l = TEN_TO_TWO + round;
  const r = Math.PI - TEN_TO_TWO + round;
  left.set(Math.cos(l) * STEERING_RIM_M, Math.sin(l) * STEERING_RIM_M, -0.02).applyMatrix4(car);
  right.set(Math.cos(r) * STEERING_RIM_M, Math.sin(r) * STEERING_RIM_M, -0.02).applyMatrix4(car);
}
