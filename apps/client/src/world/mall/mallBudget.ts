/**
 * What the mall's own textures cost in GPU memory: every canvas the
 * materials drew, plus the live sign atlas, at four bytes a texel and a
 * third again for mipmaps; the ad screens' strip; and the surfaces streamed
 * on entry, at their compressed size on the GPU (a byte a texel for the
 * UASTC normals, half that for ETC1S colour). The shadow map and the
 * environment are the renderer's, counted apart.
 */

import { MALL_KIOSKS, MALL_UNITS, mallLetBrands, signAtlas } from '@roomate/content';
import { mallMaterials } from './mallMaterials.ts';
import { signBytes } from './signTextures.ts';
import { adStripBytes } from './adStrip.ts';

/** The terrazzo's two 1024 px maps and the plaster's two 512 px maps, compressed, with mipmaps. */
const STREAMED_BYTES = (1024 * 1024 * 1.5 + 512 * 512 * 1.5) * (4 / 3);

export function mallTextureBytes(): number {
  let bytes = 0;
  const seen = new Set<unknown>();
  for (const texture of mallMaterials().textures) {
    const image = texture.image as { width?: number; height?: number } | null;
    if (image === null || seen.has(image)) continue;
    seen.add(image);
    bytes += (image.width ?? 0) * (image.height ?? 0) * 4 * (4 / 3);
  }
  return (
    bytes +
    signBytes(signAtlas(mallLetBrands([...MALL_UNITS, ...MALL_KIOSKS]))) +
    adStripBytes() +
    STREAMED_BYTES
  );
}
