/**
 * A decimation trial for a gallery candidate: does it survive being cut to a
 * game weight? Nothing here is the game intake (`pnpm assets:intake` is);
 * this only answers the question before anybody approves a heavy model.
 *
 *   pnpm tsx tools/assets/simplify-trial.ts <asset-id> <target-triangles> [...more targets]
 *
 * Reads  assets/gallery/candidates/<id>/<id>.glb
 * Writes assets/gallery/candidates/<id>/lod-trial/<id>-<target>.glb
 *
 * Then photograph the folder: pnpm assets:preview assets/gallery/candidates/<id>/lod-trial
 */

import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

function countTriangles(doc: Document): number {
  let triangles = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      const count = indices ? indices.getCount() : (prim.getAttribute('POSITION')?.getCount() ?? 0);
      triangles += Math.floor(count / 3);
    }
  }
  return triangles;
}

async function main(): Promise<void> {
  const [id, ...targets] = process.argv.slice(2);
  if (id === undefined || targets.length === 0) {
    console.error('Usage: tsx tools/assets/simplify-trial.ts <asset-id> <target-triangles>...');
    process.exit(1);
  }
  await MeshoptDecoder.ready;
  await MeshoptSimplifier.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const folder = join('assets', 'gallery', 'candidates', id);
  const outDir = join(folder, 'lod-trial');
  mkdirSync(outDir, { recursive: true });

  for (const target of targets.map(Number)) {
    const doc = await io.read(join(folder, `${id}.glb`));
    const before = countTriangles(doc);
    // The error bound is loose on purpose: the trial asks what the target costs, not what is free.
    await doc.transform(
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio: target / before, error: 0.05 }),
      dedup(),
      prune(),
    );
    const file = join(outDir, `${id}-${target}.glb`);
    writeFileSync(file, await io.writeBinary(doc));
    console.log(
      `${id}: ${before} -> ${countTriangles(doc)} triangles (asked ${target}), ${(statSync(file).size / 1_048_576).toFixed(2)} MB`,
    );
  }
}

await main();
