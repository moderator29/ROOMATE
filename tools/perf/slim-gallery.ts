/**
 * Slims a taken-in gallery model that the flat loads on its first visit, so
 * the first load stays inside its 8 MB budget (CLAUDE.md §9): every texture
 * cut to a smaller edge and re-encoded, duplicate textures folded into one,
 * the mesh thinned to a triangle target, then written back with meshopt.
 *
 *   pnpm tsx tools/perf/slim-gallery.ts <id> --texture <px> [--triangles <n>] [--keep-above <px>]
 *
 * `--keep-above` leaves any texture wider than that edge untouched: a framed
 * print's artwork stays sharp while its frame's wood maps shrink.
 *
 * Rewrites `apps/client/public/assets/gallery/<id>/<id>.glb` in place and
 * the lod0 line of its `<id>.intake.json` (bytes, texture edge, triangles).
 * WebP, not KTX2: at these sizes a UASTC normal map in KTX2 is several times
 * a WebP's weight, and WebP needs no transcoder on the first load.
 */

import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { NodeIO, type Document, type Texture } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, listTextureSlots, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { repoFile } from '../assets/register-file.ts';
import { simplifyTo } from './intake/pipeline.ts';

function flag(args: readonly string[], name: string): number | undefined {
  const index = args.indexOf(`--${name}`);
  const value = index === -1 ? undefined : args[index + 1];
  return value === undefined ? undefined : Number(value);
}

/** Normal maps keep more quality: their artefacts show as lighting, not colour. */
async function shrink(texture: Texture, edge: number): Promise<void> {
  const image = texture.getImage();
  if (image === null) return;
  const normal = listTextureSlots(texture).some((slot) => slot.startsWith('normal'));
  const out = await sharp(image)
    .resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: normal ? 86 : 78, effort: 6 })
    .toBuffer();
  texture.setImage(new Uint8Array(out)).setMimeType('image/webp');
}

function triangles(document: Document): number {
  let count = 0;
  for (const mesh of document.getRoot().listMeshes())
    for (const primitive of mesh.listPrimitives())
      count += (primitive.getIndices()?.getCount() ?? 0) / 3;
  return count;
}

async function main(): Promise<void> {
  const [id, ...args] = process.argv.slice(2);
  const edge = flag(args, 'texture');
  if (id === undefined || edge === undefined) {
    console.error(
      'Usage: tsx tools/perf/slim-gallery.ts <id> --texture <px> [--triangles <n>] [--keep-above <px>]',
    );
    process.exit(1);
  }
  const target = flag(args, 'triangles');
  const file = repoFile(`apps/client/public/assets/gallery/${id}/${id}.glb`);
  const before = statSync(file).size;
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
  let document = await io.read(file);
  if (target !== undefined) document = (await simplifyTo(document, target)) ?? document;
  const keepAbove = flag(args, 'keep-above') ?? Infinity;
  for (const texture of document.getRoot().listTextures()) {
    if (Math.max(...(texture.getSize() ?? [0, 0])) > keepAbove) continue;
    await shrink(texture, edge);
  }
  await document.transform(dedup(), prune());
  writeFileSync(file, await io.writeBinary(document));
  const after = statSync(file).size;

  const intakeFile = repoFile(`apps/client/public/assets/gallery/${id}/${id}.intake.json`);
  const intake = JSON.parse(readFileSync(intakeFile, 'utf8')) as {
    levels: {
      level: string;
      bytes: number;
      measured: { triangles: number; textureSize: number; textures: number };
    }[];
    totalBytes: number;
  };
  const lod0 = intake.levels.find((level) => level.level === 'lod0');
  if (lod0 !== undefined) {
    intake.totalBytes += after - lod0.bytes;
    lod0.bytes = after;
    lod0.measured.triangles = triangles(document);
    lod0.measured.textures = document.getRoot().listTextures().length;
    lod0.measured.textureSize = Math.max(
      0,
      ...document
        .getRoot()
        .listTextures()
        .map((texture) => Math.max(...(texture.getSize() ?? [0, 0]))),
    );
  }
  writeFileSync(intakeFile, `${JSON.stringify(intake, null, 2)}\n`);
  console.log(
    `${id}: ${String(Math.round(before / 1024))} KB -> ${String(Math.round(after / 1024))} KB, ${String(triangles(document))} triangles`,
  );
}

await main();
