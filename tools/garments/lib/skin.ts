/**
 * A cast raccoon read into plain arrays: one welded skinned mesh, one colour
 * map, one 28-joint skeleton. Everything the lifting and fitting arithmetic
 * needs, with nothing of glTF left in it.
 */

import { NodeIO, type Document, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

export interface Picture {
  readonly width: number;
  readonly height: number;
  /** RGBA, four bytes a texel. */
  readonly data: Uint8Array;
}

export interface Body {
  readonly doc: Document;
  readonly primitive: Primitive;
  readonly position: Float32Array;
  readonly normal: Float32Array;
  readonly uv: Float32Array;
  readonly joint: Uint16Array;
  readonly weight: Float32Array;
  readonly index: Uint32Array;
  /** Joint names by joint index, without the rig prefix. */
  readonly joints: readonly string[];
  /** Each joint's inverse bind matrix, sixteen numbers a joint, column-major. */
  readonly inverseBind: Float32Array;
  readonly picture: Picture;
}

export async function glbIO(): Promise<NodeIO> {
  await MeshoptEncoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
}

function floats(primitive: Primitive, semantic: string, size: number): Float32Array {
  const accessor = primitive.getAttribute(semantic);
  if (accessor === null) throw new Error(`The mesh has no ${semantic}.`);
  const out = new Float32Array(accessor.getCount() * size);
  const element: number[] = [];
  for (let i = 0; i < accessor.getCount(); i += 1) {
    accessor.getElement(i, element);
    for (let k = 0; k < size; k += 1) out[i * size + k] = element[k] ?? 0;
  }
  return out;
}

export async function readBody(path: string): Promise<Body> {
  const io = await glbIO();
  const doc = await io.read(path);
  const root = doc.getRoot();
  const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
  const primitive = primitives[0];
  const skin = root.listSkins()[0];
  if (primitive === undefined || primitives.length !== 1 || skin === undefined)
    throw new Error(`${path}: expected one skinned primitive, found ${primitives.length}.`);
  const indices = primitive.getIndices();
  if (indices === null) throw new Error(`${path}: the mesh is not indexed.`);
  const inverse = skin.getInverseBindMatrices();
  if (inverse === null) throw new Error(`${path}: the skin has no inverse bind matrices.`);
  const image = primitive.getMaterial()?.getBaseColorTexture()?.getImage();
  if (image === null || image === undefined) throw new Error(`${path}: no colour map.`);
  const raw = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return {
    doc,
    primitive,
    position: floats(primitive, 'POSITION', 3),
    normal: floats(primitive, 'NORMAL', 3),
    uv: floats(primitive, 'TEXCOORD_0', 2),
    joint: Uint16Array.from(floats(primitive, 'JOINTS_0', 4)),
    weight: floats(primitive, 'WEIGHTS_0', 4),
    index: Uint32Array.from(indices.getArray() ?? []),
    joints: skin.listJoints().map((joint) => joint.getName().replace(/^mixamorig:?/, '')),
    inverseBind: Float32Array.from(inverse.getArray() ?? []),
    picture: { width: raw.info.width, height: raw.info.height, data: new Uint8Array(raw.data) },
  };
}

/** The colour of the map at a UV, nearest texel. */
export function texel(picture: Picture, u: number, v: number): [number, number, number] {
  const x = Math.min(picture.width - 1, Math.max(0, Math.floor(u * picture.width)));
  const y = Math.min(picture.height - 1, Math.max(0, Math.floor(v * picture.height)));
  const at = (y * picture.width + x) * 4;
  return [picture.data[at] ?? 0, picture.data[at + 1] ?? 0, picture.data[at + 2] ?? 0];
}
