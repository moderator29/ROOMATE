/**
 * The street shops' own faces (`SHOP_BRANDS`), painted once into one
 * atlas: for every brand a fascia (its mark, then its name in its own
 * typeface), a blade (the mark, then the first word stacked), and an
 * awning cloth in its colours. One texture for every shop on the street.
 */

import { CanvasTexture, SRGBColorSpace } from 'three';
import { SHOP_BRANDS, type ShopBrand, type ShopMark, type ShopTypeface } from '@roomate/content';
import type { AtlasRect } from './facadeSignTextures.ts';

const ATLAS = 1024;
const FASCIA_W = 256;
const FASCIA_H = 48;
const FASCIA_COLS = ATLAS / FASCIA_W;
const BLADE_W = 32;
const BLADE_H = 176;
const BLADE_TOP = 576;
const BLADE_COLS = ATLAS / BLADE_W;
const AWNING_W = 64;
const AWNING_H = 20;
const AWNING_TOP = 928;
const AWNING_COLS = ATLAS / AWNING_W;

export type BrandPart = 'fascia' | 'blade' | 'awning';

function rect(x: number, y: number, w: number, h: number): AtlasRect {
  return { u0: x / ATLAS, u1: (x + w) / ATLAS, v0: 1 - (y + h) / ATLAS, v1: 1 - y / ATLAS };
}

function slot(part: BrandPart, brand: number): { x: number; y: number; w: number; h: number } {
  switch (part) {
    case 'fascia':
      return {
        x: (brand % FASCIA_COLS) * FASCIA_W,
        y: Math.floor(brand / FASCIA_COLS) * FASCIA_H,
        w: FASCIA_W,
        h: FASCIA_H,
      };
    case 'blade':
      return {
        x: (brand % BLADE_COLS) * BLADE_W,
        y: BLADE_TOP + Math.floor(brand / BLADE_COLS) * BLADE_H,
        w: BLADE_W,
        h: BLADE_H,
      };
    case 'awning':
      return {
        x: (brand % AWNING_COLS) * AWNING_W,
        y: AWNING_TOP + Math.floor(brand / AWNING_COLS) * AWNING_H,
        w: AWNING_W,
        h: AWNING_H,
      };
  }
}

/** Where a brand's part sits in the atlas, a pixel in from its edges. */
export function brandRect(part: BrandPart, brand: number): AtlasRect {
  const s = slot(part, brand);
  return rect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
}

/** The fascia's ground, sampled for a panel's edges so they match its face. */
export function brandEdgeRect(brand: number): AtlasRect {
  const s = slot('fascia', brand);
  return rect(s.x + 2, s.y + s.h - 6, 4, 3);
}

function font(typeface: ShopTypeface, px: number): string {
  switch (typeface) {
    case 'serif':
      return `700 ${String(px)}px Georgia, 'Times New Roman', serif`;
    case 'sans':
      return `600 ${String(px)}px sans-serif`;
    case 'rounded':
      return `800 ${String(px)}px sans-serif`;
    case 'condensed':
      return `900 ${String(px)}px 'Arial Narrow', sans-serif`;
  }
}

function drawMark(
  context: CanvasRenderingContext2D,
  mark: ShopMark,
  cx: number,
  cy: number,
  r: number,
): void {
  context.beginPath();
  switch (mark) {
    case 'circle':
      context.arc(cx, cy, r, 0, Math.PI * 2);
      break;
    case 'diamond':
      context.moveTo(cx, cy - r);
      context.lineTo(cx + r, cy);
      context.lineTo(cx, cy + r);
      context.lineTo(cx - r, cy);
      context.closePath();
      break;
    case 'square':
      context.roundRect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7, r * 0.3);
      break;
    case 'arch':
      context.moveTo(cx - r * 0.85, cy + r);
      context.lineTo(cx - r * 0.85, cy - r * 0.1);
      context.arc(cx, cy - r * 0.1, r * 0.85, Math.PI, 0);
      context.lineTo(cx + r * 0.85, cy + r);
      context.closePath();
      break;
  }
  context.fill();
}

function markWithInitial(
  context: CanvasRenderingContext2D,
  brand: ShopBrand,
  cx: number,
  cy: number,
  r: number,
): void {
  context.fillStyle = brand.palette.accent;
  drawMark(context, brand.mark, cx, cy, r);
  context.fillStyle = brand.palette.ground;
  context.font = font(brand.typeface, Math.round(r * 1.2));
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(brand.first.charAt(0), cx, cy + r * 0.06);
}

function paintFascia(context: CanvasRenderingContext2D, brand: ShopBrand, index: number): void {
  const { x, y, w, h } = slot('fascia', index);
  context.fillStyle = brand.palette.ground;
  context.fillRect(x, y, w, h);
  markWithInitial(context, brand, x + 24, y + h / 2, 15);
  context.fillStyle = brand.palette.ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = font(brand.typeface, 22);
  context.fillText(brand.name, x + 44 + (w - 52) / 2, y + h / 2 + 1, w - 56);
  context.fillStyle = brand.palette.accent;
  context.fillRect(x, y + h - 4, w, 3);
}

function paintBlade(context: CanvasRenderingContext2D, brand: ShopBrand, index: number): void {
  const { x, y, w, h } = slot('blade', index);
  context.fillStyle = brand.palette.ground;
  context.fillRect(x, y, w, h);
  markWithInitial(context, brand, x + w / 2, y + 17, 12);
  const letters = [...brand.first.toUpperCase()];
  const room = h - 40;
  const step = Math.min(21, room / letters.length);
  context.fillStyle = brand.palette.ink;
  context.font = font(brand.typeface, Math.round(step * 0.82));
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const top = y + 34 + (room - step * letters.length) / 2;
  letters.forEach((letter, i) => {
    context.fillText(letter, x + w / 2, top + step * (i + 0.5), w - 4);
  });
}

function paintAwning(context: CanvasRenderingContext2D, brand: ShopBrand, index: number): void {
  const { x, y, w, h } = slot('awning', index);
  const striped = index % 3 !== 2;
  if (striped) {
    const stripe = w / 8;
    for (let i = 0; i < 8; i += 1) {
      context.fillStyle = i % 2 === 0 ? brand.palette.ground : brand.palette.ink;
      context.fillRect(x + i * stripe, y, stripe, h);
    }
  } else {
    context.fillStyle = brand.palette.ground;
    context.fillRect(x, y, w, h);
  }
  /* The valance's hem in the accent. */
  context.fillStyle = brand.palette.accent;
  context.fillRect(x, y + h * 0.7, w, h * 0.3);
}

export function paintBrands(): CanvasTexture {
  const element = document.createElement('canvas');
  element.width = ATLAS;
  element.height = ATLAS;
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const context = element.getContext('2d');
  if (context === null) return texture;
  SHOP_BRANDS.forEach((brand, index) => {
    paintFascia(context, brand, index);
    paintBlade(context, brand, index);
    paintAwning(context, brand, index);
  });
  texture.needsUpdate = true;
  return texture;
}
