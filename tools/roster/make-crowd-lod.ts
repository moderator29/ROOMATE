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
 * Re-run it whenever a source model changes, in `public/assets/raccoon/`.
 *
 * Each file also carries the figure once more for the people furthest off: a
 * couple of hundred triangles over the far copy's own points, so it wants no
 * second texture and no second set of poses (`crowdBake.ts`, `FarLite`).
 *
 * Of the clips each file keeps only the moments the bake reads (`readMoments.ts`).
 *
 * With `--textures` only the texture of each far copy and its thinned figure
 * are made again, and with `--clips` only its clips cut down; its shape is left as it is.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune, resample, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { coveredPixels, fillGutters } from './fillGutters.ts';
import { withImage } from '../characters/glbImage.ts';
import { withReadMoments, type Keys } from './readMoments.ts';
import { thinFigure } from './thinFigure.ts';
import {
  CROWD_LOD,
  CROWD_MODEL_DIR,
  CROWD_MODEL_IDS,
} from '../../packages/content/src/city/crowd.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = resolve(HERE, '../../apps/client/public');

/** Where the full models live. */
const FOLDER = resolve(PUBLIC, CROWD_MODEL_DIR.replace(/^\//, ''));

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

/** The full model's texture with the gaps between its patches filled, at the far copy's size. */
async function farTexture(full: Document): Promise<Uint8Array<ArrayBuffer>> {
  const image = full.getRoot().listTextures()[0]?.getImage();
  if (image === null || image === undefined) throw new Error('A model with no texture.');
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const filled = fillGutters(data, coveredPixels(full, width, height), width, height);
  const px = CROWD_LOD.farTexturePx;
  const small = await sharp(filled, { raw: { width, height, channels: 3 } })
    .resize(px, px, { kernel: 'lanczos3' })
    .webp({ quality: 80 })
    .toBuffer();
  return Uint8Array.from(small);
}

/** Only the moments of its clips that the crowd reads, by the document the file opens as. */
function readMoments(far: Buffer, doc: Document): Buffer {
  const clips = new Map(
    doc
      .getRoot()
      .listAnimations()
      .map((clip) => [clip.getName(), clip.listChannels()]),
  );
  return withReadMoments(far, CROWD_LOD.walkFrames, (clip, channel): Keys => {
    const sampler = clips.get(clip)?.[channel]?.getSampler();
    const [times, values] = [sampler?.getInput(), sampler?.getOutput()];
    if (!times || !values) throw new Error(`${clip} has a channel with no keys.`);
    /* Whole numbers become shares by multiplying, as three's loader does: dividing rounds the other way. */
    const share = values.getNormalized() ? 1 / 32767 : 1;
    return {
      times: Float32Array.from(times.getArray() ?? []),
      values: Float32Array.from(values.getArray() ?? [], (v) => v * share),
    };
  });
}

async function main(): Promise<void> {
  const clipsOnly = process.argv.includes('--clips');
  const texturesOnly = process.argv.includes('--textures');
  await MeshoptSimplifier.ready;
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

  for (const id of CROWD_MODEL_IDS) {
    const source = FOLDER;
    const out = resolve(source, 'crowd');
    mkdirSync(out, { recursive: true });
    const file = resolve(out, `${id}.glb`);
    if (clipsOnly) {
      const far = readFileSync(file);
      const cut = readMoments(far, await io.readBinary(far));
      writeFileSync(file, cut);
      process.stdout.write(`${id}: ${far.byteLength} -> ${cut.byteLength} bytes\n`);
      continue;
    }
    const doc = await io.readBinary(readFileSync(resolve(source, `${id}.glb`)));
    const texture = await farTexture(doc);
    /** The finished file, with its texture and its thinned figure; every other byte as it was. */
    const finish = async (far: Buffer, said: string): Promise<void> => {
      const lite = thinFigure(await io.readBinary(far), CROWD_LOD.liteTriangles);
      const bytes = withImage(far, texture, { lite });
      writeFileSync(file, bytes);
      process.stdout.write(
        `${id}: ${said}, ${String(lite.at.length / 3)} furthest off, ${bytes.byteLength} bytes\n`,
      );
    };
    if (texturesOnly) {
      await finish(readFileSync(file), 'texture filled');
      continue;
    }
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
      meshopt({ encoder: MeshoptEncoder, level: 'high' }),
    );
    /* From the file as written: only then are its points in the order they keep. */
    const far = Buffer.from(await io.writeBinary(doc));
    await finish(
      readMoments(far, await io.readBinary(far)),
      `${before} -> ${triangles(doc)} triangles`,
    );
  }
}

await main();
