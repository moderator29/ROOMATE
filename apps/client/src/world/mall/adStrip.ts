/**
 * The ad screens' strip: the tenants the screens carry, each ad painted once
 * into one tall canvas, a cell per ad. Read by `AdScreens.tsx`, and by the
 * texture budget.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { MALL_AD, MALL_KIOSKS, MALL_UNITS, mallLetBrands, type Brand } from '@roomate/content';

const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';
const CELL_W = 512;
const CELL_H = Math.round((CELL_W * MALL_AD.height) / MALL_AD.width);

/** One ad: the brand's colour field, a sweep of its accent, its name and its line. */
function paintAd(g: CanvasRenderingContext2D, brand: Brand, top: number): void {
  const { primary, secondary, accent } = brand.palette;
  const field = g.createLinearGradient(0, top, CELL_W, top + CELL_H);
  field.addColorStop(0, primary);
  field.addColorStop(1, secondary);
  g.fillStyle = field;
  g.fillRect(0, top, CELL_W, CELL_H);
  g.fillStyle = accent;
  g.globalAlpha = 0.85;
  g.beginPath();
  g.arc(CELL_W * 0.86, top + CELL_H * 0.5, CELL_H * 0.62, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = '#fffaf0';
  g.textBaseline = 'middle';
  g.font = `800 ${String(Math.round(CELL_H * 0.26))}px ${TYPE}`;
  g.fillText(brand.name, CELL_W * 0.07, top + CELL_H * 0.4, CELL_W * 0.7);
  g.font = `600 ${String(Math.round(CELL_H * 0.12))}px ${TYPE}`;
  g.fillText(brand.tagline, CELL_W * 0.07, top + CELL_H * 0.66, CELL_W * 0.68);
}

/** The tenants on the screens: spread evenly through the let brands, so every category shows. */
export function adBrands(): Brand[] {
  const all = mallLetBrands([...MALL_UNITS, ...MALL_KIOSKS]);
  const step = Math.max(1, all.length / MALL_AD.ads);
  const out: Brand[] = [];
  for (let i = 0; i < Math.min(MALL_AD.ads, all.length); i += 1) {
    const brand = all[Math.floor(i * step)];
    if (brand !== undefined) out.push(brand);
  }
  return out;
}

/** Texture memory the strip holds on the GPU, with its mipmaps. */
export function adStripBytes(): number {
  return CELL_W * CELL_H * adBrands().length * 4 * (4 / 3);
}

export function adStrip(brands: readonly Brand[]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = CELL_W;
  canvas.height = CELL_H * brands.length;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  brands.forEach((brand, i) => {
    paintAd(g, brand, i * CELL_H);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  /* The slide from the last ad back to the first runs over the strip's end. */
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  texture.repeat.set(1, 1 / brands.length);
  return texture;
}
