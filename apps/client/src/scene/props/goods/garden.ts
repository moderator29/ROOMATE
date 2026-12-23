/**
 * More of what grows, and what it grows in, on and out of. Metres, standing
 * on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import {
  type At,
  dice,
  leaf,
  pillow,
  pushed,
  rod,
  run,
  seated,
  set,
  sheet,
  toned,
} from './form.ts';
import { around, bar, box, turned, wire } from './kit.ts';
import { gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** A pot with a rolled lip and soil just under it. */
function potted(
  fine: boolean,
  r: number,
  tall: number,
  glaze: string,
  at: At = [0, 0, 0],
  near = 24,
): Piece[] {
  return [
    gloss(
      glaze,
      seated(
        turned(
          fine,
          [
            [0, 0],
            [r * 0.72, 0, r * 0.06],
            [r * 0.96, tall * 0.84],
            [r, tall * 0.85],
            [r, tall, 0.003],
            [r * 0.93, tall, 0.003],
            [r * 0.9, tall * 0.88],
          ],
          { near, far: 7 },
        ),
        tall,
        0.14,
      ).translate(...at),
    ),
    matte(
      T.soil,
      turned(
        fine,
        [
          [r * 0.92, tall * 0.89],
          [r * 0.5, tall * 0.92],
          [0, tall * 0.94],
        ],
        { near: 14, far: 6, ease: 0 },
      ).translate(...at),
    ),
  ];
}

/** One leaf set down on its stem, darker at the root. */
const blade = (
  fine: boolean,
  tone: string,
  long: number,
  wide: number,
  droop: number,
  at: At,
  turn: At,
  rows = 4,
): Piece[] =>
  leaf(long, wide, droop, fine, 0.24, rows).map((shape) =>
    matte(
      tone,
      set(
        toned(shape, (p) => 0.7 + 0.3 * Math.min(1, p.y / (long * 0.6))),
        at,
        turn,
      ),
    ),
  );

/** A hanging plant: a pot in a net of cord and stems that trail well past it. */
const hangingPlant: GoodsMaker = (fine, [glaze = T.white, cord = T.oat]) => {
  const roll = dice(19);
  const y = 0.17;
  const vines = fine ? 6 : 3;
  const out: Piece[] = [...potted(fine, 0.066, 0.086, glaze, [0, y, 0], 18)];
  for (let i = 0; i < (fine ? 3 : 2); i += 1) {
    const a = (i / (fine ? 3 : 2)) * Math.PI * 2;
    out.push(
      matte(
        cord,
        wire(
          fine,
          [
            [0, y - 0.004, 0],
            [Math.sin(a) * 0.064, y + 0.02, Math.cos(a) * 0.064],
            [Math.sin(a) * 0.071, y + 0.09, Math.cos(a) * 0.071],
            [0, y + 0.23, 0],
          ],
          0.0024,
          9,
        ),
      ),
    );
  }
  out.push(
    gloss(
      T.brass,
      wire(
        fine,
        [
          [0, y + 0.225, 0],
          [0.012, y + 0.24, 0],
          [0, y + 0.256, 0],
          [-0.01, y + 0.246, 0],
        ],
        0.0026,
        8,
      ),
    ),
  );
  for (let i = 0; i < vines; i += 1) {
    const a = (i / vines) * Math.PI * 2 + roll() * 0.5;
    const drop = 0.1 + roll() * 0.1;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    out.push(
      matte(
        T.leafDark,
        wire(
          fine,
          [
            [s * 0.03, y + 0.08, c * 0.03],
            [s * 0.078, y + 0.092, c * 0.078],
            [s * 0.094, y + 0.02, c * 0.094],
            [s * 0.092, y + 0.09 - drop - 0.06, c * 0.092],
          ],
          0.0018,
          fine ? 6 : 2,
        ),
      ),
    );
    const count = fine ? 7 : 2;
    for (let k = 0; k < count; k += 1) {
      const t = k / (count - 1);
      out.push(
        ...blade(
          fine,
          k % 3 === 0 ? T.leafLight : T.leaf,
          fine ? 0.036 : 0.075,
          fine ? 0.03 : 0.058,
          0.5,
          [
            s * (0.07 + 0.025 * Math.min(1, t * 2)),
            y + 0.09 - t * (drop + 0.05),
            c * (0.07 + 0.025 * Math.min(1, t * 2)),
          ],
          [1.9, a + (k % 2 === 0 ? 0.7 : -0.7), 0],
          2,
        ),
      );
    }
  }
  return out;
};

const floweringPlant: GoodsMaker = (fine, [glaze = T.cobalt, petal = T.tomato]) => {
  const out: Piece[] = potted(fine, 0.066, 0.09, glaze, [0, 0, 0], 22);
  const n = fine ? 8 : 3;
  for (let i = 0; i < n; i += 1)
    out.push(
      ...blade(
        fine,
        i % 2 === 0 ? T.leaf : T.leafDark,
        0.09,
        0.058,
        0.6,
        [0, 0.08, 0],
        [0.7 + (i % 3) * 0.18, (i / n) * Math.PI * 2, 0],
      ),
    );
  const heads: readonly At[] = [
    [0, 0.24, 0],
    [0.05, 0.2, 0.03],
    [-0.052, 0.21, 0.018],
    [0.012, 0.19, 0.058],
    [-0.02, 0.2, -0.05],
  ];
  for (const [x, y, z] of fine ? heads : heads.slice(0, 2)) {
    out.push(
      matte(
        T.leafDark,
        wire(
          fine,
          [
            [0, 0.08, 0],
            [x * 0.5, y * 0.7, z * 0.5],
            [x, y, z],
          ],
          0.0026,
          4,
        ),
      ),
    );
    const petals = fine ? 5 : 3;
    for (let k = 0; k < petals; k += 1)
      out.push(
        matte(
          petal,
          set(
            turned(
              fine,
              [
                [0, 0],
                [0.012, 0.016, 0.008],
                [0, 0.032],
              ],
              { deep: 0.34, near: 7, far: 4, ease: 1 },
            ),
            [x, y, z],
            [1.15, (k / petals) * Math.PI * 2, 0],
          ),
        ),
      );
    out.push(
      matte(
        T.lemon,
        turned(
          fine,
          [
            [0.007, 0],
            [0.006, 0.007, 0.003],
            [0, 0.009],
          ],
          { near: 8, far: 4 },
        ).translate(x, y + 0.002, z),
      ),
    );
  }
  return out;
};

const bonsai: GoodsMaker = (fine, [glaze = T.ink]) => {
  const cloud = (at: At, r: number, tone: string): Piece =>
    matte(
      tone,
      toned(
        pushed(
          turned(
            fine,
            [
              [0, 0],
              [r, r * 0.12, r * 0.12],
              [r * 0.86, r * 0.42, r * 0.3],
              [0, r * 0.62],
            ],
            { near: 14, far: 6, ease: 3 },
          ),
          (p) => {
            const k = 1 + 0.09 * Math.sin(p.x * 210) * Math.cos(p.z * 190);
            p.x *= k;
            p.z *= k;
            p.y *= 1 + 0.12 * Math.sin(p.x * 160 + p.z * 140);
          },
        ),
        (p) => 0.66 + 0.34 * Math.min(1, p.y / (r * 0.5)),
      ).translate(...at),
    );
  return [
    gloss(
      glaze,
      turned(
        fine,
        [
          [0, 0.008],
          [0.076, 0.008, 0.006],
          [0.09, 0.05],
          [0.094, 0.052, 0.002],
          [0.088, 0.056],
          [0.084, 0.05],
        ],
        { deep: 0.64, square: 4, near: 24, far: 10 },
      ),
    ),
    ...[-0.056, 0.056].map((x) =>
      gloss(glaze, box(fine, [0.024, 0.012, 0.07], 0.003, [x, 0.006, 0])),
    ),
    matte(
      T.leafDark,
      turned(
        fine,
        [
          [0.085, 0.05],
          [0.04, 0.06],
          [0, 0.063],
        ],
        { deep: 0.64, square: 4, near: 18, ease: 0 },
      ),
    ),
    matte(
      T.walnut,
      wire(
        fine,
        [
          [0.012, 0.05, 0],
          [0.034, 0.09, 0.004],
          [0.006, 0.13, 0],
          [-0.034, 0.16, 0],
          [-0.012, 0.21, 0],
        ],
        0.0105,
        16,
      ),
    ),
    matte(
      T.walnut,
      wire(
        fine,
        [
          [0.022, 0.112, 0],
          [0.06, 0.138, 0.01],
          [0.084, 0.142, 0.012],
        ],
        0.006,
        6,
      ),
    ),
    matte(
      T.walnut,
      wire(
        fine,
        [
          [-0.03, 0.156, 0],
          [-0.062, 0.17, 0.01],
          [-0.08, 0.17, 0.01],
        ],
        0.005,
        5,
      ),
    ),
    ...(fine
      ? [
          matte(
            T.walnut,
            wire(
              true,
              [
                [-0.014, 0.146, 0],
                [0.008, 0.166, 0.018],
                [0.02, 0.176, 0.034],
              ],
              0.004,
              4,
            ),
          ),
        ]
      : []),
    cloud([0.082, 0.138, 0.01], 0.05, T.leaf),
    cloud([-0.076, 0.168, 0.008], 0.045, T.leaf),
    cloud([-0.006, 0.206, 0], 0.064, T.leafDark),
    ...(fine ? [cloud([0.02, 0.17, 0.034], 0.03, T.leafLight)] : []),
    matte(
      T.stone,
      turned(
        fine,
        [
          [0, 0],
          [0.016, 0.004, 0.005],
          [0, 0.016],
        ],
        { near: 7, far: 4 },
      ).translate(-0.044, 0.056, 0.02),
    ),
  ];
};

const palm: GoodsMaker = (fine, [basket = T.rattan, band = T.black]) => {
  const roll = dice(29);
  const out: Piece[] = [
    ...potted(fine, 0.12, 0.19, basket, [0, 0, 0], 16),
    ...(fine
      ? [0.04, 0.075, 0.11].map((y) =>
          matte(
            band,
            turned(
              true,
              [
                [0.094 + y * 0.15, y],
                [0.0955 + y * 0.152, y + 0.007],
              ],
              { near: 24, ease: 0 },
            ),
          ),
        )
      : []),
  ];
  const stems = 4;
  for (let i = 0; i < stems; i += 1) {
    const a = (i / stems) * Math.PI * 2 + 0.4;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const tall = 0.66 + roll() * 0.24;
    const reach = 0.14 + roll() * 0.1;
    const path: At[] = [
      [s * 0.02, 0.17, c * 0.02],
      [s * 0.04, 0.17 + tall * 0.55, c * 0.04],
      [s * reach, 0.17 + tall * 0.92, c * reach],
      [s * reach * 1.9, 0.17 + tall * 0.94, c * reach * 1.9],
    ];
    out.push(matte(T.leafDark, rod(path, 0.006, fine ? 8 : 3, fine ? 4 : 3)));
    const stalk = run(path);
    /* Across the shop, one broad pair near the tip of each stem and nothing lower. */
    const pairs = fine ? 6 : 1;
    for (let k = 0; k < pairs; k += 1) {
      const t = fine ? 0.42 + (0.58 * k) / (pairs - 1) : 0.62;
      const { x, y, z } = stalk.getPointAt(t);
      for (const side of [-1, 1])
        out.push(
          ...blade(
            fine,
            k % 3 === 0 ? T.leafLight : T.leaf,
            fine ? 0.2 * (1.15 - t * 0.5) : 0.34,
            fine ? 0.036 : 0.13,
            0.9,
            [x, y, z],
            [0.95, a + side * 0.95, 0],
            3,
          ),
        );
    }
  }
  return out;
};

const potSet: GoodsMaker = (fine, [first = T.brick, second = T.cobalt, third = T.mustard]) => {
  const pot = (r: number, tall: number, tone: string, at: At): Piece[] => [
    gloss(
      tone,
      seated(
        turned(
          fine,
          [
            [0, 0],
            [r * 0.72, 0, 0.004],
            [r * 0.95, tall * 0.76],
            [r, tall * 0.77],
            [r, tall, 0.003],
            [r * 0.93, tall, 0.003],
            [r * 0.7, 0.01],
            [0, 0.01],
          ],
          { near: 24, far: 7 },
        ),
        tall,
        0.14,
      ).translate(...at),
    ),
    gloss(
      T.white,
      turned(
        fine,
        [
          [r * 0.803, tall * 0.28],
          [r * 0.862, tall * 0.42],
        ],
        { near: 24, far: 7, ease: 0 },
      )
        .translate(...at)
        .scale(1.004, 1, 1.004),
    ),
  ];
  return [
    ...pot(0.076, 0.14, first, [-0.075, 0, -0.02]),
    ...pot(0.058, 0.105, second, [0.066, 0, 0.012]),
    ...pot(0.04, 0.072, third, [0.0, 0, 0.082]),
  ];
};

const soil: GoodsMaker = (fine, [bag = T.forest, trim = T.mustard]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0.142, 0], [-0.07, 0, 0]);
  const skins = pillow(0.25, 0.3, 0.13, fine);
  return [
    ...skins.map((skin) =>
      gloss(
        bag,
        lean(
          pushed(skin, (p) => {
            p.z *= 1.12 - p.y * 1.6;
          }),
        ),
      ),
    ),
    /* The label lies on the bag's own face, wherever the soil has pushed it. */
    print(
      'soilBag',
      lean(
        sheet(fine ? 8 : 3, fine ? 8 : 3, (u, v) => {
          const [a, b] = [(u * 2 - 1) * 0.7, (v * 2 - 1) * 0.56 - 0.06];
          const fill = ((1 - a * a) * (1 - b * b)) ** 0.55;
          const draw = 1 - 0.07 * a * a * b * b - 0.035 * (a * a + b * b);
          const y = b * 0.15 * draw;
          return [a * 0.125 * draw, y, fill * 0.065 * (1.12 - y * 1.6) + (fine ? 0.0022 : 0.006)];
        }),
      ),
      trim,
    ),
    gloss(trim, lean(box(fine, [0.225, 0.014, 0.012], 0.004, [0, 0.143, 0]))),
    matte(
      T.soil,
      turned(
        fine,
        [
          [0, 0],
          [0.034, 0.001, 0.004],
          [0.012, 0.014, 0.006],
          [0, 0.016],
        ],
        { near: 9, far: 5 },
      ).translate(0.1, 0, 0.09),
    ),
  ];
};

const plantFood: GoodsMaker = (fine, [bottle = T.leaf, cap = T.mustard]) => [
  gloss(
    bottle,
    seated(
      turned(
        fine,
        [
          [0, 0],
          [0.036, 0, 0.006],
          [0.038, 0.12, 0.02],
          [0.016, 0.146],
          [0.015, 0.16],
          [0, 0.16],
        ],
        { near: 22 },
      ),
      0.16,
      0.12,
    ),
  ),
  gloss(
    cap,
    turned(
      fine,
      [
        [0.019, 0.154],
        [0.019, 0.176, 0.003],
        [0.007, 0.182],
        [0.004, 0.206],
        [0, 0.207],
      ],
      { near: 16, far: 6 },
    ),
  ),
  around(fine, 'grow', 0.0378, 0.024, 0.104, 2.1, T.paper),
];

const windowBox: GoodsMaker = (fine, [paint = T.teal, petal = T.tomato, second = T.lemon]) => {
  const roll = dice(37);
  const out: Piece[] = [
    matte(paint, box(fine, [0.42, 0.1, 0.12], 0.008, [0, 0.05, 0])),
    matte(paint, box(fine, [0.44, 0.016, 0.136], 0.005, [0, 0.1, 0])),
    matte(T.soil, box(false, [0.4, 0.006, 0.1], 0, [0, 0.107, 0])),
    ...(fine
      ? [-0.13, 0, 0.13].map((x) =>
          /* Sunk panels, a shade of the box itself. */ matte(
            paint,
            toned(box(false, [0.1, 0.054, 0.002], 0, [x, 0.048, 0.0605]), () => 0.72),
          ),
        )
      : []),
  ];
  const clumps = fine ? 7 : 3;
  for (let i = 0; i < clumps; i += 1) {
    const x = -0.17 + (i * 0.34) / (clumps - 1);
    const z = (roll() - 0.5) * 0.04;
    for (let k = 0; k < (fine ? 4 : 2); k += 1)
      out.push(
        ...blade(
          fine,
          k % 2 === 0 ? T.leaf : T.leafLight,
          0.085 + roll() * 0.03,
          0.03,
          0.7,
          [x, 0.104, z],
          [0.35 + roll() * 0.5, k * 1.7 + roll(), 0],
          2,
        ),
      );
    const y = 0.17 + roll() * 0.03;
    out.push(matte(T.leafDark, bar(false, [x, 0.105, z], [x, y, z + 0.012], 0.002, 4)));
    out.push(
      matte(
        i % 2 === 0 ? petal : second,
        turned(
          fine,
          [
            [0, 0],
            [0.024, 0.008, 0.006],
            [0.02, 0.016, 0.005],
            [0, 0.011],
          ],
          { near: 9, far: 5, ease: 1 },
        )
          .rotateX(0.5)
          .translate(x, y, z + 0.012),
      ),
    );
  }
  return out;
};

export const GARDEN = {
  'tall-palm': palm,
  'hanging-plant': hangingPlant,
  'flowering-plant': floweringPlant,
  'bonsai-tree': bonsai,
  'plant-pot-set': potSet,
  'potting-soil': soil,
  'plant-food': plantFood,
  'window-box': windowBox,
} as const;
