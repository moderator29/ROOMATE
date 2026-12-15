/**
 * What the mall's own textures cost in GPU memory: every canvas the
 * materials drew, plus the live sign atlas, at four bytes a texel and a
 * third again for mipmaps. The shadow map and the environment are the
 * renderer's, counted apart.
 */

import { MALL_KIOSKS, MALL_UNITS, mallLetBrands, signAtlas } from '@roomate/content';
import { mallMaterials } from './mallMaterials.ts';
import { signBytes } from './signTextures.ts';

export function mallTextureBytes(): number {
  let bytes = 0;
  const seen = new Set<unknown>();
  for (const texture of mallMaterials().textures) {
    const image = texture.image as { width?: number; height?: number } | null;
    if (image === null || seen.has(image)) continue;
    seen.add(image);
    bytes += (image.width ?? 0) * (image.height ?? 0) * 4 * (4 / 3);
  }
  return bytes + signBytes(signAtlas(mallLetBrands([...MALL_UNITS, ...MALL_KIOSKS])));
}
