/**
 * A restaurant's light, painted: the warm pool each pendant throws on the
 * floor and on the table under it, the wash over the menu board, and the
 * dimness gathering up the walls into the ceiling, so a room reads lit by
 * its own lamps and not by the mall's even fill. All of it is cards in two
 * shared materials (`warmPool`, added; `dusk`, laid over), two triangles a
 * pool, no lights and no shadows to compute.
 */

import type { Fitter, Rgb } from '../fitKit.ts';
import type { Cols } from './cols.ts';

function scaled(colour: Rgb, by: number): Rgb {
  return [colour[0] * by, colour[1] * by, colour[2] * by];
}

/** The pool under a pendant hanging at `(u, d)`: wide and faint on the floor. */
export function floorPool(f: Fitter, c: Cols, u: number, d: number): void {
  f.flat('warmPool', u, 0.03, d, 2.4, 2.4, scaled(c.glow, 0.38));
}

/** The brighter, tighter pool on a table top at `y`. */
export function tablePool(f: Fitter, c: Cols, u: number, y: number, d: number): void {
  f.flat('warmPool', u, y + 0.006, d, 1.1, 1.1, scaled(c.glow, 0.5));
}

/** The wash of light over the menu board on the back wall, from the lamps over the counter. */
export function menuWash(f: Fitter, c: Cols, width: number, y: number): void {
  f.card('warmPool', 0, y, f.depth - 0.24, width + 1.2, 1.9, 0, -1, scaled(c.glow, 0.4));
}

/** Dimness gathering up all three walls into the ceiling, and under the ceiling's edge. */
export function dusk(f: Fitter, top: number): void {
  const band = 2.3;
  const y = top - band / 2;
  f.card('dusk', 0, y, f.depth - 0.2, f.w - 0.5, band, 0, -1);
  for (const s of [-1, 1])
    f.card('dusk', s * (f.w / 2 - 0.29), y, f.depth / 2 + 0.4, f.depth - 1.2, band, -s, 0);
}
