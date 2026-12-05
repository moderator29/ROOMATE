/**
 * Turn a Meshy animation GLB into a game-ready character file.
 *
 * Renames the library clips to the names the game asks for, resizes textures,
 * prunes and dedupes, and compresses meshes with meshopt. Budgets come from
 * BUILD_SPEC "Performance budgets": 12,000 triangles and one 1024 px texture.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  dedup,
  prune,
  weld,
  resample,
  simplify,
  textureCompress,
  TextureResizeFilter,
  flatten,
  join,
  meshopt,
} from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

export interface OptimiseResult {
  readonly triangles: number;
  readonly fileSizeBytes: number;
  readonly clipNames: readonly string[];
  readonly simplified: boolean;
}

const MAX_TRIANGLES = 12_000;
const MAX_TEXTURE_PX = 1024;

function countTriangles(doc: Document): number {
  let total = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      const position = prim.getAttribute('POSITION');
      const count = indices ? indices.getCount() : (position?.getCount() ?? 0);
      total += Math.floor(count / 3);
    }
  }
  return total;
}

/**
 * Meshy names each clip after the library animation's key, for example
 * `Casual_Walk`. Map those onto the names the game's rig asks for.
 */
function renameClips(doc: Document, mapping: Readonly<Record<string, string>>): string[] {
  const names: string[] = [];
  for (const animation of doc.getRoot().listAnimations()) {
    const current = animation.getName();
    const wanted = mapping[current];
    if (wanted) {
      animation.setName(wanted);
      names.push(wanted);
    } else {
      names.push(current);
    }
  }
  return names;
}

export async function optimiseGlb(
  inputPath: string,
  outputPath: string,
  clipMapping: Readonly<Record<string, string>>,
): Promise<OptimiseResult> {
  await MeshoptSimplifier.ready;
  await MeshoptEncoder.ready;

  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptEncoder,
    'meshopt.encoder': MeshoptEncoder,
  });

  const doc = await io.readBinary(readFileSync(inputPath));

  const clipNames = renameClips(doc, clipMapping);

  // Clean up before measuring: Meshy files carry duplicate accessors and
  // unused nodes that make the triangle count look worse than it is.
  await doc.transform(
    dedup(),
    flatten(),
    join({ keepNamed: false }),
    weld(),
    resample(),
    prune({ keepAttributes: false, keepLeaves: false }),
  );

  let triangles = countTriangles(doc);
  let simplified = false;

  // Only simplify when the mesh is genuinely over budget: every simplify pass
  // costs silhouette quality on a character this small on screen.
  if (triangles > MAX_TRIANGLES) {
    const ratio = Math.max(0.05, (MAX_TRIANGLES * 0.95) / triangles);
    await doc.transform(
      simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.001, lockBorder: true }),
    );
    simplified = true;
    triangles = countTriangles(doc);
  }

  await doc.transform(
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [MAX_TEXTURE_PX, MAX_TEXTURE_PX],
      resizeFilter: TextureResizeFilter.LANCZOS3,
    }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );

  const bytes = await io.writeBinary(doc);
  writeFileSync(outputPath, bytes);

  return {
    triangles,
    fileSizeBytes: bytes.byteLength,
    clipNames,
    simplified,
  };
}
