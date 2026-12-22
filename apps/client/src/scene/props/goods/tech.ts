/**
 * What plugs in and makes a noise. Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { block, eased, flat, PROUD, rod, roundel, seated, set, spun } from './form.ts';
import { type GoodsMaker, gloss, matte, print } from './piece.ts';

/** A small speaker lying on its side: cloth round the middle, a cap at each end. */
export const speaker: GoodsMaker = (fine, [cloth = T.charcoal, trim = T.black]) => {
  const a = fine ? 24 : 8;
  const [r, long] = [0.04, 0.17];
  /* Turned upright, then laid over to the right. */
  const lay = (shape: BufferGeometry): BufferGeometry =>
    shape.rotateZ(-Math.PI / 2).translate(-long / 2, r, 0);
  const end = 0.024;
  const cap = (far: boolean): BufferGeometry =>
    spun(
      eased(
        far
          ? [
              [r, long - end],
              [r, long - end * 0.45, 0.012],
              [r * 0.62, long, 0.004],
              [0, long],
            ]
          : [
              [0, 0],
              [r * 0.62, 0, 0.004],
              [r, end * 0.55, 0.012],
              [r, end],
            ],
        fine ? 3 : 0,
      ),
      a,
    );
  const sleeve = spun(
    [
      [r + 0.0008, end],
      [r + 0.0008, long - end],
    ],
    a,
  );
  const dome = (y: number, out: 1 | -1): BufferGeometry =>
    spun(
      out === -1
        ? [
            [0, y - 0.003],
            [r * 0.56, y],
          ]
        : [
            [r * 0.56, y],
            [0, y + 0.003],
          ],
      fine ? 14 : 6,
    );
  const keys = [-0.022, 0, 0.022].map((x) =>
    block([0.012, 0.003, 0.012], 0.0015, [x, r * 2 + 0.0015, 0], fine, 1),
  );
  const loop = rod(
    [
      [long / 2 - 0.006, r + 0.012, 0],
      [long / 2 + 0.02, r + 0.02, 0],
      [long / 2 + 0.03, r, 0],
      [long / 2 + 0.02, r - 0.02, 0],
      [long / 2 - 0.006, r - 0.012, 0],
    ],
    0.0035,
    fine ? 10 : 3,
    4,
  );
  return [
    gloss(trim, lay(cap(false))),
    gloss(trim, lay(cap(true))),
    print('weave', lay(sleeve), cloth),
    gloss(cloth, lay(dome(0.0005, -1))),
    gloss(cloth, lay(dome(long - 0.0005, 1))),
    ...keys.map((key) => matte(trim, key)),
    matte(trim, loop),
  ];
};

/** A kitchen radio: a round grille, a tuning scale, two knobs, a handle and an aerial. */
export const radio: GoodsMaker = (fine, [body = T.cream, wood = T.oak]) => {
  const [w, h, d] = [0.24, 0.14, 0.085];
  const shell = block([w, h, d], 0.02, [0, h / 2 + 0.006, 0], fine, 3);
  const panel = block(
    [w - 0.03, h - 0.03, 0.004],
    0.008,
    [0, h / 2 + 0.006, d / 2 - 0.001],
    fine,
    1,
  );
  const z = d / 2 + 0.001 + PROUD;
  const grille = roundel(0.044, fine ? 28 : 10, [-0.052, h / 2 + 0.006, z]);
  const ring = set(
    spun(
      [
        [0.044, 0],
        [0.048, 0],
        [0.048, 0.003],
        [0.045, 0.004],
      ],
      fine ? 28 : 10,
    ),
    [-0.052, h / 2 + 0.006, d / 2],
    [Math.PI / 2, 0, 0],
  );
  const scale = flat(0.092, 0.023, [0.052, h / 2 + 0.034, z]);
  const knob = (x: number): BufferGeometry =>
    set(
      spun(
        eased(
          [
            [0, 0],
            [0.014, 0, 0.002],
            [0.0125, 0.012, 0.003],
            [0, 0.0125],
          ],
          fine ? 1 : 0,
        ),
        fine ? 14 : 6,
      ),
      [x, h / 2 - 0.018, d / 2],
      [Math.PI / 2, 0, 0],
    );
  const feet = [-1, 1].map((side) =>
    block([0.03, 0.008, d * 0.7], 0.003, [side * (w / 2 - 0.04), 0.004, 0], fine, 1),
  );
  const handle = rod(
    [
      [-0.07, h + 0.004, 0],
      [-0.06, h + 0.03, 0],
      [0.06, h + 0.03, 0],
      [0.07, h + 0.004, 0],
    ],
    0.005,
    fine ? 12 : 4,
    fine ? 5 : 3,
  );
  const aerial = rod(
    [
      [w / 2 - 0.02, h, -d / 2 + 0.012],
      [w / 2 + 0.03, h + 0.15, -d / 2 + 0.012],
    ],
    0.0018,
    1,
    4,
  );
  return [
    gloss(body, seated(shell, h, 0.1)),
    matte(wood, panel),
    print('weave', grille, T.charcoal),
    gloss(T.steel, ring),
    print('dial', scale),
    gloss(T.steel, knob(0.03)),
    gloss(T.steel, knob(0.074)),
    ...feet.map((foot) => matte(T.charcoal, foot)),
    gloss(wood, handle),
    gloss(T.steel, aerial),
  ];
};
