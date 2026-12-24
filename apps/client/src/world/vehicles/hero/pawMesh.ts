/**
 * His own paws and sleeves, cut from his own body, for the lens in the
 * driver's seat.
 *
 * A raccoon's arms are far too short to reach a wheel from where a lens has
 * to stand to see the road, so the body in the seat is not what the seat
 * shows. This takes the skin of his two arms, closes the fingers for good,
 * and leaves two joints a side, the paw and the forearm: one small mesh
 * that the wheel can turn (`DriverPaws.tsx`).
 */

import {
  BufferAttribute,
  BufferGeometry,
  type Matrix4,
  SkinnedMesh,
  Vector3,
  type Bone,
  type Object3D,
} from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { DRIVER_PAWS } from '@roomate/content';
import { COVER, fingersRound } from './pawFingers.ts';
import { layFur } from './pawFur.ts';
import { closePaw, pawBones } from '../../../scene/handheld/pawFit.ts';
import { jointPaws } from '../../../scene/handheld/pawJoints.ts';

export interface PawMesh {
  /** In each paw's own frame at rest, skinned to paw then forearm, left then right (joints 0 to 3). */
  readonly geometry: BufferGeometry;
  /** Each forearm joint in its paw's frame, left then right. */
  readonly fore: readonly [Matrix4, Matrix4];
  /** What turns the model's own units into the cabin's metres, so every paw is one size. */
  readonly scale: number;
}

const SIDES = ['Left', 'Right'] as const;
const plain = (name: string): string => name.replace(':', '');

interface Side {
  readonly toHand: Matrix4;
  readonly fore: Matrix4;
  /** For each joint of the skeleton: how it carries a point at rest into the paw's frame, if it is this paw's. */
  readonly paw: ReadonlyMap<number, Matrix4>;
  readonly arm: ReadonlySet<number>;
}

function sideOf(root: Object3D, mesh: SkinnedMesh, side: (typeof SIDES)[number]): Side | null {
  const { bones, boneInverses } = mesh.skeleton;
  const find = (name: string): number =>
    bones.findIndex((bone) => plain(bone.name) === `mixamorig${side}${name}`);
  const [hand, fore, upper] = [find('Hand'), find('ForeArm'), find('Arm')];
  const handBone = bones[hand];
  const toHand = boneInverses[hand];
  const foreInverse = boneInverses[fore];
  if (handBone === undefined || toHand === undefined || foreInverse === undefined) return null;
  const fingers = pawBones(handBone, side === 'Right' ? 1 : -1);
  if (fingers !== null) {
    const { close, tucked } = DRIVER_PAWS;
    closePaw(fingers, close, close, 1);
    /* His own fingers are one piece: drawn in to make the knuckles the made ones come out of. */
    fingers.thumb.scale.setScalar(tucked.thumb);
    fingers.finger.scale.setScalar(tucked.finger);
  }
  root.updateMatrixWorld(true);
  const world = handBone.matrixWorld.clone().invert();
  const paw = new Map<number, Matrix4>([[hand, toHand]]);
  bones.forEach((bone: Bone, i) => {
    const inverse = boneInverses[i];
    if (i === hand || inverse === undefined || !bone.name.startsWith(handBone.name)) return;
    paw.set(i, world.clone().multiply(bone.matrixWorld).multiply(inverse));
  });
  return {
    toHand,
    fore: toHand.clone().multiply(foreInverse.clone().invert()),
    paw,
    arm: new Set([fore, upper]),
  };
}

/** The mesh he is drawn in. */
export function bodyOf(root: Object3D): SkinnedMesh | null {
  const found: SkinnedMesh[] = [];
  root.traverse((node) => {
    if (node instanceof SkinnedMesh) found.push(node as SkinnedMesh);
  });
  return found.find((mesh) => mesh.geometry.getIndex() !== null) ?? null;
}

/** Cuts the two paws out of a body, `sleeved` or bare. Null for one with no arms to cut. */
export function cutPaws(model: Object3D, sleeved = false): PawMesh | null {
  const root = cloneSkeleton(model);
  jointPaws(root);
  root.updateMatrixWorld(true);
  const mesh = bodyOf(root);
  if (mesh === null) return null;
  const [left, right] = SIDES.map((side) => sideOf(root, mesh, side));
  if (!left || !right) return null;

  const from = mesh.geometry;
  const position = from.getAttribute('position');
  const normal = from.getAttribute('normal');
  const uv = from.getAttribute('uv');
  const joints = from.getAttribute('skinIndex');
  const weights = from.getAttribute('skinWeight');
  const index = from.getIndex();
  if (index === null) return null;

  const out = {
    position: [] as number[],
    normal: [] as number[],
    uv: [] as number[],
    joint: [] as number[],
    weight: [] as number[],
    index: [] as number[],
  };
  const point = new Vector3();
  const facing = new Vector3();
  const part = new Vector3();
  const at = new Vector3();
  const way = new Vector3();
  let long = 0;

  [left, right].forEach((side, s) => {
    const kept = new Map<number, number>();
    /* How much of a corner is this arm's: the paw's share, and the paw's and the sleeve's. */
    const shareOf = (i: number): { paw: number; arm: number } => {
      let paw = 0;
      let arm = 0;
      for (let k = 0; k < 4; k += 1) {
        const joint = joints.getComponent(i, k);
        const w = weights.getComponent(i, k);
        if (side.paw.has(joint)) paw += w;
        else if (side.arm.has(joint)) arm += w;
      }
      return { paw, arm: paw + arm };
    };
    const keep = (i: number): number => {
      const known = kept.get(i);
      if (known !== undefined) return known;
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix);
      facing.fromBufferAttribute(normal, i).transformDirection(mesh.bindMatrix);
      at.set(0, 0, 0);
      way.set(0, 0, 0);
      let paw = 0;
      for (let k = 0; k < 4; k += 1) {
        const w = weights.getComponent(i, k);
        const carry = side.paw.get(joints.getComponent(i, k));
        if (w === 0 || carry === undefined) continue;
        paw += w;
        at.addScaledVector(part.copy(point).applyMatrix4(carry), w);
        way.addScaledVector(part.copy(facing).transformDirection(carry), w);
      }
      at.addScaledVector(part.copy(point).applyMatrix4(side.toHand), 1 - paw);
      way.addScaledVector(part.copy(facing).transformDirection(side.toHand), 1 - paw).normalize();
      if (paw > 0.9) long = Math.max(long, part.copy(point).applyMatrix4(side.toHand).y);
      const next = out.position.length / 3;
      out.position.push(at.x, at.y, at.z);
      out.normal.push(way.x, way.y, way.z);
      if (uv !== undefined) out.uv.push(uv.getX(i), uv.getY(i));
      out.joint.push(s * 2, s * 2 + 1, 0, 0);
      out.weight.push(paw, 1 - paw, 0, 0);
      kept.set(i, next);
      return next;
    };
    for (let t = 0; t < index.count; t += 3) {
      const corners = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
      if (corners.every((i) => shareOf(i).arm >= 0.5)) out.index.push(...corners.map(keep));
    }
  });
  if (out.index.length === 0 || long <= 0) return null;
  const scale = DRIVER_PAWS.longM / long;
  /* A broad paw is slimmed to what a rim and two small dials leave room for. */
  let wide = 0;
  for (let i = 0; i < out.weight.length / 4; i += 1)
    if ((out.weight[i * 4] ?? 0) > 0.9)
      wide = Math.max(wide, Math.abs(out.position[i * 3 + 2] ?? 0));
  const slim = Math.min(1, DRIVER_PAWS.halfWideM / scale / wide);
  for (let i = 0; i < out.position.length; i += 3) {
    out.position[i] = (out.position[i] ?? 0) * slim;
    out.position[i + 2] = (out.position[i + 2] ?? 0) * slim;
  }
  const cover = out.weight
    .filter((_, i) => i % 4 === 0)
    .map((paw) => (paw > 0.5 || !sleeved ? COVER.fur : COVER.cloth) as number);
  ([1, -1] as const).forEach((side, s) => {
    const first = cover.length;
    const made = fingersRound(side);
    out.position.push(...made.position.map((m) => m / scale));
    out.normal.push(...made.normal);
    out.index.push(...made.index.map((i) => i + first));
    for (const what of made.cover) {
      cover.push(what);
      if (uv !== undefined) out.uv.push(0, 0);
      out.joint.push(s * 2, s * 2 + 1, 0, 0);
      out.weight.push(1, 0, 0, 0);
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(out.position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(out.normal), 3));
  if (out.uv.length > 0)
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(out.uv), 2));
  geometry.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(out.joint), 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(new Float32Array(out.weight), 4));
  geometry.setIndex(out.index);
  layFur(geometry, cover);
  return { geometry, fore: [left.fore, right.fore], scale };
}
