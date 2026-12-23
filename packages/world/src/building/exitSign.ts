/**
 * The way out, over a fire door: a green lit sign with a raccoon running for
 * it, tail out behind. Everybody who lives here is a raccoon, and so is the
 * figure on the sign. Drawn in squares, each run of them one flat piece in
 * the lamp's own finish, so it needs no picture and no new material.
 */

import type { FinishId } from '@roomate/content';
import type { Face, PartSink } from './sink.js';

/** Running to the right: ears, a masked face, two pairs of legs, and a ringed tail. */
export const RUNNING_RACCOON = [
  '....................##..##....',
  '.###................########..',
  '.####.##............##....###.',
  '..###.###.#..........########.',
  '...##.###.##.###########......',
  '.......##.##############......',
  '............#############.##..',
  '...........####......####..##.',
  '.........####..........###....',
  '........##...............##...',
] as const;

const GREEN: FinishId = 'exit-green';
const LIT: FinishId = 'lamp';
/** The figure stands this far off the green, metres. */
const PROUD_M = 0.004;

/** The sign on a face, from `a0` to `a1` along it and `y0` to `y1` up; the figure only where it can be made out. */
export function exitSign(
  sink: PartSink,
  face: Face,
  [a0, a1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  b: number,
  figure: boolean,
): void {
  sink.faceQuad(face, GREEN, a0, a1, y0, y1, b);
  if (!figure) return;
  const across = (a1 - a0) / RUNNING_RACCOON[0].length;
  const up = (y1 - y0) / RUNNING_RACCOON.length;
  RUNNING_RACCOON.forEach((row, r) => {
    for (const run of row.matchAll(/#+/g))
      sink.faceQuad(
        face,
        LIT,
        a0 + run.index * across,
        a0 + (run.index + run[0].length) * across,
        y1 - (r + 1) * up,
        y1 - r * up,
        b + PROUD_M,
      );
  });
}
