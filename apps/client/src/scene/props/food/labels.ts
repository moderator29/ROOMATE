/**
 * Every label on every food, in one picture.
 *
 * One texture and one material for the whole larder: a food says which label
 * it wears, and its corner of the sheet is painted the first time that food
 * is built, never on the way into the game.
 */

import { type BufferGeometry, CanvasTexture, SRGBColorSpace } from 'three';
import { ART, type LabelId, type Pen } from './labelArt.ts';

const SIDE = 1024;
const CELL = 128;
/** Kept clear round a label, so the next one never bleeds in at a distance. */
const GUTTER = 3;

let pen: Pen | null = null;
let texture: CanvasTexture | null = null;
const wanted = new Set<LabelId>();
let faced = false;

function paint(id: LabelId): void {
  if (pen === null) return;
  const { at, size, draw } = ART[id];
  const [w, h] = [size[0] * CELL - GUTTER * 2, size[1] * CELL - GUTTER * 2];
  pen.save();
  pen.translate(at[0] * CELL + GUTTER, at[1] * CELL + GUTTER);
  pen.beginPath();
  pen.rect(-GUTTER, -GUTTER, w + GUTTER * 2, h + GUTTER * 2);
  pen.clip();
  draw(pen, w, h);
  pen.restore();
  if (texture !== null) texture.needsUpdate = true;
}

/** The sheet itself, for the one material that prints from it. */
export function labelSheet(): CanvasTexture | null {
  if (texture !== null || typeof document === 'undefined') return texture;
  const page = document.createElement('canvas');
  page.width = SIDE;
  page.height = SIDE;
  /* Kept in memory: small strokes are quicker there, and it is read back to be sent. */
  pen = page.getContext('2d', { willReadFrequently: true });
  texture = new CanvasTexture(page);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Fits a shape's own 0 to 1 onto its label, and has the label painted. */
export function labelled(id: LabelId, shape: BufferGeometry): BufferGeometry {
  const { at, size } = ART[id];
  const uv = shape.getAttribute('uv');
  const edge = GUTTER / SIDE;
  for (let i = 0; i < uv.count; i += 1) {
    const [x, y] = [(at[0] * CELL) / SIDE, (at[1] * CELL) / SIDE];
    const [w, h] = [(size[0] * CELL) / SIDE, (size[1] * CELL) / SIDE];
    uv.setXY(
      i,
      x + edge + uv.getX(i) * (w - edge * 2),
      1 - (y + edge + (1 - uv.getY(i)) * (h - edge * 2)),
    );
  }
  if (labelSheet() !== null && !wanted.has(id)) {
    wanted.add(id);
    paint(id);
    if (!faced) {
      faced = true;
      /* Painted at once in whatever face is ready, and again in the real one. */
      void document.fonts.load('800 40px "Mona Sans"').then(() => {
        for (const label of wanted) paint(label);
      });
    }
  }
  return shape;
}
