/**
 * Every label on every shop good, in one picture.
 *
 * One texture and one material for the whole shop: a thing says which label
 * it wears, and its corner of the sheet is painted the first time that thing
 * is built, never on the way into the game.
 */

import { type BufferGeometry, CanvasTexture, SRGBColorSpace } from 'three';
import { buyable, formatCoins } from '@roomate/content';
import { ART, type LabelId, TICKET_ROWS } from './labelArt.ts';
import {
  type Draw,
  INK,
  PAPER,
  type Pen,
  SHEET_SIDE,
  SHEET_UNIT,
  wash,
  words,
} from './labelPen.ts';

/** Kept clear round a label, so the next one never bleeds in at a distance. */
const GUTTER = 3;

/** A corner of the sheet and what is drawn in it. */
interface Cell {
  readonly at: readonly [number, number];
  readonly size: readonly [number, number];
  readonly draw: Draw;
}

let pen: Pen | null = null;
let texture: CanvasTexture | null = null;
const wanted = new Map<string, Cell>();
let faced = false;

function paint({ at, size, draw }: Cell): void {
  if (pen === null) return;
  const [w, h] = [size[0] * SHEET_UNIT - GUTTER * 2, size[1] * SHEET_UNIT - GUTTER * 2];
  pen.save();
  pen.translate(at[0] * SHEET_UNIT + GUTTER, at[1] * SHEET_UNIT + GUTTER);
  pen.beginPath();
  pen.rect(-GUTTER, -GUTTER, w + GUTTER * 2, h + GUTTER * 2);
  pen.clip();
  draw(pen, w, h);
  pen.restore();
  if (texture !== null) texture.needsUpdate = true;
}

/** The sheet itself, for the one material that prints from it. */
export function goodsSheet(): CanvasTexture | null {
  if (texture !== null || typeof document === 'undefined') return texture;
  const page = document.createElement('canvas');
  page.width = SHEET_SIDE;
  page.height = SHEET_SIDE;
  pen = page.getContext('2d', { willReadFrequently: true });
  if (pen !== null) {
    /* Unpainted paper is white, so a label seen before its ink is plain, not black. */
    pen.fillStyle = '#ffffff';
    pen.fillRect(0, 0, SHEET_SIDE, SHEET_SIDE);
  }
  texture = new CanvasTexture(page);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Fits a shape's own 0 to 1 onto a corner of the sheet, and has it painted. */
function printed(key: string, cell: Cell, shape: BufferGeometry): BufferGeometry {
  const { at, size } = cell;
  const uv = shape.getAttribute('uv');
  const edge = GUTTER / SHEET_SIDE;
  const [x, y] = [(at[0] * SHEET_UNIT) / SHEET_SIDE, (at[1] * SHEET_UNIT) / SHEET_SIDE];
  const [w, h] = [(size[0] * SHEET_UNIT) / SHEET_SIDE, (size[1] * SHEET_UNIT) / SHEET_SIDE];
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(
      i,
      x + edge + uv.getX(i) * (w - edge * 2),
      1 - (y + edge + (1 - uv.getY(i)) * (h - edge * 2)),
    );
  }
  if (goodsSheet() !== null && !wanted.has(key)) {
    wanted.set(key, cell);
    paint(cell);
    if (!faced) {
      faced = true;
      /* Painted at once in whatever face is ready, and again in the real one. */
      void document.fonts.load('800 40px "Mona Sans"').then(() => {
        for (const one of wanted.values()) paint(one);
      });
    }
  }
  return shape;
}

/** Puts a label from the sheet on a shape. */
export const labelled = (id: LabelId, shape: BufferGeometry): BufferGeometry =>
  printed(id, ART[id], shape);

/**
 * Tickets are printed narrow, in the rows at the foot of the sheet, and come
 * out at their true two by one on the shelf: more of them fit that way.
 */
const TICKET_SIZE = [1.5, 1] as const;
const TICKET_SQUEEZE = TICKET_SIZE[0] / 2;
const TICKETS_ACROSS = Math.floor(SHEET_SIDE / SHEET_UNIT / TICKET_SIZE[0]);
/** Different things that can be priced in one session before the plain ticket is used. */
export const TICKETS = TICKETS_ACROSS * TICKET_ROWS;
const tickets = new Map<string, Cell>();

/**
 * A shelf-edge ticket for a thing: its price large, its name under it, both
 * from the catalogue. Each thing is given a place on the sheet the first
 * time a shelf asks; when the rows are full, later things share the plain
 * ticket, which says nothing wrong.
 */
export function ticketed(itemId: string, shape: BufferGeometry): BufferGeometry {
  const thing = buyable(itemId);
  let cell = tickets.get(itemId);
  if (cell === undefined && thing !== undefined && tickets.size < TICKETS) {
    const n = tickets.size;
    const row = SHEET_SIDE / SHEET_UNIT - TICKET_ROWS + Math.floor(n / TICKETS_ACROSS);
    cell = {
      at: [(n % TICKETS_ACROSS) * TICKET_SIZE[0], row],
      size: TICKET_SIZE,
      draw: (g, narrow, h) => {
        const w = narrow / TICKET_SQUEEZE;
        g.scale(TICKET_SQUEEZE, 1);
        wash(g, PAPER, 0, 0, w, h);
        words(g, formatCoins(thing.priceMinor), w / 2, h * 0.36, h * 0.6, INK, w * 0.92);
        words(g, thing.name, w / 2, h * 0.8, h * 0.26, INK, w * 0.94, 700);
      },
    };
    tickets.set(itemId, cell);
  }
  return cell === undefined ? labelled('ticket', shape) : printed(`ticket ${itemId}`, cell, shape);
}
