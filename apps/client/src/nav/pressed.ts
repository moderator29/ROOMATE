/**
 * The texture of a mark pressed into the ground: what it covers, and how its
 * floor and rim lean, so the street's own light falls into it.
 *
 * Two squares side by side: the mark, and a soft glow for the next one.
 */

import { CanvasTexture, LinearFilter, RepeatWrapping, SRGBColorSpace } from 'three';
import { drawBand, drawGlow, drawPrint } from './marks.ts';

const CELL = 128;
/** How steep the sides of a print are drawn. */
const DEPTH = 5;

/** Where a square of the texture lies, as shares of its width. */
export const PRINT_CELL = { mark: [0, 0.5], glow: [0.5, 1] } as const;

function sheet(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  const canvas = document.createElement('canvas');
  canvas.width = CELL * 2;
  canvas.height = CELL;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return ctx === null ? null : { canvas, ctx };
}

function textureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.magFilter = LinearFilter;
  return texture;
}

export interface PressedTextures {
  readonly cover: CanvasTexture;
  readonly lean: CanvasTexture;
}

export function pressedTextures(kind: 'foot' | 'drive'): PressedTextures | null {
  const cover = sheet();
  const height = sheet();
  const lean = sheet();
  if (cover === null || height === null || lean === null) return null;
  if (kind === 'foot') drawPrint(cover.ctx, CELL);
  else drawBand(cover.ctx, CELL);
  cover.ctx.save();
  cover.ctx.translate(CELL, 0);
  drawGlow(cover.ctx, CELL);
  cover.ctx.restore();

  /* The press, softened: a paw does not leave a cut edge. The ribbon lies flat. */
  height.ctx.filter = 'blur(3px)';
  if (kind === 'foot') drawPrint(height.ctx, CELL);
  const from = height.ctx.getImageData(0, 0, CELL * 2, CELL);
  const to = lean.ctx.createImageData(CELL * 2, CELL);
  const deep = (x: number, y: number): number => {
    const cx = Math.min(CELL * 2 - 1, Math.max(0, x));
    const cy = Math.min(CELL - 1, Math.max(0, y));
    return (from.data[(cy * CELL * 2 + cx) * 4 + 3] ?? 0) / 255;
  };
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL * 2; x += 1) {
      /* Lower where it is pressed, so the lean is the slope the other way up. */
      const nx = (deep(x + 1, y) - deep(x - 1, y)) * DEPTH;
      const ny = -(deep(x, y + 1) - deep(x, y - 1)) * DEPTH;
      const length = Math.sqrt(nx * nx + ny * ny + 1);
      const k = (y * CELL * 2 + x) * 4;
      to.data[k] = ((nx / length) * 0.5 + 0.5) * 255;
      to.data[k + 1] = ((ny / length) * 0.5 + 0.5) * 255;
      to.data[k + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      to.data[k + 3] = 255;
    }
  }
  lean.ctx.putImageData(to, 0, 0);
  const covered = textureOf(cover.canvas);
  covered.colorSpace = SRGBColorSpace;
  const leaning = textureOf(lean.canvas);
  if (kind === 'drive') {
    /* The band runs on: one piece after another down the lane. */
    covered.wrapT = RepeatWrapping;
    leaning.wrapT = RepeatWrapping;
  }
  return { cover: covered, lean: leaning };
}
