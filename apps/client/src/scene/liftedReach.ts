/**
 * How a garment lies along the wearer: his skeleton, which joints are his
 * trunk and which his limbs, and how far along each bone the cloth runs.
 */

import type { Surface } from './clothGrid.ts';

/** The bone a joint's vertices lie along: the joint it points at. */
export const POINTS_AT: Readonly<Record<string, string>> = {
  Hips: 'Spine',
  Spine: 'Spine1',
  Spine1: 'Spine2',
  Spine2: 'Neck',
  Neck: 'Head',
  LeftShoulder: 'LeftArm',
  LeftArm: 'LeftForeArm',
  LeftForeArm: 'LeftHand',
  LeftHand: 'LeftHandMiddle4',
  RightShoulder: 'RightArm',
  RightArm: 'RightForeArm',
  RightForeArm: 'RightHand',
  RightHand: 'RightHandMiddle4',
  LeftUpLeg: 'LeftLeg',
  LeftLeg: 'LeftFoot',
  LeftFoot: 'LeftToeBase',
  LeftToeBase: 'LeftToe_End',
  RightUpLeg: 'RightLeg',
  RightLeg: 'RightFoot',
  RightFoot: 'RightToeBase',
  RightToeBase: 'RightToe_End',
};

export interface FitSkeleton {
  /** Joint names without any rig prefix. */
  readonly joints: readonly string[];
  /** Where each joint stands at bind, in the mesh's own space: three numbers a joint. */
  readonly jointPosition: ArrayLike<number>;
}

export function jointAt(skeleton: FitSkeleton, name: string): [number, number, number] | null {
  const joint = skeleton.joints.indexOf(name);
  if (joint < 0) return null;
  return [
    skeleton.jointPosition[joint * 3] ?? 0,
    skeleton.jointPosition[joint * 3 + 1] ?? 0,
    skeleton.jointPosition[joint * 3 + 2] ?? 0,
  ];
}

export interface SkinnedSurface extends Surface, FitSkeleton {
  readonly skinIndex: ArrayLike<number>;
  readonly skinWeight: ArrayLike<number>;
}

/** Fitted cloth: where it sits on the wearer, and which joints move it (by its own joint names). */
export interface ClothSurface extends Surface {
  readonly skinIndex: ArrayLike<number>;
  readonly skinWeight: ArrayLike<number>;
  readonly joints: readonly string[];
}

/** His own trunk and limbs: under a garment, what is on them is his own clothing. */
export const OWN = new Set([
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'LeftShoulder',
  'RightShoulder',
  'LeftArm',
  'LeftForeArm',
  'RightArm',
  'RightForeArm',
  'LeftUpLeg',
  'LeftLeg',
  'RightUpLeg',
  'RightLeg',
]);
export const LEG = /(UpLeg|Leg|Foot)$/;
/** A limb the cloth runs along for at least this share of its bone is in a sleeve or a trouser leg. */
const SLEEVE_SHARE = 0.6;
export const LIMBS = new Set([
  'LeftArm',
  'LeftForeArm',
  'RightArm',
  'RightForeArm',
  'LeftUpLeg',
  'LeftLeg',
  'RightUpLeg',
  'RightLeg',
]);

/** How far along each of the wearer's bones the cloth runs, and whether that sleeves the limb. */
export interface Reach {
  /** Two numbers a joint: where along the bone (0 at the joint, 1 at the next) the cloth starts and ends. */
  readonly span: Float32Array;
  /** By joint: a limb the cloth runs along most of, a sleeve or a trouser leg. */
  readonly sleeves: readonly boolean[];
  /** By joint: where the bone starts and the way it runs, over its length squared (seven numbers). */
  readonly bone: Float32Array;
}

/**
 * Where the cloth lies along the wearer's own bones. For each of his joints,
 * the cloth that the same joint moves is laid along the bone to the next
 * joint. A jacket's hem lies on the tops of the thighs and reaches no
 * further; a suit's trousers run the whole leg.
 */
export function reachOf(body: FitSkeleton, cloth: ClothSurface): Reach {
  const count = body.joints.length;
  const span = new Float32Array(count * 2);
  const bone = new Float32Array(count * 7);
  const sleeves = body.joints.map((name, joint) => {
    span[joint * 2] = Infinity;
    span[joint * 2 + 1] = -Infinity;
    const child = POINTS_AT[name];
    const clothJoint = cloth.joints.indexOf(name);
    const end = child === undefined ? null : jointAt(body, child);
    if (clothJoint < 0 || end === null) return false;
    const ax = body.jointPosition[joint * 3] ?? 0;
    const ay = body.jointPosition[joint * 3 + 1] ?? 0;
    const az = body.jointPosition[joint * 3 + 2] ?? 0;
    const bx = end[0] - ax;
    const by = end[1] - ay;
    const bz = end[2] - az;
    const length = bx * bx + by * by + bz * bz || 1;
    bone.set([ax, ay, az, bx, by, bz, length], joint * 7);
    let from = Infinity;
    let to = -Infinity;
    for (let v = 0; v < cloth.position.length / 3; v += 1) {
      let weight = 0;
      for (let k = 0; k < 4; k += 1)
        if (cloth.skinIndex[v * 4 + k] === clothJoint) weight += cloth.skinWeight[v * 4 + k] ?? 0;
      if (weight < 0.5) continue;
      const along =
        (((cloth.position[v * 3] ?? 0) - ax) * bx +
          ((cloth.position[v * 3 + 1] ?? 0) - ay) * by +
          ((cloth.position[v * 3 + 2] ?? 0) - az) * bz) /
        length;
      from = Math.min(from, along);
      to = Math.max(to, along);
    }
    span[joint * 2] = from;
    span[joint * 2 + 1] = to;
    return LIMBS.has(name) && Math.min(1, to) - Math.max(0, from) >= SLEEVE_SHARE;
  });
  return { span, sleeves, bone };
}

/** Past the end of the cloth along a bone by more than this share of the bone, a body is beyond it. */
export const BEYOND = 0.08;

/** Whether a point on a joint lies beyond where the cloth reaches along that joint's bone. */
export function beyond(reach: Reach, joint: number, x: number, y: number, z: number): boolean {
  const from = reach.span[joint * 2] ?? Infinity;
  const to = reach.span[joint * 2 + 1] ?? -Infinity;
  if (from > to) return true;
  const o = joint * 7;
  const along =
    ((x - (reach.bone[o] ?? 0)) * (reach.bone[o + 3] ?? 0) +
      (y - (reach.bone[o + 1] ?? 0)) * (reach.bone[o + 4] ?? 0) +
      (z - (reach.bone[o + 2] ?? 0)) * (reach.bone[o + 5] ?? 0)) /
    (reach.bone[o + 6] ?? 1);
  return along < from - BEYOND || along > to + BEYOND;
}
