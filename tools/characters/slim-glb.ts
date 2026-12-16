/**
 * Slim a finished raccoon file without touching what he looks like.
 *
 *   pnpm tsx tools/characters/slim-glb.ts <in.glb> <out.glb> [webp quality]
 *
 * Three things, all lossless to the eye at the playing camera:
 *
 * - Animation keys that a straight line through their neighbours already
 *   gives are dropped (`resample`), and the rest are stored quantised.
 * - Geometry and animation buffers are meshopt-encoded at the high level.
 * - The colour map is re-encoded as WebP at the cast's quality, the same
 *   1024 square as every other raccoon, so the face paint and the fur read
 *   the same as theirs.
 *
 * Vertices, UVs, triangles, joints and weights are left alone: the face
 * shader paints through the UVs, and the skinned garments cut by joint.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO, type Document, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, reorder, resample } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const SAME = 1e-5;

/** How far a dropped key may sit off the straight line through its neighbours. */
const TOLERANCE = 2e-3;

function setRest(node: Node, path: string, value: readonly number[]): void {
  if (path === 'translation') node.setTranslation([value[0] ?? 0, value[1] ?? 0, value[2] ?? 0]);
  if (path === 'rotation')
    node.setRotation([value[0] ?? 0, value[1] ?? 0, value[2] ?? 0, value[3] ?? 1]);
  if (path === 'scale') node.setScale([value[0] ?? 1, value[1] ?? 1, value[2] ?? 1]);
}

/**
 * Drop every track that holds one joint at one value in every clip: scale
 * that is always one, a bone that never slides. That value becomes the
 * joint's rest, so with no track at all it stands exactly where every clip
 * held it, and the mixer never has another clip's pose to undo. The skin's
 * inverse bind matrices are untouched, so the bind pose is too. Each track
 * is a sampler and two accessors in the file's JSON, and most of a
 * raccoon's JSON is tracks.
 */
function dropStillTracks(doc: Document): number {
  const channels = doc
    .getRoot()
    .listAnimations()
    .flatMap((animation) => animation.listChannels());
  const held = new Map<string, { node: Node; path: string; value: number[] | null }>();
  for (const channel of channels) {
    const node = channel.getTargetNode();
    const path = channel.getTargetPath();
    const output = channel.getSampler()?.getOutput();
    if (node === null || path === null || output === null || output === undefined) continue;
    const key = `${node.getName()}|${path}`;
    const first: number[] = [];
    output.getElement(0, first);
    const was = held.get(key);
    let value: number[] | null = was === undefined ? first : was.value;
    const next: number[] = [];
    for (let i = 0; value !== null && i < output.getCount(); i += 1) {
      output.getElement(i, next);
      const same = value;
      if (!next.every((v, k) => Math.abs(v - (same[k] ?? 0)) < SAME)) value = null;
    }
    held.set(key, { node, path, value });
  }
  let dropped = 0;
  for (const channel of channels) {
    const node = channel.getTargetNode();
    const path = channel.getTargetPath();
    if (node === null || path === null) continue;
    const still = held.get(`${node.getName()}|${path}`);
    if (still === undefined || still.value === null) continue;
    setRest(node, path, still.value);
    channel.getSampler()?.dispose();
    channel.dispose();
    dropped += 1;
  }
  return dropped;
}

/**
 * Rotation keys as normalised 16-bit integers, which glTF allows for
 * rotation outputs: a step of 1/32767 in a quaternion component is well
 * under a hundredth of a degree, and half the bytes of a float.
 */
function quantiseRotations(doc: Document): void {
  const seen = new Set<unknown>();
  for (const animation of doc.getRoot().listAnimations()) {
    for (const channel of animation.listChannels()) {
      if (channel.getTargetPath() !== 'rotation') continue;
      const output = channel.getSampler()?.getOutput();
      if (output === null || output === undefined || seen.has(output)) continue;
      seen.add(output);
      const floats = output.getArray();
      if (!(floats instanceof Float32Array)) continue;
      const shorts = new Int16Array(floats.length);
      for (let i = 0; i < floats.length; i += 1)
        shorts[i] = Math.round(Math.max(-1, Math.min(1, floats[i] ?? 0)) * 32767);
      output.setArray(shorts).setNormalized(true);
    }
  }
}

async function main(): Promise<void> {
  const [from, to, quality = '80'] = process.argv.slice(2);
  if (from === undefined || to === undefined)
    throw new Error('usage: slim-glb <in> <out> [quality]');
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const before = readFileSync(from).byteLength;
  const doc = await io.readBinary(readFileSync(from));
  for (const texture of doc.getRoot().listTextures()) {
    const image = texture.getImage();
    if (image === null) continue;
    const webp = await sharp(image)
      .webp({ quality: Number(quality), effort: 6 })
      .toBuffer();
    if (webp.byteLength < image.byteLength)
      texture.setImage(new Uint8Array(webp)).setMimeType('image/webp');
  }
  const dropped = dropStillTracks(doc);
  await doc.transform(resample({ tolerance: TOLERANCE }), dedup());
  quantiseRotations(doc);
  await doc.transform(
    dedup(),
    prune(),
    reorder({ encoder: MeshoptEncoder }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );
  const out = await io.writeBinary(doc);
  writeFileSync(to, out);
  console.log(
    `${from}: ${String(before)} -> ${String(out.byteLength)} bytes, ${String(dropped)} still tracks dropped`,
  );
}

void main();
