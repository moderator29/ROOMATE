/**
 * Slim a finished pet GLB for the late-loading budget.
 *
 *   pnpm exec tsx tools/meshy/slim-pet.ts apps/client/public/assets/pets/tuesday.glb
 *
 * A Meshy rig keys every bone's translation, rotation and scale in every
 * clip. Scale never changes on a pet, and only the hips really travel, so
 * those tracks are dropped where they hold still (within a hair of the rest
 * pose). Rotations are resampled to a looser tolerance that no one can see
 * on a cat this small on screen, the texture goes to 512 px WebP like the
 * kit's late props, and meshopt packs the rest. Every clip keeps its name.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO, type Document, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  prune,
  resample,
  textureCompress,
  TextureResizeFilter,
  meshopt,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const TEXTURE_PX = 512;
/** How far a still track may wander (metres, scale or quaternion units) and still count as still. */
const STILL = 1e-3;
/** Keyframe resample tolerance: the default is 1e-4; this is under a degree of turn. */
const RESAMPLE = 8e-3;

/** True when every keyframe of a track sits within STILL of its first. */
function holdsStill(values: ArrayLike<number>, width: number): boolean {
  for (let i = width; i < values.length; i += 1) {
    const first = values[i % width] ?? 0;
    if (Math.abs((values[i] ?? 0) - first) > STILL) return false;
  }
  return true;
}

/** The node's rest value for a channel's path. */
function restOf(path: 'translation' | 'rotation' | 'scale', node: Node): readonly number[] {
  if (path === 'translation') return node.getTranslation();
  if (path === 'rotation') return node.getRotation();
  return node.getScale();
}

/** Drop tracks that never move and match the rest pose, which then holds them. */
function dropStillTracks(doc: Document): number {
  let dropped = 0;
  for (const clip of doc.getRoot().listAnimations()) {
    for (const channel of clip.listChannels()) {
      const path = channel.getTargetPath();
      if (path !== 'translation' && path !== 'rotation' && path !== 'scale') continue;
      const width = path === 'rotation' ? 4 : 3;
      const output = channel.getSampler()?.getOutput()?.getArray();
      const node = channel.getTargetNode();
      if (output === null || output === undefined || node === null) continue;
      if (!holdsStill(output, width)) continue;
      /* Only where the held value is the rest pose, so no clip loses a pose it meant. */
      const rest = restOf(path, node);
      const sign = path === 'rotation' && (output[3] ?? 0) * (rest[3] ?? 0) < 0 ? -1 : 1;
      let same = true;
      for (let i = 0; i < width; i += 1) {
        if (Math.abs((output[i] ?? 0) * sign - (rest[i] ?? 0)) > STILL) same = false;
      }
      if (!same) continue;
      channel.dispose();
      dropped += 1;
    }
  }
  return dropped;
}

async function slim(path: string): Promise<void> {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
  const before = readFileSync(path);
  const doc = await io.readBinary(before);
  const dropped = dropStillTracks(doc);
  await doc.transform(
    resample({ tolerance: RESAMPLE }),
    prune({ keepAttributes: true, keepLeaves: true }),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [TEXTURE_PX, TEXTURE_PX],
      resizeFilter: TextureResizeFilter.LANCZOS3,
    }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );
  const after = await io.writeBinary(doc);
  writeFileSync(path, after);
  const kb = (n: number): string => `${Math.round(n / 1024)} KB`;
  process.stdout.write(
    `${path}: ${kb(before.byteLength)} -> ${kb(after.byteLength)}, ${dropped} still tracks dropped\n`,
  );
}

const target = process.argv[2];
if (target === undefined) throw new Error('usage: slim-pet.ts <file.glb>');
await slim(target);
