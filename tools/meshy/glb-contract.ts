/**
 * Measure a character GLB against the model contract in BUILD_SPEC
 * "Character system". Printing lives in inspect-glb.ts; asserting lives in
 * glb-contract.test.ts. Both read these numbers, so the proof pack and CI
 * can never disagree about what a file contains.
 */

import { readFileSync } from 'node:fs';
import { NodeIO, getBounds, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

/** Budgets and shape the three demo raccoons must honour. */
export const CONTRACT = {
  maxTriangles: 12_000,
  maxFileSizeMb: 3,
  maxTextureSize: 1024,
  maxTextures: 1,
  maxMaterials: 1,
  /**
   * Every clip the rig can blend to: three gaits, then one per `AnimHint` in
   * the interaction catalogue. A model missing one of these plays a chore as
   * a progress ring over a standing idle, which is what shipped before.
   */
  clips: [
    'idle',
    'walk',
    'run',
    'sit',
    'lie',
    'scrub',
    'reach',
    'stand-use',
    'lean',
    'eat',
  ] as const,
  /**
   * What a raccoon you only *meet* carries. A shopkeeper behind a counter
   * never runs, never lies down and never scrubs a sink, and every clip is
   * 3 credits to make and more bytes to send. Four is what they really play:
   * stand, cross a pavement, lean on the counter, serve you.
   */
  metClips: ['idle', 'walk', 'lean', 'stand-use'] as const,
  /** Degrees of yaw away from +Z we accept before calling the model mis-facing. */
  facingToleranceDeg: 5,
} as const;

export interface GlbReport {
  readonly fileSizeMb: number;
  readonly triangles: number;
  readonly materials: number;
  readonly textures: { readonly width: number; readonly height: number }[];
  readonly clips: string[];
  readonly emptyClips: string[];
  readonly skins: number;
  readonly joints: number;
  readonly height: number;
  readonly feetY: number;
  readonly centreXZ: readonly [number, number];
  /** Yaw of the head's forward axis, in degrees; 0 means facing +Z. */
  readonly facingYawDeg: number | null;
  /** Yaw of the right-to-left shoulder axis; +90 when facing +Z. */
  readonly shoulderYawDeg: number | null;
}

type Mat4 = number[];

const IDENTITY: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1)
      for (let k = 0; k < 4; k += 1)
        out[c * 4 + r] = (out[c * 4 + r] ?? 0) + (a[k * 4 + r] ?? 0) * (b[c * 4 + k] ?? 0);
  return out;
}

function localMatrix(node: Node): Mat4 {
  const [tx, ty, tz] = node.getTranslation();
  const [x, y, z, w] = node.getRotation();
  const [sx, sy, sz] = node.getScale();
  const r = [
    1 - 2 * (y * y + z * z),
    2 * (x * y + z * w),
    2 * (x * z - y * w),
    2 * (x * y - z * w),
    1 - 2 * (x * x + z * z),
    2 * (y * z + x * w),
    2 * (x * z + y * w),
    2 * (y * z - x * w),
    1 - 2 * (x * x + y * y),
  ] as const;
  return [
    (r[0] ?? 0) * sx,
    (r[1] ?? 0) * sx,
    (r[2] ?? 0) * sx,
    0,
    (r[3] ?? 0) * sy,
    (r[4] ?? 0) * sy,
    (r[5] ?? 0) * sy,
    0,
    (r[6] ?? 0) * sz,
    (r[7] ?? 0) * sz,
    (r[8] ?? 0) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
}

function collectWorldTransforms(node: Node, parent: Mat4, out: Map<string, Mat4>): void {
  const world = multiply(parent, localMatrix(node));
  out.set(node.getName(), world);
  for (const child of node.listChildren()) collectWorldTransforms(child, world, out);
}

/** Yaw in degrees of the ground-plane direction from `a` to `b`; 0 is +Z. */
function yawBetween(a: Mat4 | undefined, b: Mat4 | undefined): number | null {
  if (!a || !b) return null;
  const dx = (b[12] ?? 0) - (a[12] ?? 0);
  const dz = (b[14] ?? 0) - (a[14] ?? 0);
  if (Math.hypot(dx, dz) < 1e-6) return null;
  return (Math.atan2(dx, dz) * 180) / Math.PI;
}

export async function inspectGlb(path: string): Promise<GlbReport> {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

  const bytes = readFileSync(path);
  const doc = await io.readBinary(bytes);
  const root = doc.getRoot();

  let triangles = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      const position = prim.getAttribute('POSITION');
      triangles += Math.floor((indices ? indices.getCount() : (position?.getCount() ?? 0)) / 3);
    }
  }

  const clips: string[] = [];
  const emptyClips: string[] = [];
  for (const animation of root.listAnimations()) {
    const name = animation.getName();
    clips.push(name);
    const frames = animation
      .listSamplers()
      .reduce((total, s) => total + (s.getInput()?.getCount() ?? 0), 0);
    if (frames === 0) emptyClips.push(name);
  }

  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  const box = scene ? getBounds(scene) : null;

  const world = new Map<string, Mat4>();
  if (scene) for (const node of scene.listChildren()) collectWorldTransforms(node, IDENTITY, world);

  const skins = root.listSkins();

  return {
    fileSizeMb: bytes.byteLength / 1_048_576,
    triangles,
    materials: root.listMaterials().length,
    textures: root.listTextures().map((t) => {
      const size = t.getSize();
      return { width: size?.[0] ?? 0, height: size?.[1] ?? 0 };
    }),
    clips,
    emptyClips,
    skins: skins.length,
    joints: skins[0]?.listJoints().length ?? 0,
    height: box ? box.max[1] - box.min[1] : 0,
    feetY: box ? box.min[1] : 0,
    centreXZ: box
      ? [(box.min[0] + box.max[0]) / 2, (box.min[2] + box.max[2]) / 2]
      : ([0, 0] as const),
    facingYawDeg: yawBetween(world.get('mixamorig:Head'), world.get('headfront')),
    shoulderYawDeg: yawBetween(
      world.get('mixamorig:RightShoulder'),
      world.get('mixamorig:LeftShoulder'),
    ),
  };
}
