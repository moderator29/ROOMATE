/**
 * The mall's sign atlas, drawn from Lane 11's pipeline: each tenant's
 * `signSvg` painted into its `signAtlas` cell on a canvas. The SVGs are
 * decoded by the browser as images, so the marks and lettering are the
 * bible's own and nothing is redrawn here.
 *
 * Only the atlas for the time of day is alive, and it is painted at half
 * the face size: forty tenants at full size, day and night, would hold
 * about 44 MB of texture; this holds under 6 MB. The layout is the same at
 * any scale, so the quads' UVs never change.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import { SIGN_FACE, signSvg, type Brand, type SignAtlas, type SignTime } from '@roomate/content';

/** Atlas texels per face texel. */
export const SIGN_SCALE = 0.5;

export function paintSigns(
  brands: readonly Brand[],
  atlas: SignAtlas,
  time: SignTime,
): CanvasTexture {
  const element = document.createElement('canvas');
  element.width = atlas.width * SIGN_SCALE;
  element.height = atlas.height * SIGN_SCALE;
  const context = element.getContext('2d');
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (context === null) return texture;
  for (const cell of atlas.cells) {
    const brand = brands.find((entry) => entry.id === cell.brandId);
    if (brand === undefined) continue;
    const image = new Image(SIGN_FACE.width, SIGN_FACE.height);
    image.onload = () => {
      context.drawImage(
        image,
        cell.x * SIGN_SCALE,
        cell.y * SIGN_SCALE,
        SIGN_FACE.width * SIGN_SCALE,
        SIGN_FACE.height * SIGN_SCALE,
      );
      texture.needsUpdate = true;
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(signSvg(brand, time))}`;
  }
  return texture;
}

/** What the sign atlas costs in GPU memory at this scale, with mipmaps. */
export function signBytes(atlas: SignAtlas): number {
  return atlas.width * SIGN_SCALE * atlas.height * SIGN_SCALE * 4 * (4 / 3);
}
