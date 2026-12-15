/**
 * Writes a raccoon GLB's bind-pose mesh (json) and texture (png) for
 * `tools/faces/measure.py`: `pnpm tsx tools/faces/export-mesh.ts <in.glb> <outPrefix>`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const [input, out] = process.argv.slice(2);
if (input === undefined || out === undefined) {
  console.error('Usage: tsx tools/faces/export-mesh.ts <in.glb> <outPrefix>');
  process.exit(1);
}
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.readBinary(readFileSync(input));
await doc.transform(dequantize());
const root = doc.getRoot();
const prim = root.listMeshes()[0]?.listPrimitives()[0];
const skin = root.listSkins()[0];
const image = root.listTextures()[0]?.getImage() ?? null;
if (prim === undefined || skin === undefined || image === null) {
  console.error('No skinned, textured mesh in', input);
  process.exit(1);
}
const node = root.listNodes().find((n) => n.getMesh() !== null);

function attribute(p: Primitive, name: string): number[] {
  const values = p.getAttribute(name)?.getArray() ?? null;
  return values === null ? [] : Array.from(values);
}

const data = {
  pos: attribute(prim, 'POSITION'),
  uv: attribute(prim, 'TEXCOORD_0'),
  nrm: attribute(prim, 'NORMAL'),
  j: attribute(prim, 'JOINTS_0'),
  w: attribute(prim, 'WEIGHTS_0'),
  idx: Array.from(prim.getIndices()?.getArray() ?? []),
  joints: skin.listJoints().map((j) => j.getName()),
  ibm: Array.from(skin.getInverseBindMatrices()?.getArray() ?? []),
  nodeMatrix: node?.getWorldMatrix() ?? null,
};
writeFileSync(`${out}.json`, JSON.stringify(data));
await sharp(Buffer.from(image)).png().toFile(`${out}.png`);
console.log('wrote', out, data.joints.length, 'joints', data.pos.length / 3, 'vertices');
