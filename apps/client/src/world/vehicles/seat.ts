/**
 * Where a raccoon sits on a model, in the world.
 *
 * `docs/design/VEHICLE-CONTRACT-LANE30.md` §4: the seat is the model's own
 * anchor, not a fraction of the kind's box. The sim's `seatSpot` puts a
 * superbike's rider a third of a metre off the road, because a box has no
 * saddle; this reads the saddle that is drawn.
 */

import { COLLECTION_DRAW, type CollectionModel, type ModelPoint } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';

export interface PlanarPose {
  readonly x: number;
  readonly z: number;
  /** Radians about Y. 0 points along +Z. */
  readonly facing: number;
}

/** A point in model space, in the world, for a vehicle standing at `pose`. */
export function worldOf(point: ModelPoint, pose: PlanarPose): ModelPoint {
  const sin = Math.sin(pose.facing);
  const cos = Math.cos(pose.facing);
  return {
    x: pose.x + sin * point.z + cos * point.x,
    y: point.y,
    z: pose.z + cos * point.z - sin * point.x,
  };
}

/** The rest frame the rig takes to sit in the driver's seat. */
export function seatFrameOf(model: CollectionModel, pose: PlanarPose): RestFrame {
  const hip = worldOf(model.anchors.seatDriver, pose);
  const under =
    model.form === 'car' ? COLLECTION_DRAW.rigUnderSeatCarM : COLLECTION_DRAW.rigUnderSeatM;
  return {
    origin: { x: hip.x, y: hip.y - under, z: hip.z },
    head: { x: hip.x, z: hip.z },
    facing: pose.facing,
    pose: 'sit',
  };
}
