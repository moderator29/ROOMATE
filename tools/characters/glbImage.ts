/**
 * Puts a new picture in a GLB that holds one, and touches nothing else:
 * every other stored block (vertices, joints, weights, clips) is carried over
 * byte for byte, so a recoloured character is the same character.
 */

import { closeGlb, openGlb, type Described } from './glbBlocks.ts';

interface Pictured extends Described {
  readonly images?: { readonly bufferView?: number }[];
  readonly meshes?: { extras?: unknown }[];
}

/** With `extras`, its first mesh is given them as well: data beside the shape, not part of it. */
export function withImage(glb: Buffer, image: Uint8Array, extras?: object): Buffer {
  const { gltf, bytes } = openGlb<Pictured>(glb);
  const [only, ...more] = gltf.images ?? [];
  const slot = only?.bufferView === undefined ? undefined : gltf.bufferViews[only.bufferView];
  if (slot === undefined || more.length > 0)
    throw new Error('Expected one picture, stored inside the file.');
  bytes.set(slot, image);
  const [mesh] = gltf.meshes ?? [];
  if (extras !== undefined && mesh !== undefined) mesh.extras = extras;
  return closeGlb({ gltf, bytes });
}
