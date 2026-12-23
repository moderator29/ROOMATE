/**
 * Soft goods: things with stuffing in them and things that are folded.
 * Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, pillow, pushed, rod, seam, seated, set, sheet } from './form.ts';
import { type GoodsMaker, matte, type Piece } from './piece.ts';

function cushionAt(
  fine: boolean,
  side: number,
  cloth: string,
  piping: string,
  at: At,
  turn: At,
): Piece[] {
  /* It has stood on its edge a while: fat at the foot, its top corners fallen in. */
  const slump = (shape: BufferGeometry): BufferGeometry =>
    pushed(shape, (p) => {
      const up = p.y / side + 0.5;
      const out = Math.abs(p.x / side) * 2;
      p.z *= 1.3 - 0.5 * up;
      p.y -= side * 0.07 * up * out * out;
      p.x *= 1 + 0.05 * (1 - up);
    });
  const move = (shape: BufferGeometry): BufferGeometry =>
    set(slump(shape).translate(0, side / 2, 0), at, turn);
  const skins = pillow(side, side, side * 0.52, fine).map((skin) => matte(cloth, move(skin)));
  if (!fine) return skins;
  const edge = rod(seam(side, side, 6), 0.0042, 40, 5, true);
  return [...skins, matte(piping, move(edge))];
}

/** Two cushions, one leaning on the other, piped in the other's colour. */
export const cushions: GoodsMaker = (fine, [first = T.terracotta, second = T.cream]) => [
  ...cushionAt(fine, 0.33, first, second, [-0.07, 0.004, -0.03], [-0.2, 0.25, 0]),
  ...cushionAt(fine, 0.3, second, first, [0.1, 0.003, 0.055], [-0.3, -0.3, 0.05]),
];

/** Three bath towels folded and stacked, a woven band across each fold. */
export const towels: GoodsMaker = (fine, [cloth = T.white, band = T.sand]) => {
  const [w, h, d] = [0.26, 0.05, 0.18];
  const one = (lift: number, shift: number, turn: number): Piece[] => {
    /* Folded once: two thicknesses you can count at the sides, one round fold at the front. */
    const ply = h / 2;
    const leaves = [-1, 1].map((side) =>
      block([w, ply, d - ply], ply * 0.42, [0, (side * ply) / 2, -ply / 2], fine, 2),
    );
    const roll = sheet(1, fine ? 8 : 3, (u, v) => {
      const a = (v - 0.5) * Math.PI;
      return [(u - 0.5) * (w - ply * 0.5), Math.sin(a) * ply, d / 2 - ply + Math.cos(a) * ply];
    });
    const fold = [...leaves, roll];
    /* The band is woven in: a strip standing just proud of the pile. */
    const strip = sheet(1, fine ? 8 : 2, (u, v) => {
      const a = (v - 0.5) * Math.PI;
      const r = ply + 0.0012;
      return [(u - 0.5) * 0.03 + w * 0.26, Math.sin(a) * r, d / 2 - ply + Math.cos(a) * r];
    });
    const place = (shape: BufferGeometry): BufferGeometry =>
      set(shape, [shift, lift + h / 2, 0], [0, turn, 0]);
    return [...fold.map((part) => matte(cloth, place(part))), matte(band, place(strip))];
  };
  const pile = [...one(0, 0, 0), ...one(h * 0.96, 0.006, 0.05), ...one(h * 1.92, -0.004, -0.04)];
  const first = pile[0];
  if (first !== undefined) seated(first.shape, h * 3, 0.12);
  return pile;
};
