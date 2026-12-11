/**
 * The far-away copy of everybody on the street, for the crowd.
 *
 *   pnpm exec tsx tools/roster/make-crowd-lod.ts
 *
 * A raccoon across the street is forty pixels tall. Drawing him with his
 * full ten thousand triangles, his own skeleton and his own 1024 px texture
 * is what makes a street of two hundred of them impossible, so the crowd
 * draws the nearest few from the real files and everybody else from these:
 * the same model simplified with meshoptimizer to about a tenth of the
 * triangles, the texture cut to 256 px, and only the two clips the far
 * crowd bakes — standing and walking. The renderer poses each one on load
 * and plays the walk as a flipbook in one draw call for the whole city
 * (`apps/client/src/world/life/crowdBake.ts`).
 *
 * Re-run it whenever a source model changes, in `public/assets/raccoon/`
 * or in `public/assets/city/`, where the townsfolk and the dog live.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  meshopt,
  prune,
  resample,
  simplify,
  textureCompress,
  TextureResizeFilter,
  weld,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import {
  CROWD_LOD,
  CROWD_MODEL_DIR,
  CROWD_MODEL_IDS,
  CROWD_MODEL_SPECIES,
  type CrowdModelId,
} from '../../packages/content/src/city/crowd.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = resolve(HERE, '../../apps/client/public');

/**
 * Where a model's full file lives. The cast is under `raccoon`; the
 * townsfolk and the dog, who are not raccoons, are under `city`.
 */
function folderOf(id: CrowdModelId): string {
  return resolve(PUBLIC, CROWD_MODEL_DIR[CROWD_MODEL_SPECIES[id]].replace(/^\//, ''));
}

/** The clips the far crowd bakes. Everything else is dropped. */
const KEEP_CLIPS = new Set(['idle', 'walk']);

function triangles(doc: Document): number {
  let total = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      const position = prim.getAttribute('POSITION');
      total += Math.floor((indices ? indices.getCount() : (position?.getCount() ?? 0)) / 3);
    }
  }
  return total;
}

async function main(): Promise<void> {
  await MeshoptSimplifier.ready;
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

  for (const id of CROWD_MODEL_IDS) {
    const source = folderOf(id);
    const out = resolve(source, 'crowd');
    mkdirSync(out, { recursive: true });
    const doc = await io.readBinary(readFileSync(resolve(source, `${id}.glb`)));
    for (const clip of doc.getRoot().listAnimations()) {
      if (!KEEP_CLIPS.has(clip.getName())) {
        clip.dispose();
        continue;
      }
      /* A bone that grows or moves on its own is not something forty pixels
         of raccoon shows: only the hips travel, everything else turns. */
      for (const channel of clip.listChannels()) {
        const path = channel.getTargetPath();
        const hips = channel.getTargetNode()?.getName().includes('Hips') === true;
        if (path === 'scale' || (path === 'translation' && !hips)) channel.dispose();
      }
    }
    const before = triangles(doc);
    await doc.transform(
      resample({ tolerance: 0.002 }),
      weld(),
      simplify({
        simplifier: MeshoptSimplifier,
        ratio: CROWD_LOD.farTriangles / before,
        error: 0.05,
        lockBorder: false,
      }),
      prune({ keepAttributes: false, keepLeaves: false }),
      textureCompress({
        encoder: sharp,
        targetFormat: 'webp',
        resize: [CROWD_LOD.farTexturePx, CROWD_LOD.farTexturePx],
        resizeFilter: TextureResizeFilter.LANCZOS3,
      }),
      meshopt({ encoder: MeshoptEncoder, level: 'high' }),
    );
    const bytes = await io.writeBinary(doc);
    writeFileSync(resolve(out, `${id}.glb`), bytes);
    process.stdout.write(
      `${id}: ${before} -> ${triangles(doc)} triangles, ${bytes.byteLength} bytes\n`,
    );
  }
}

await main();
