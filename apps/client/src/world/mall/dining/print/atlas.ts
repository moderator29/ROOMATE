/**
 * The dining print atlas: one canvas the restaurants' writing and pictures
 * are painted into, so a menu board reads as real dishes and prices and a
 * frame on the wall holds a real picture, not a coloured square.
 *
 * A builder asks for a cell by key with its size in pixels and a painter;
 * the first ask packs it on a shelf and paints it, later asks for the same
 * key get the same cell. The cells' UVs never move, so the mall's merged
 * geometry can be rebuilt (a new hour) without repainting.
 *
 * Without a document (the tests) nothing is painted, but the packing is the
 * same, so the geometry is too.
 */

import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import type { UvRect } from '../../fitKit.ts';

/** The atlas side, in pixels. */
export const PRINT_ATLAS_SIZE = 2048;
/** Space round every cell, so a mipmap never bleeds a neighbour into it. */
const GUTTER = 4;

export type Painter = (context: CanvasRenderingContext2D, width: number, height: number) => void;

export class PrintAtlas {
  readonly texture: CanvasTexture;
  private readonly context: CanvasRenderingContext2D | null;
  private readonly cells = new Map<string, UvRect>();
  /** Open shelves: a row of cells of about one height, filled left to right. */
  private readonly shelves: { readonly y: number; readonly height: number; x: number }[] = [];
  private bottom = 0;
  private full = false;

  constructor(readonly size: number) {
    const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
    if (canvas !== null) {
      canvas.width = size;
      canvas.height = size;
    }
    this.context = canvas?.getContext('2d') ?? null;
    this.texture = new CanvasTexture(canvas ?? undefined);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.texture.minFilter = LinearMipmapLinearFilter;
  }

  /** The cell for `key`, packed and painted on first ask. A full atlas hands back its blank corner. */
  cell(key: string, width: number, height: number, paint: Painter): UvRect {
    const known = this.cells.get(key);
    if (known !== undefined) return known;
    const w = Math.min(this.size - GUTTER * 2, Math.max(1, Math.round(width)));
    const h = Math.min(this.size - GUTTER * 2, Math.max(1, Math.round(height)));
    const span = w + GUTTER * 2;
    const tall = h + GUTTER * 2;
    /* The first shelf it fits that is not much taller than it, or a new shelf under the rest. */
    let shelf = this.shelves.find(
      (open) => open.height >= tall && open.height <= tall * 1.35 + 8 && open.x + span <= this.size,
    );
    if (shelf === undefined) {
      if (this.bottom + tall > this.size) {
        this.full = true;
        return [0, 0, 0, 0];
      }
      shelf = { y: this.bottom, height: tall, x: 0 };
      this.shelves.push(shelf);
      this.bottom += tall;
    }
    const px = shelf.x + GUTTER;
    const py = shelf.y + GUTTER;
    shelf.x += span;
    const rect: UvRect = [
      px / this.size,
      1 - (py + h) / this.size,
      (px + w) / this.size,
      1 - py / this.size,
    ];
    this.cells.set(key, rect);
    const context = this.context;
    if (context !== null) {
      context.save();
      context.translate(px, py);
      context.beginPath();
      context.rect(0, 0, w, h);
      context.clip();
      paint(context, w, h);
      context.restore();
      this.texture.needsUpdate = true;
    }
    return rect;
  }

  /** Whether a cell was ever refused for want of room: the tests hold this false. */
  overflowed(): boolean {
    return this.full;
  }

  /** The share of the atlas's rows taken. */
  used(): number {
    return this.bottom / this.size;
  }
}

let shared: PrintAtlas | null = null;

/** The one dining print atlas, made on first ask. */
export function diningPrint(): PrintAtlas {
  shared ??= new PrintAtlas(PRINT_ATLAS_SIZE);
  return shared;
}

/** What the atlas holds on the GPU, with mipmaps. */
export function diningPrintBytes(): number {
  return PRINT_ATLAS_SIZE * PRINT_ATLAS_SIZE * 4 * (4 / 3);
}
