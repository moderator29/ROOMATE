/**
 * Where a rider's hips, paws and feet go on a two-wheeler, in the world.
 *
 * Paws on the grips, feet on the board, the pegs or the pedals, and the left
 * foot down on the road at a stop with the machine tipped on to it. All of it
 * leans with the machine, about the line where the tyres touch, so he and it
 * are one thing in a corner and never a stiff raccoon over a tilted bike.
 *
 * Sizes: a raccoon stands 1.19 m, so his machine is drawn at `CYCLING.scale`
 * of the catalogue's, as every bicycle on the street already is. At full
 * size his feet hung 20 cm off the road.
 */

import { Vector3 } from 'three';
import {
  COLLECTION_DRAW,
  CYCLING,
  RIDE_POSE,
  RIDER,
  collectionModelForKind,
  type VehicleKindId,
} from '@roomate/content';
import type { RestFrame } from '@roomate/sim';

type P3 = readonly [x: number, y: number, z: number];

interface Mount {
  readonly hip: P3;
  /** The left grip; the right is its mirror. */
  readonly grip: P3;
  /** The left foot's ankle on its rest, or null where the pedals carry it. */
  readonly foot: P3 | null;
}

/** The bicycle's own frame starts under its saddle; this brings its middle to the pose. */
export const BICYCLE_BACK_M = -0.38 * RIDER.bicycleLegM;

function mountOf(kindId: VehicleKindId): Mount | null {
  if (kindId === 'bicycle') {
    const l = RIDER.bicycleLegM;
    const p = RIDE_POSE;
    const saddle = (p.crankDown + p.bbHeight) * l;
    return {
      hip: [0, saddle, BICYCLE_BACK_M],
      grip: [p.gripSide * l, saddle + p.gripUp * l, BICYCLE_BACK_M + p.gripForward * l],
      foot: null,
    };
  }
  const model = collectionModelForKind(kindId);
  if (model === undefined || model.form === 'car') return null;
  const s = CYCLING.scale;
  const { seatDriver: h, gripLeft: g, footLeft: f } = model.anchors;
  return {
    hip: [0, h.y * s, h.z * s],
    grip: [g.x * s, g.y * s, g.z * s],
    foot: [f.x * s, f.y * s + RIDER.ankleM, f.z * s],
  };
}

export interface RiderPose {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Radians, positive to the left, as the drive leans it. */
  readonly lean: number;
  /** The front wheel, radians, left positive. */
  readonly steer: number;
  /** The cranks, radians, 0 with the left pedal up. */
  readonly crank: number;
  /** 0 riding, 1 with the left foot on the road. */
  readonly footDown: number;
}

export interface RiderPoints {
  readonly grip: readonly [Vector3, Vector3];
  readonly feet: readonly [Vector3, Vector3];
}

export function riderPoints(): RiderPoints {
  return { grip: [new Vector3(), new Vector3()], feet: [new Vector3(), new Vector3()] };
}

function place(pose: RiderPose, x: number, y: number, z: number, out: Vector3): Vector3 {
  const across = x * Math.cos(pose.lean) + y * Math.sin(pose.lean);
  const up = y * Math.cos(pose.lean) - x * Math.sin(pose.lean);
  const sin = Math.sin(pose.facing);
  const cos = Math.cos(pose.facing);
  return out.set(pose.x + sin * z + cos * across, up, pose.z + cos * z - sin * across);
}

const hipAt = new Vector3();
const ground = new Vector3();
const FLAT = { lean: 0 } as const;

/** Is there a two-wheeler here to sit on at all? */
export function rides(kindId: VehicleKindId): boolean {
  return mountOf(kindId) !== null;
}

/** Writes his four points and returns the seat, or null for a kind with no mount. */
export function poseRider(
  kindId: VehicleKindId,
  pose: RiderPose,
  out: RiderPoints,
): RestFrame | null {
  const mount = mountOf(kindId);
  if (mount === null) return null;
  const [gx, gy, gz] = mount.grip;
  /* The grips go round with the bars, about the head just behind them. */
  const swing = Math.sin(pose.steer) * gx;
  place(pose, gx, gy, gz - swing, out.grip[0]);
  place(pose, -gx, gy, gz + swing, out.grip[1]);
  for (const side of [0, 1] as const) {
    const s = side === 0 ? 1 : -1;
    const foot = out.feet[side];
    if (mount.foot !== null) place(pose, mount.foot[0] * s, mount.foot[1], mount.foot[2], foot);
    else {
      const l = RIDER.bicycleLegM;
      const angle = pose.crank + (side === 0 ? 0 : Math.PI);
      const up = RIDE_POSE.bbHeight + Math.cos(angle) * RIDE_POSE.crankRadius;
      const along = RIDE_POSE.crankForward + Math.sin(angle) * RIDE_POSE.crankRadius;
      place(pose, 0.2 * l * s, up * l + RIDER.ankleM, BICYCLE_BACK_M + along * l, foot);
    }
  }
  if (pose.footDown > 0) {
    /* On the road itself: it does not lean with the machine. */
    place({ ...pose, ...FLAT }, RIDER.footOutM, RIDER.ankleM, mount.hip[2] + 0.1, ground);
    out.feet[0].lerp(ground, pose.footDown);
  }
  const [, hy, hz] = mount.hip;
  place(pose, 0, hy, hz, hipAt);
  return {
    origin: { x: hipAt.x, y: hipAt.y - COLLECTION_DRAW.rigUnderSeatM, z: hipAt.z },
    head: { x: hipAt.x, z: hipAt.z },
    facing: pose.facing,
    pose: 'sit',
  };
}
