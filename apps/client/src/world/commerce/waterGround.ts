/** The ground the jets come out of: dark slabs under a skin of water, let into a wide stone edge. */

import type { BufferGeometry } from 'three';
import { PLAZA_WATER } from '@roomate/content';
import { boxAt, mergeTinted, type Tinted } from './tinted.ts';

const W = PLAZA_WATER;
/** Tops, metres: the stone a finger proud of the slabs, both over the lying snow. */
const STONE_TOP = 0.045;
const SLAB_TOP = 0.03;
const JOINT = 0.02;

export function waterStone(): BufferGeometry {
  const { halfX, halfZ, edge, stone } = W;
  const long = halfX * 2 + edge * 2;
  const pieces: Tinted[] = [];
  /* In lengths, as stone comes. */
  const lengths = (count: number, whole: number): readonly (readonly [number, number])[] =>
    Array.from({ length: count }, (_, i) => [
      -whole / 2 + ((i + 0.5) * whole) / count,
      whole / count - 0.012,
    ]);
  for (const side of [-1, 1] as const) {
    for (const [x, wide] of lengths(6, long))
      pieces.push([
        boxAt([wide, STONE_TOP, edge], [x, STONE_TOP / 2, side * (halfZ + edge / 2)]),
        stone,
      ]);
    for (const [z, deep] of lengths(4, halfZ * 2))
      pieces.push([
        boxAt([edge, STONE_TOP, deep], [side * (halfX + edge / 2), STONE_TOP / 2, z]),
        stone,
      ]);
  }
  return mergeTinted(pieces);
}

export function wetSlabs(): BufferGeometry {
  const { halfX, halfZ, slab, joint, pitch } = W;
  const pieces: Tinted[] = [
    [boxAt([halfX * 2, SLAB_TOP - 0.004, halfZ * 2], [0, (SLAB_TOP - 0.004) / 2, 0]), joint],
  ];
  const columns = Math.round((halfX * 2) / pitch);
  const rows = Math.round((halfZ * 2) / pitch);
  const [w, d] = [(halfX * 2) / columns, (halfZ * 2) / rows];
  for (let c = 0; c < columns; c += 1)
    for (let r = 0; r < rows; r += 1)
      pieces.push([
        boxAt(
          [w - JOINT, SLAB_TOP, d - JOINT],
          [-halfX + (c + 0.5) * w, SLAB_TOP / 2, -halfZ + (r + 0.5) * d],
        ),
        slab,
      ]);
  return mergeTinted(pieces);
}
