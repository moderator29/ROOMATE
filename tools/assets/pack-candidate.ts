/**
 * Pack one downloaded candidate into a preview-quality GLB for the Asset
 * Gallery, and write the facts counted from the file itself.
 *
 *   pnpm tsx tools/assets/pack-candidate.ts <source.gltf|.glb> <asset-id> [--max-texture 1024] [--keep-names]
 *
 * Output: assets/gallery/candidates/<asset-id>/<asset-id>.glb and facts.json.
 *
 * This is a preview pack, not the game intake: geometry is left as the author
 * made it (no simplification, no LODs), textures are capped and stored as
 * WebP. The intake script that Lane 34 and Lane 23 own does the real work once
 * the main coordinator has approved an asset.
 */

import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

export type CandidateFacts = {
  id: string;
  file: string;
  bytes: number;
  triangles: number;
  vertices: number;
  meshes: number;
  materials: number;
  textures: { name: string; mime: string; width: number; height: number; bytes: number }[];
  animations: string[];
  skins: number;
  /** World-space size in the file's own units (glTF says metres), x, y, z. */
  size: [number, number, number];
  min: [number, number, number];
  max: [number, number, number];
};

const round = (n: number): number => Math.round(n * 1000) / 1000;

function vec3(v: number[]): [number, number, number] {
  return [round(v[0] ?? 0), round(v[1] ?? 0), round(v[2] ?? 0)];
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const source = args[0];
  const id = args[1];
  if (source === undefined || id === undefined || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
    console.error('Usage: tsx tools/assets/pack-candidate.ts <source.gltf|.glb> <kebab-case-id>');
    process.exit(1);
  }
  const maxFlag = args.indexOf('--max-texture');
  const maxTexture = maxFlag >= 0 ? Number(args[maxFlag + 1]) : 1024;

  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

  const doc = await io.read(resolve(source));
  await doc.transform(
    dedup(),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [maxTexture, maxTexture] }),
  );

  const root = doc.getRoot();
  let triangles = 0;
  let vertices = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      const position = prim.getAttribute('POSITION');
      const count = position?.getCount() ?? 0;
      vertices += count;
      triangles += Math.floor((indices ? indices.getCount() : count) / 3);
    }
  }

  const outDir = join('assets', 'gallery', 'candidates', id);
  mkdirSync(outDir, { recursive: true });
  const file = join(outDir, `${id}.glb`);
  writeFileSync(file, await io.writeBinary(doc));

  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  const box = scene ? getBounds(scene) : { min: [0, 0, 0], max: [0, 0, 0] };
  const facts: CandidateFacts = {
    id,
    file,
    bytes: statSync(file).size,
    triangles,
    vertices,
    meshes: root.listMeshes().length,
    materials: root.listMaterials().length,
    textures: root.listTextures().map((t) => {
      const size = t.getSize() ?? [0, 0];
      return {
        name: t.getName() || t.getURI() || '(unnamed)',
        mime: t.getMimeType(),
        width: size[0],
        height: size[1],
        bytes: t.getImage()?.byteLength ?? 0,
      };
    }),
    animations: root.listAnimations().map((a) => a.getName()),
    skins: root.listSkins().length,
    size: vec3(box.max.map((v, i) => v - (box.min[i] ?? 0))),
    min: vec3(box.min),
    max: vec3(box.max),
  };
  writeFileSync(join(outDir, 'facts.json'), `${JSON.stringify(facts, null, 2)}\n`);
  console.log(
    `${id}: ${facts.triangles} triangles, ${facts.materials} material(s), ${facts.textures.length} texture(s), ${(facts.bytes / 1_048_576).toFixed(2)} MB, size ${facts.size.join(' x ')}`,
  );
}

await main();
