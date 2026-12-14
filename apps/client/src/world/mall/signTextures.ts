/**
 * The mall's sign atlas, day and night, drawn from Lane 11's pipeline: each
 * tenant's `signSvg` painted into its `signAtlas` cell on a canvas. The SVGs
 * are decoded by the browser as images, so the marks and lettering are the
 * bible's own and nothing is redrawn here. One texture per time of day,
 * same layout, so a sign swaps day to night by texture alone.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import {
  SIGN_FACE,
  signAtlas,
  signSvg,
  type Brand,
  type SignAtlas,
  type SignTime,
} from '@roomate/content';

export interface MallSigns {
  readonly atlas: SignAtlas;
  readonly day: CanvasTexture;
  readonly night: CanvasTexture;
  /** Resolves when every face is painted. */
  readonly ready: Promise<void>;
}

function paint(
  brands: readonly Brand[],
  atlas: SignAtlas,
  time: SignTime,
): { texture: CanvasTexture; ready: Promise<void> } {
  const element = document.createElement('canvas');
  element.width = atlas.width;
  element.height = atlas.height;
  const context = element.getContext('2d');
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (context === null) return { texture, ready: Promise.resolve() };
  const jobs = atlas.cells.map(
    (cell) =>
      new Promise<void>((resolve) => {
        const brand = brands.find((entry) => entry.id === cell.brandId);
        if (brand === undefined) {
          resolve();
          return;
        }
        const image = new Image(SIGN_FACE.width, SIGN_FACE.height);
        image.onload = () => {
          context.drawImage(image, cell.x, cell.y, SIGN_FACE.width, SIGN_FACE.height);
          texture.needsUpdate = true;
          resolve();
        };
        /* A face that will not decode stays blank rather than stopping the others. */
        image.onerror = () => resolve();
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(signSvg(brand, time))}`;
      }),
  );
  return { texture, ready: Promise.all(jobs).then(() => undefined) };
}

export function mallSigns(brands: readonly Brand[]): MallSigns {
  const atlas = signAtlas(brands);
  const day = paint(brands, atlas, 'day');
  const night = paint(brands, atlas, 'night');
  return {
    atlas,
    day: day.texture,
    night: night.texture,
    ready: Promise.all([day.ready, night.ready]).then(() => undefined),
  };
}
