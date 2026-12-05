/**
 * Report what a character GLB actually contains, against the model contract in
 * BUILD_SPEC "Character system": clips, skin, triangles, textures and the
 * world-space bounds that decide where the raccoon stands.
 *
 *   pnpm tsx tools/meshy/inspect-glb.ts apps/client/public/assets/raccoon/boss.glb
 */

import { readFileSync } from 'node:fs';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

async function main(): Promise<void> {
  const path = process.argv[2];
  if (!path) {
    console.error('Usage: tsx tools/meshy/inspect-glb.ts <file.glb>');
    process.exit(1);
  }

  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

  const bytes = readFileSync(path);
  const doc = await io.readBinary(bytes);
  const root = doc.getRoot();

  let triangles = 0;
  let skinnedPrimitives = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      const position = prim.getAttribute('POSITION');
      triangles += Math.floor((indices ? indices.getCount() : (position?.getCount() ?? 0)) / 3);
      if (prim.getAttribute('JOINTS_0')) skinnedPrimitives += 1;
    }
  }

  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  const box = scene ? getBounds(scene) : null;
  const f = (n: number): string => n.toFixed(3);

  console.log(`file        ${path}  ${(bytes.byteLength / 1_048_576).toFixed(3)} MB`);
  console.log(
    `clips       ${
      root
        .listAnimations()
        .map((a) => a.getName())
        .join(', ') || 'NONE'
    }`,
  );
  console.log(
    `skins       ${root.listSkins().length} (joints: ${root
      .listSkins()
      .map((s) => s.listJoints().length)
      .join(', ')})`,
  );
  console.log(`triangles   ${triangles}`);
  console.log(`skinned     ${skinnedPrimitives} primitive(s) with JOINTS_0`);
  console.log(`materials   ${root.listMaterials().length}`);
  for (const t of root.listTextures()) {
    const size = t.getSize();
    console.log(
      `texture     ${t.getName() || '(unnamed)'} ${t.getMimeType()} ${size ? size.join('x') : '?'} ${((t.getImage()?.byteLength ?? 0) / 1024).toFixed(0)} KB`,
    );
  }
  if (box) {
    const size = box.max.map((v, i) => v - (box.min[i] ?? 0));
    console.log(`world min   ${box.min.map(f).join(', ')}`);
    console.log(`world max   ${box.max.map(f).join(', ')}`);
    console.log(`world size  ${size.map(f).join(', ')}  (height ${f(size[1] ?? 0)} m)`);
    console.log(
      `feet at y   ${f(box.min[1] ?? 0)}   centred on xz: ${f(((box.min[0] ?? 0) + (box.max[0] ?? 0)) / 2)}, ${f(((box.min[2] ?? 0) + (box.max[2] ?? 0)) / 2)}`,
    );
  }
}

await main();
