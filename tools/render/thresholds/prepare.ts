/** Decodes the roommates whose shoes stand by the door, and the cat, so Blender can read them. */

import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';

const WEARERS = [
  'gymbro',
  'nightowl',
  'banker',
  'influencer',
  'meterreader',
  'billpayer',
  'musician',
];
const CAT = 'tuesday';
const MODELS = fileURLToPath(new URL('../../../apps/client/public/assets/', import.meta.url));
const work = process.env['THRESHOLD_WORK'];
if (work === undefined) throw new Error('Set THRESHOLD_WORK to a folder to work in.');

await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const path of [...WEARERS.map((name) => `raccoon/${name}`), `pets/${CAT}`]) {
  const model = await io.read(`${MODELS}${path}.glb`);
  await model.transform(dequantize());
  for (const used of model.getRoot().listExtensionsUsed())
    if (/meshopt|quant/.test(used.extensionName)) used.dispose();
  for (const clip of model.getRoot().listAnimations()) clip.dispose();
  await io.write(`${work}/${path.split('/').at(-1) ?? path}.glb`, model);
}
