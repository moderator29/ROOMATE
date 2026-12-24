/**
 * Gives a gallery model's smaller levels the WebP pictures its full level has.
 *
 *   pnpm tsx tools/props/webp-levels.ts kit-living-media-unit-oak
 *
 * A level with KTX2 pictures needs a decoder of a quarter of a megabyte
 * before anything of it can be drawn, and at these sizes the pictures are the
 * larger ones too. The meshes are untouched: each material's pictures are
 * put in the place of the same material's, by name.
 */

import { statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Material, Texture } from '@gltf-transform/core';
import { createIO } from '../perf/intake/pipeline.ts';

const GALLERY = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../apps/client/public/assets/gallery',
);
const KTX2 = 'image/ktx2';

const pictures = (material: Material): readonly (Texture | null)[] => [
  material.getBaseColorTexture(),
  material.getNormalTexture(),
  material.getMetallicRoughnessTexture(),
  material.getOcclusionTexture(),
  material.getEmissiveTexture(),
];

const [name] = process.argv.slice(2);
if (name === undefined) throw new Error('Usage: webp-levels.ts <gallery id>');
const io = await createIO();
const fileOf = (level: string): string => join(GALLERY, name, `${name}${level}.glb`);
const full = new Map(
  (await io.read(fileOf('')))
    .getRoot()
    .listMaterials()
    .map((m) => [m.getName(), m] as const),
);
for (const level of ['.lod1', '.lod2']) {
  const document = await io.read(fileOf(level));
  for (const material of document.getRoot().listMaterials()) {
    const from = full.get(material.getName());
    if (from === undefined) throw new Error(`No ${material.getName()} in the full level.`);
    const source = pictures(from);
    pictures(material).forEach((picture, i) => {
      const image = source[i]?.getImage();
      const type = source[i]?.getMimeType();
      if (picture === null || picture.getMimeType() !== KTX2) return;
      if (!image || type === undefined || type === KTX2)
        throw new Error(`The full level has no WebP for ${material.getName()}.`);
      picture.setImage(image).setMimeType(type);
    });
  }
  for (const extension of document.getRoot().listExtensionsUsed())
    if (extension.extensionName === 'KHR_texture_basisu') extension.dispose();
  await io.write(fileOf(level), document);
  console.log(`${name}${level}: ${String(statSync(fileOf(level)).size)} bytes`);
}
