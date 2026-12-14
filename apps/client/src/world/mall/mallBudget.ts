/**
 * What the mall's own textures cost in GPU memory: every canvas the
 * materials drew, plus the live sign atlas, at four bytes a texel and a
 * third again for mipmaps. The shadow map and the environment are the
 * renderer's, counted apart.
 */

import { BRANDS, MALL_UNITS, signAtlas } from '@roomate/content';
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
  const tenants = new Set(MALL_UNITS.map((unit) => unit.brandId));
  return bytes + signBytes(signAtlas(BRANDS.filter((brand) => tenants.has(brand.id))));
}
