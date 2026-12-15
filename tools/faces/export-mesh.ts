/** Writes a raccoon GLB's bind-pose mesh (json) and texture (png) for tools/faces/measure.py. */
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { dequantize } from '@gltf-transform/functions';
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const out = process.argv[3];
const doc = await io.readBinary(readFileSync(process.argv[2]));
await doc.transform(dequantize());
const root = doc.getRoot();
const prim = root.listMeshes()[0].listPrimitives()[0];
const node = root.listNodes().find((n) => n.getMesh());
const skin = root.listSkins()[0];
const arr = (s: string) => Array.from(prim.getAttribute(s)!.getArray()!);
const data = {
  pos: arr('POSITION'),
  uv: arr('TEXCOORD_0'),
  nrm: arr('NORMAL'),
  j: arr('JOINTS_0'),
  w: arr('WEIGHTS_0'),
  idx: Array.from(prim.getIndices()!.getArray()!),
  joints: skin.listJoints().map((j) => j.getName()),
  ibm: Array.from(skin.getInverseBindMatrices()!.getArray()!),
  nodeMatrix: node?.getWorldMatrix(),
  posNorm: prim.getAttribute('POSITION')!.getNormalized(),
  uvType: prim.getAttribute('TEXCOORD_0')!.getComponentType(),
  uvNorm: prim.getAttribute('TEXCOORD_0')!.getNormalized(),
};
writeFileSync(out + '.json', JSON.stringify(data));
const tex = root.listTextures()[0];
await sharp(Buffer.from(tex.getImage()!))
  .png()
  .toFile(out + '.png');
console.log(
  'ok',
  data.joints.length,
  data.pos.length / 3,
  data.posNorm,
  data.uvType,
  data.uvNorm,
  node?.getName(),
  node?.getWorldMatrix(),
);
