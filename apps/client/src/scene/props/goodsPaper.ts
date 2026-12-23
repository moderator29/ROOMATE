/**
 * The blank sheet the shop's goods are labelled from.
 *
 * The one material that prints from it lives with every other prop's, so the
 * sheet does too: blank and unasked for until something with a label is
 * built. What is drawn on it comes with the shop (`goods/labels.ts`).
 */

import { CanvasTexture, SRGBColorSpace } from 'three';

/** Pixels on each side. */
export const SHEET_SIDE = 2048;

export interface GoodsPaper {
  readonly texture: CanvasTexture;
  readonly pen: CanvasRenderingContext2D | null;
}

let paper: GoodsPaper | null = null;

/** The sheet and the pen that writes on it, or null where there is no page to draw on. */
export function goodsPaper(): GoodsPaper | null {
  if (paper !== null || typeof document === 'undefined') return paper;
  const page = document.createElement('canvas');
  page.width = SHEET_SIDE;
  page.height = SHEET_SIDE;
  const pen = page.getContext('2d', { willReadFrequently: true });
  if (pen !== null) {
    /* Unpainted paper is white, so a label seen before its ink is plain, not black. */
    pen.fillStyle = '#ffffff';
    pen.fillRect(0, 0, SHEET_SIDE, SHEET_SIDE);
  }
  const texture = new CanvasTexture(page);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  paper = { texture, pen };
  return paper;
}
