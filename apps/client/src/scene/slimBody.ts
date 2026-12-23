/**
 * Takes a little off a raccoon all the way round.
 *
 * The founder, 23 December: *"make the boss character and other characters
 * smaller and slimmer"*. Squeezing the whole of him squashed the faces he had
 * approved, so only the trunk and the limbs are drawn in, each about its own
 * bone, and the head, the hands, the feet and the tail keep their size. It is
 * done to the shape at bind, once per geometry, so clips, seats and sockets
 * never see it. The files are untouched; the tuning is `CHARACTER_SIZE.slim`.
 */

import { CHARACTER_SIZE } from '@roomate/content';
import { BufferAttribute, Matrix4, Vector3, type SkinnedMesh } from 'three';

/** A shape and what moves it, as plain numbers. */
export interface SlimShape {
  readonly position: Float32Array;
  readonly skinIndex: ArrayLike<number>;
  readonly skinWeight: ArrayLike<number>;
  /** Joint names without their rig's prefix, and where each stands at bind. */
  readonly joints: readonly string[];
  readonly jointPosition: ArrayLike<number>;
}

const TRUNK = /^(Hips|Spine\d*|(Left|Right)Shoulder)$/;
/** Each limb bone and the joint it runs to. */
const LIMB_TO: Readonly<Record<string, string>> = {
  LeftArm: 'LeftForeArm',
  LeftForeArm: 'LeftHand',
  RightArm: 'RightForeArm',
  RightForeArm: 'RightHand',
  LeftUpLeg: 'LeftLeg',
  LeftLeg: 'LeftFoot',
  RightUpLeg: 'RightLeg',
  RightLeg: 'RightFoot',
};
/** The slices of the trunk its width is the middle of. */
const SLICES = 8;

interface Axis {
  readonly at: Vector3;
  readonly along: Vector3;
}

function axesOf({ joints, jointPosition }: SlimShape): (Axis | null)[] {
  const place = (name: string): Vector3 | null => {
    const joint = joints.indexOf(name);
    return joint < 0 ? null : new Vector3().fromArray(jointPosition, joint * 3);
  };
  const hips = place('Hips');
  const neck = place('Neck');
  return joints.map((name) => {
    const [from, to] = TRUNK.test(name) ? [hips, neck] : [place(name), place(LIMB_TO[name] ?? '')];
    if (from === null || to === null) return null;
    const along = to.clone().sub(from);
    return along.lengthSq() > 0 ? { at: from, along: along.normalize() } : null;
  });
}

/** Half the trunk's width from side to side, as a share of his height. */
export function trunkWidth(shape: SlimShape, tall: number): number {
  const hips = shape.joints.indexOf('Hips');
  const neck = shape.joints.indexOf('Neck');
  if (hips < 0 || neck < 0) return 0;
  const from = shape.jointPosition[hips * 3 + 1] ?? 0;
  const rise = (shape.jointPosition[neck * 3 + 1] ?? 0) - from;
  const middle = shape.jointPosition[hips * 3] ?? 0;
  const widest = new Float32Array(SLICES);
  for (let i = 0; i < shape.position.length / 3; i += 1) {
    let trunk = 0;
    for (let s = i * 4; s < i * 4 + 4; s += 1)
      if (TRUNK.test(shape.joints[shape.skinIndex[s] ?? 0] ?? ''))
        trunk += shape.skinWeight[s] ?? 0;
    const slice = Math.floor((((shape.position[i * 3 + 1] ?? 0) - from) / rise) * SLICES);
    if (trunk < 0.8 || slice < 0 || slice >= SLICES) continue;
    widest[slice] = Math.max(widest[slice] ?? 0, Math.abs((shape.position[i * 3] ?? 0) - middle));
  }
  return (widest.sort()[SLICES / 2] ?? 0) / tall;
}

/** How much of his thickness a body this broad keeps. */
export function keepsOf(width: number): number {
  const { lean, broad } = CHARACTER_SIZE.slim;
  const share = (width - lean.atWidth) / (broad.atWidth - lean.atWidth);
  return lean.keeps + (broad.keeps - lean.keeps) * Math.min(1, Math.max(0, share));
}

/** Draws a shape in about the bones that move it, in place, to `keeps` of its thickness. */
export function drawIn(shape: SlimShape, tall: number, keeps: number): void {
  const axes = axesOf(shape);
  const reach = CHARACTER_SIZE.slim.reach * tall;
  const point = new Vector3();
  const out = new Vector3();
  const moved = new Vector3();
  for (let i = 0; i < shape.position.length / 3; i += 1) {
    point.fromArray(shape.position, i * 3);
    moved.set(0, 0, 0);
    for (let s = i * 4; s < i * 4 + 4; s += 1) {
      const weight = shape.skinWeight[s] ?? 0;
      const axis = weight > 0 ? axes[shape.skinIndex[s] ?? 0] : null;
      if (axis === null || axis === undefined) continue;
      out.copy(point).sub(axis.at);
      out.addScaledVector(axis.along, -out.dot(axis.along));
      const far = out.length();
      if (far > 0) moved.addScaledVector(out, (-weight * (1 - keeps) * Math.min(far, reach)) / far);
    }
    point.add(moved).toArray(shape.position, i * 3);
  }
}

/** What a body was drawn in to, for the cloth that goes on it; 1 before it has been. */
export function slimmedTo(geometry: SkinnedMesh['geometry']): number {
  const keeps: unknown = geometry.userData['slimmedTo'];
  return typeof keeps === 'number' ? keeps : 1;
}

/** Read through the attribute, so packed data arrives as plain numbers. */
function plain(mesh: SkinnedMesh, name: string): Float32Array {
  const from = mesh.geometry.getAttribute(name);
  const values = new Float32Array(from.count * from.itemSize);
  for (let i = 0; i < from.count; i += 1)
    for (let c = 0; c < from.itemSize; c += 1)
      values[i * from.itemSize + c] = from.getComponent(i, c);
  return values;
}

/** Slims a body `tall` high in its own space. Done once, whoever copies its geometry after. */
export function slimBody(mesh: SkinnedMesh, tall: number): void {
  const { geometry, skeleton } = mesh;
  if (geometry.userData['slimmedTo'] !== undefined) return;
  const unbind = new Matrix4().copy(mesh.bindMatrix).invert();
  const bind = new Matrix4();
  const jointPosition = new Float32Array(skeleton.bones.length * 3);
  skeleton.boneInverses.forEach((inverse, joint) => {
    bind.copy(inverse).invert().premultiply(unbind);
    new Vector3().setFromMatrixPosition(bind).toArray(jointPosition, joint * 3);
  });
  const shape: SlimShape = {
    position: plain(mesh, 'position'),
    skinIndex: plain(mesh, 'skinIndex'),
    skinWeight: plain(mesh, 'skinWeight'),
    joints: skeleton.bones.map((bone) => bone.name.replace(/^mixamorig:?/, '')),
    jointPosition,
  };
  const keeps = keepsOf(trunkWidth(shape, tall));
  drawIn(shape, tall, keeps);
  geometry.setAttribute('position', new BufferAttribute(shape.position, 3));
  geometry.userData['slimmedTo'] = keeps;
}
