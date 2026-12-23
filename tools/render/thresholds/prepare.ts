/**
 * Decodes the roommates whose shoes stand by the door, and the cat, so Blender can read them.
 * And everybody with the way they move, into `people/`, and the game's own things, into `props/`,
 * for what is seen behind the glass.
 */

import { mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO, type Document } from '@gltf-transform/core';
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
const decoded = async (path: string): Promise<Document> => {
  const model = await io.read(path);
  await model.transform(dequantize());
  for (const used of model.getRoot().listExtensionsUsed())
    if (/meshopt|quant/.test(used.extensionName)) used.dispose();
  return model;
};
for (const path of [...WEARERS.map((name) => `raccoon/${name}`), `pets/${CAT}`]) {
  const model = await decoded(`${MODELS}${path}.glb`);
  for (const clip of model.getRoot().listAnimations()) clip.dispose();
  await io.write(`${work}/${path.split('/').at(-1) ?? path}.glb`, model);
}
mkdirSync(`${work}/people`, { recursive: true });
for (const file of readdirSync(`${MODELS}raccoon`).filter((name) => name.endsWith('.glb')))
  await io.write(`${work}/people/${file}`, await decoded(`${MODELS}raccoon/${file}`));
mkdirSync(`${work}/props`, { recursive: true });
for (const file of readdirSync(MODELS, { recursive: true, encoding: 'utf8' })) {
  if (!/^(gallery|library)\/.*\.glb$/.test(file) || /\.lod\d\.glb$/.test(file)) continue;
  const model = await decoded(`${MODELS}${file}`);
  /* Blender cannot read these pictures; the same thing is there in another material. */
  if (
    model
      .getRoot()
      .listTextures()
      .some((picture) => picture.getMimeType() === 'image/ktx2')
  )
    continue;
  await io.write(`${work}/props/${file.split('/').at(-1) ?? file}`, model);
}
