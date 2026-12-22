/**
 * The rest of the home shelf: light, cloth, the bathroom's fittings and the
 * things that stand in a hall. Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import {
  type At,
  cut,
  dice,
  flat,
  hoop,
  pushed,
  rod,
  seated,
  set,
  sheet,
  spun,
  toned,
} from './form.ts';
import { bar, board, box, drum, folded, laid, patch, stuck, turned, wire } from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { glow, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** A bulb standing on its cap, `r` at its widest. */
export function bulb(fine: boolean, r: number, at: At): Piece[] {
  return [
    glow(
      T.bulb,
      turned(
        fine,
        [
          [r * 0.45, r * 0.9],
          [r * 0.6, r * 1.2, r * 0.3],
          [r, r * 1.9, r * 0.6],
          [r * 0.7, r * 2.8, r * 0.6],
          [0, r * 3],
        ],
        { near: 18, far: 7, ease: 3 },
      ).translate(...at),
    ),
    gloss(T.brass, drum(fine, r * 0.46, r * 0.95, r * 0.1, { near: 14, far: 6 }).translate(...at)),
  ];
}

const paperLantern: GoodsMaker = (fine, [paper = T.white, wood = T.black]) => {
  const n = fine ? 7 : 3;
  const r = 0.13;
  /* Ribbed: every hoop holds the paper out and it falls in between. */
  const rows = Array.from({ length: n * 2 + 1 }, (_, i): [number, number] => {
    const a = (i / (n * 2)) * Math.PI * 0.84 + Math.PI * 0.08;
    return [Math.sin(a) * r * (i % 2 === 0 ? 1 : 0.965), 0.012 + r - Math.cos(a) * r];
  });
  return [
    /* Lit from inside: brightest between the ribs, and dimmer towards the foot. */
    glow(
      paper,
      toned(spun(rows, fine ? 26 : 12), (p) => {
        const out = Math.hypot(p.x, p.z);
        const whole = Math.sqrt(Math.max(0, r * r - (p.y - 0.012 - r) ** 2));
        return (out > whole * 0.985 ? 0.8 : 1) * (0.84 + (0.16 * p.y) / (r * 2));
      }),
    ),
    gloss(wood, hoop(0.034, 0.0035, 0.016, fine ? 20 : 8, 4)),
    gloss(wood, hoop(0.034, 0.0035, 0.268, fine ? 20 : 8, 4)),
    matte(
      wood,
      wire(
        fine,
        [
          [-0.034, 0.268, 0],
          [0, 0.272, 0],
          [0.004, 0.3, 0],
          [0.03, 0.31, 0.01],
          [0.05, 0.28, 0.03],
        ],
        0.0028,
        10,
      ),
    ),
  ];
};

const stringLights: GoodsMaker = (fine, [flex = T.forest]) => {
  const n = fine ? 13 : 6;
  const spots = Array.from({ length: n }, (_, i): At => {
    const a = i * 1.18;
    return [
      Math.sin(a) * (0.05 + i * 0.0035),
      0.014 + (i % 3) * 0.012,
      Math.cos(a) * (0.05 + i * 0.0035),
    ];
  });
  return [
    matte(flex, rod(spots, 0.0028, n * (fine ? 4 : 2), fine ? 6 : 3)),
    ...spots.flatMap(([x, y, z], i): Piece[] => [
      glow(
        i % 4 === 1 ? '#ffc46a' : T.bulb,
        turned(
          fine,
          [
            [0, 0],
            [0.009, 0.006, 0.004],
            [0.006, 0.02, 0.004],
            [0, 0.023],
          ],
          { near: 8, far: 4, ease: 1 },
        ).translate(x + (x / Math.hypot(x, z)) * 0.0065, y, z + (z / Math.hypot(x, z)) * 0.0065),
      ),
    ]),
    gloss(T.white, box(fine, [0.034, 0.028, 0.026], 0.005, [0.13, 0.014, 0.03])),
    matte(
      flex,
      wire(
        fine,
        [spots[n - 1] ?? [0, 0, 0], [0.09, 0.006, 0.06], [0.118, 0.012, 0.034]],
        0.0028,
        6,
      ),
    ),
  ];
};

const warmBulbs: GoodsMaker = (fine, [card = T.mustard]) => [
  ...[-0.05, 0.05].flatMap((x) => bulb(fine, 0.032, [x, 0.03, 0])),
  matte(card, box(fine, [0.21, 0.052, 0.08], 0.004, [0, 0.026, 0])),
  matte(card, board(fine, [0.21, 0.15, 0.004], 0.004, 0.001, [0, 0.075, -0.038])),
  stuck('memory', 0.08, 0.04, [0, 0.026, 0.04], card),
];

const poster: GoodsMaker = (fine, [tape = T.sky]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.12, 0, 0]);
  const curl = sheet(fine ? 5 : 2, fine ? 5 : 2, (u, v) => {
    const lift = Math.max(0, u + v - 1.55) * 0.09;
    return [(u - 0.5) * 0.3, v * 0.4, 0.008 + lift];
  });
  return [
    matte(T.card, lean(board(fine, [0.29, 0.39, 0.006], 0.003, 0.001, [0, 0.195, 0]))),
    print('poster', lean(curl), T.white),
    ...(
      [
        [-0.14, 0.39, 0.8],
        [-0.14, 0.012, -0.8],
        [0.14, 0.012, 0.8],
      ] as const
    ).map(([x, y, turn]) =>
      matte(
        tape,
        lean(box(false, [0.046, 0.016, 0.001], 0, [0, 0, 0]).rotateZ(turn).translate(x, y, 0.01)),
      ),
    ),
  ];
};

/** A throw or a blanket folded in three, its fringe out at the front. */
function blanket(
  fine: boolean,
  cloth: string,
  stripe: string,
  fringe: boolean,
  label: LabelId,
): Piece[] {
  const [w, d] = [0.32, 0.22];
  const layers = [0, 0.05].flatMap((lift, i) =>
    folded(fine, [w - i * 0.012, 0.054, d], [0, lift, 0], i * 0.03),
  );
  const strands = fringe
    ? Array.from({ length: fine ? 16 : 5 }, (_, i) => {
        const x = -w / 2 + 0.02 + (i * (w - 0.04)) / (fine ? 15 : 4);
        return matte(
          stripe,
          bar(
            false,
            [x, 0.052, d / 2 - 0.002],
            [x + ((i % 3) - 1) * 0.004, 0.014, d / 2 + 0.012],
            0.0046,
            5,
            0.0034,
          ),
        );
      })
    : [];
  return [
    ...layers.map((shape) => matte(cloth, shape)),
    ...[-0.09, -0.06, 0.09].map((x) =>
      matte(stripe, box(fine, [0.012, 0.055, d + 0.002], 0.012, [x, 0.0775, 0.001])),
    ),
    patch(label, w - 0.09, d - 0.05, [0.012, 0.1052, -0.012], cloth, 0.03),
    ...strands,
  ];
}

const throwBlanket: GoodsMaker = (fine, [cloth = T.brick, stripe = T.cream]) =>
  blanket(fine, cloth, stripe, true, 'gingham');

/** Cloth hanging in folds from a rail: `gather` is how deep each fold is. */
export function hung(
  fine: boolean,
  w: number,
  h: number,
  folds: number,
  gather: number,
  at: At,
): BufferGeometry[] {
  const face = (side: 1 | -1): BufferGeometry =>
    sheet(fine ? folds * 6 : folds * 2, fine ? 3 : 1, (u, v) => [
      at[0] + side * (u - 0.5) * w * (0.94 + 0.06 * (1 - v)),
      at[1] + v * h,
      at[2] +
        side * 0.002 +
        Math.sin(u * folds * Math.PI * 2 * side) * gather * (1 - 0.35 * v) * side * side,
    ]);
  return [face(1), face(-1)];
}

const curtains: GoodsMaker = (fine, [cloth = T.forest, rail = T.brass]) => [
  gloss(rail, bar(fine, [-0.2, 0.386, 0], [0.2, 0.386, 0], 0.0075, 10)),
  ...[-0.2, 0.2].map((x) =>
    gloss(
      rail,
      turned(
        fine,
        [
          [0, 0],
          [0.016, 0.01, 0.008],
          [0, 0.03],
        ],
        { near: 14, far: 6 },
      )
        .rotateZ(x > 0 ? -Math.PI / 2 : Math.PI / 2)
        .translate(x, 0.386, 0),
    ),
  ),
  ...[-0.095, 0.095].flatMap((x) =>
    hung(fine, 0.17, 0.36, 5, 0.014, [x, 0.02, 0]).map((shape) => matte(cloth, shape)),
  ),
  ...[-0.095, 0.095].map((x) => matte(rail, box(fine, [0.13, 0.014, 0.04], 0.006, [x, 0.15, 0]))),
  ...[-0.2, 0.2].flatMap((x) => [
    matte(T.oak, bar(fine, [x * 0.94, 0.012, 0], [x * 0.94, 0.38, 0], 0.007, 7)),
    matte(T.oak, box(fine, [0.03, 0.014, 0.12], 0.005, [x * 0.94, 0.007, 0])),
  ]),
];

const blackoutBlind: GoodsMaker = (fine, [cloth = T.ink, trim = T.steel]) => [
  matte(cloth, bar(fine, [-0.15, 0.21, 0], [0.15, 0.21, 0], 0.026, 16)),
  matte(cloth, box(fine, [0.3, 0.17, 0.004], 0.001, [0, 0.12, 0.024])),
  gloss(trim, bar(fine, [-0.155, 0.034, 0.024], [0.155, 0.034, 0.024], 0.0085, 10)),
  ...[-0.158, 0.158].map((x) =>
    gloss(trim, box(fine, [0.012, 0.23, 0.066], 0.005, [x, 0.125, 0.004])),
  ),
  matte(trim, box(fine, [0.33, 0.012, 0.09], 0.004, [0, 0.006, 0.004])),
  gloss(T.white, bar(fine, [0.134, 0.196, 0.026], [0.134, 0.08, 0.031], 0.002, 5)),
  gloss(
    trim,
    turned(
      fine,
      [
        [0, 0],
        [0.007, 0.006, 0.004],
        [0.003, 0.02],
        [0, 0.02],
      ],
      { near: 10, far: 5 },
    ).translate(0.134, 0.062, 0.031),
  ),
];

/** One old apple. */
export const apple = (fine: boolean, at: At, tone: string): Piece[] => [
  gloss(
    tone,
    turned(
      fine,
      [
        [0, 0.006],
        [0.018, 0, 0.008],
        [0.034, 0.03, 0.02],
        [0.024, 0.058, 0.014],
        [0.005, 0.052, 0.006],
        [0, 0.048],
      ],
      { near: 16, far: 6, ease: 2 },
    ).translate(...at),
  ),
  matte(
    T.walnut,
    bar(fine, [at[0], at[1] + 0.046, at[2]], [at[0] + 0.005, at[1] + 0.07, at[2]], 0.002, 5),
  ),
];

const fruitBowl: GoodsMaker = (fine, [glaze = T.cobalt, inside = T.cream]) => [
  gloss(
    glaze,
    seated(
      turned(
        fine,
        [
          [0, 0],
          [0.045, 0, 0.004],
          [0.05, 0.012],
          [0.11, 0.06, 0.05],
          [0.125, 0.092],
          [0.122, 0.095],
        ],
        { near: 26, ease: 3 },
      ),
      0.095,
      0.12,
    ),
  ),
  gloss(
    inside,
    turned(
      fine,
      [
        [0.122, 0.095],
        [0.118, 0.09],
        [0.1, 0.055, 0.04],
        [0.04, 0.018, 0.02],
        [0, 0.017],
      ],
      { near: 26, ease: 2 },
    ),
  ),
  ...apple(fine, [-0.03, 0.026, 0.01], T.tomato),
  gloss(
    T.brass,
    set(hoop(0.018, 0.0022, 0, fine ? 16 : 7, 4), [0.045, 0.035, 0.028], [0.35, 0, 0.3]),
  ),
  gloss(
    T.steel,
    set(box(fine, [0.01, 0.003, 0.05], 0.001, [0, 0, 0]), [0.056, 0.032, 0.002], [0.05, 0.7, 0.45]),
  ),
  gloss(
    T.steel,
    set(
      box(fine, [0.01, 0.003, 0.05], 0.001, [0, 0, 0]),
      [0.036, 0.024, -0.008],
      [0.1, -0.3, 0.15],
    ),
  ),
];

const coatHooks: GoodsMaker = (fine, [wood = T.walnut, metal = T.brass]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.16, 0, 0]);
  return [
    matte(wood, lean(board(fine, [0.36, 0.09, 0.018], 0.008, 0.004, [0, 0.1, 0]))),
    ...[-0.129, -0.043, 0.043, 0.129].flatMap((x): Piece[] => [
      gloss(
        metal,
        lean(
          wire(
            fine,
            [
              [x, 0.118, 0.01],
              [x, 0.122, 0.036],
              [x, 0.142, 0.05],
            ],
            0.0055,
            8,
          ),
        ),
      ),
      gloss(
        metal,
        lean(
          wire(
            fine,
            [
              [x, 0.09, 0.01],
              [x, 0.072, 0.03],
              [x, 0.076, 0.052],
              [x, 0.096, 0.056],
            ],
            0.0055,
            10,
          ),
        ),
      ),
      gloss(metal, lean(box(fine, [0.018, 0.05, 0.004], 0.002, [x, 0.103, 0.011]))),
    ]),
    matte(
      T.card,
      set(box(false, [0.1, 0.13, 0.004], 0, [0, -0.065, 0]), [0, 0.13, -0.034], [0.2, 0, 0]),
    ),
    matte(T.card, lean(box(false, [0.2, 0.055, 0.006], 0, [0, 0.03, -0.004]))),
  ];
};

const bin: GoodsMaker = (fine, [body = T.mustard, liner = T.white]) => {
  const roll = dice(9);
  const paper = (at: At, r: number): Piece =>
    matte(
      liner,
      pushed(
        turned(
          fine,
          [
            [0, 0],
            [r, r * 0.6, r * 0.4],
            [r * 0.8, r * 1.5, r * 0.4],
            [0, r * 1.9],
          ],
          { near: 9, far: 5, ease: 1 },
        ),
        (p) => {
          const k = 0.86 + roll() * 0.24;
          p.x *= k;
          p.z *= k;
        },
      ).translate(...at),
    );
  return [
    gloss(
      body,
      seated(
        turned(
          fine,
          [
            [0, 0],
            [0.082, 0, 0.006],
            [0.11, 0.25],
            [0.113, 0.253, 0.002],
            [0.11, 0.257, 0.002],
            [0.106, 0.25],
          ],
          { near: 28 },
        ),
        0.26,
        0.12,
      ),
    ),
    matte(
      T.graphite,
      turned(
        fine,
        [
          [0.106, 0.25],
          [0.1, 0.19],
          [0, 0.19],
        ],
        { near: 28, ease: 0 },
      ),
    ),
    paper([-0.03, 0.18, 0.01], 0.034),
    paper([0.04, 0.186, 0.02], 0.03),
    paper([0.005, 0.2, -0.04], 0.03),
    matte(T.tomato, box(fine, [0.05, 0.07, 0.03], 0.004, [0.012, 0.225, -0.01]).rotateZ(0.0)),
  ];
};

const bathroomSet: GoodsMaker = (fine, [glaze = T.teal, metal = T.brass]) => [
  gloss(
    glaze,
    turned(
      fine,
      [
        [0, 0],
        [0.034, 0, 0.005],
        [0.036, 0.1, 0.012],
        [0.014, 0.122],
        [0, 0.122],
      ],
      { near: 22 },
    ).translate(-0.075, 0, 0),
  ),
  gloss(metal, bar(fine, [-0.075, 0.12, 0], [-0.075, 0.148, 0], 0.006, 8)),
  gloss(
    metal,
    wire(
      fine,
      [
        [-0.075, 0.146, 0],
        [-0.066, 0.156, 0.012],
        [-0.066, 0.152, 0.036],
      ],
      0.0052,
      8,
    ),
  ),
  gloss(
    glaze,
    turned(
      fine,
      [
        [0, 0],
        [0.032, 0, 0.005],
        [0.035, 0.09],
        [0.033, 0.092],
        [0.03, 0.088],
        [0.028, 0.012],
        [0, 0.012],
      ],
      { near: 22 },
    ).translate(0.012, 0, -0.012),
  ),
  gloss(
    glaze,
    turned(
      fine,
      [
        [0, 0],
        [0.046, 0, 0.004],
        [0.05, 0.014],
        [0.046, 0.016],
        [0.04, 0.008],
        [0, 0.007],
      ],
      { deep: 0.72, near: 24 },
    ).translate(0.09, 0, 0.012),
  ),
  gloss(
    T.blush,
    turned(
      fine,
      [
        [0, 0],
        [0.03, 0, 0.006],
        [0.028, 0.018, 0.008],
        [0, 0.02],
      ],
      { deep: 0.62, square: 3 },
    ).translate(0.09, 0.008, 0.012),
  ),
  ...[-0.12, 0.16].map((lean, i) =>
    gloss(
      i === 0 ? T.white : T.tomato,
      set(bar(fine, [0, 0, 0], [0, 0.15, 0], 0.0048, 7), [0.012, 0.014, -0.012], [0.05, 0, lean]),
    ),
  ),
];

const showerCurtain: GoodsMaker = (fine, [cloth = T.sky, rail = T.steel]) => {
  const w = 0.3;
  const face = sheet(fine ? 36 : 12, fine ? 2 : 1, (u, v) => [
    (u - 0.5) * w,
    0.02 + v * 0.34,
    Math.sin(u * 7 * Math.PI * 2) * 0.013,
  ]);
  const behind = sheet(fine ? 36 : 12, fine ? 2 : 1, (u, v) => [
    (0.5 - u) * w,
    0.02 + v * 0.34,
    Math.sin((1 - u) * 7 * Math.PI * 2) * 0.013 - 0.002,
  ]);
  return [
    gloss(rail, bar(fine, [-0.18, 0.385, 0], [0.18, 0.385, 0], 0.0075, 10)),
    print('dots', face, cloth),
    matte(cloth, behind),
    ...Array.from({ length: fine ? 7 : 3 }, (_, i) =>
      gloss(
        rail,
        set(
          hoop(0.014, 0.0022, 0, fine ? 12 : 6, 3),
          [-0.128 + (i * 0.256) / (fine ? 6 : 2), 0.374, 0],
          [Math.PI / 2, 0, Math.PI / 2],
        ),
      ),
    ),
    ...[-0.17, 0.17].flatMap((x) => [
      gloss(rail, bar(fine, [x, 0.012, 0], [x, 0.38, 0], 0.006, 7)),
      gloss(rail, box(fine, [0.03, 0.014, 0.12], 0.005, [x, 0.007, 0])),
    ]),
  ];
};

const bathMat: GoodsMaker = (fine, [cloth = T.cobalt, stripe = T.white]) => {
  /* Rolled, with its end lying out. */
  const roll = (x: number): BufferGeometry => bar(fine, [-x, 0.05, 0], [x, 0.05, 0], 0.05, 20);
  const n = fine ? 9 : 3;
  return [
    matte(cloth, roll(0.15)),
    ...[-1, 1].flatMap((side) =>
      (fine ? [0.036, 0.022, 0.009] : [0.036]).map((r, i) =>
        matte(
          i % 2 === 0 ? stripe : cloth,
          set(
            drum(fine, r, 0.002, 0, { near: 18, far: 8 }),
            [side * 0.15 + (side > 0 ? 0.0024 + i * 0.0012 : -0.0012 - i * 0.0012), 0.05, 0],
            [0, 0, Math.PI / 2],
          ),
        ),
      ),
    ),
    matte(cloth, box(fine, [0.3, 0.014, 0.12], 0.005, [0, 0.007, 0.05])),
    ...Array.from({ length: n }, (_, i) =>
      matte(
        cloth,
        bar(
          false,
          [-0.14 + (i * 0.28) / (n - 1), 0.007, 0.106],
          [-0.14 + (i * 0.28) / (n - 1), 0.004, 0.13],
          0.005,
          5,
        ),
      ),
    ),
    matte(stripe, box(fine, [0.3, 0.0152, 0.012], 0.002, [0, 0.0072, 0.084])),
    matte(stripe, bar(fine, [-0.017, 0.05, 0], [0.017, 0.05, 0], 0.0512, 20)),
  ];
};

const ironingBoard: GoodsMaker = (fine, [cloth = T.sky, legs = T.steel]) => {
  const top = cut(
    [
      [-0.42, -0.12],
      [0.2, -0.125],
      [0.36, -0.08],
      [0.43, 0],
      [0.36, 0.08],
      [0.2, 0.125],
      [-0.42, 0.12],
    ],
    0.024,
    0.009,
    fine,
  );
  return [
    matte(cloth, laid(top, 0.56)),
    print(
      'stripes',
      flat(0.6, 0.2, [0, 0, 0])
        .rotateX(-Math.PI / 2)
        .translate(-0.1, 0.5725, 0),
      cloth,
    ),
    ...[-0.07, 0.07].flatMap((z) => [
      gloss(legs, bar(fine, [-0.3, 0.012, z], [0.2, 0.545, z * 0.8], 0.009, 8)),
      gloss(legs, bar(fine, [0.3, 0.012, z], [-0.22, 0.545, z * 0.8], 0.009, 8)),
    ]),
    ...[-0.3, 0.3].map((x) =>
      gloss(legs, bar(fine, [x, 0.012, -0.12], [x, 0.012, 0.12], 0.0105, 8)),
    ),
    ...[-0.12, 0.12].flatMap((z) =>
      [-0.3, 0.3].map((x) =>
        matte(T.black, bar(fine, [x, 0.012, z * 0.92], [x, 0.012, z * 1.05], 0.0125, 8)),
      ),
    ),
    gloss(legs, box(fine, [0.12, 0.008, 0.18], 0.004, [-0.47, 0.556, 0])),
  ];
};

const dryingRack: GoodsMaker = (fine, [frame = T.white, sock = T.tomato, cloth = T.cobalt]) => {
  const y = 0.46;
  const bars = fine ? 7 : 4;
  const one = (x: number, tone: string): Piece[] => [
    matte(tone, box(fine, [0.034, 0.1, 0.016], 0.007, [x, y - 0.044, 0.186])),
    matte(tone, box(fine, [0.034, 0.03, 0.055], 0.01, [x, y - 0.1, 0.204])),
  ];
  return [
    ...[-0.34, 0.34].flatMap((x) => [
      gloss(frame, bar(fine, [x, 0.01, -0.17], [x, y, 0.17], 0.0075, 7)),
      gloss(frame, bar(fine, [x, 0.01, 0.17], [x, y, -0.17], 0.0075, 7)),
      gloss(frame, bar(fine, [x, y, -0.19], [x, y, 0.19], 0.0075, 7)),
    ]),
    ...Array.from({ length: bars }, (_, i) =>
      gloss(
        frame,
        bar(
          fine,
          [-0.34, y, -0.18 + (i * 0.36) / (bars - 1)],
          [0.34, y, -0.18 + (i * 0.36) / (bars - 1)],
          0.0045,
          6,
        ),
      ),
    ),
    ...[-0.17, 0.17].map((z) =>
      gloss(frame, bar(fine, [-0.34, 0.03, z * 0.96], [0.34, 0.03, z * 0.96], 0.005, 6)),
    ),
    matte(cloth, box(fine, [0.22, 0.21, 0.009], 0.004, [-0.16, y - 0.1, 0.068])),
    matte(cloth, box(fine, [0.22, 0.16, 0.009], 0.004, [-0.16, y - 0.076, 0.052])),
    matte(cloth, box(fine, [0.22, 0.009, 0.024], 0.004, [-0.16, y + 0.007, 0.06])),
    ...one(0.08, sock),
    ...one(0.16, T.mustard),
  ];
};

const doorStop: GoodsMaker = (fine, [body = T.tomato]) => [
  matte(
    body,
    cut(
      [
        [-0.08, 0],
        [0.08, 0],
        [0.08, 0.062],
        [0.07, 0.068],
        [-0.076, 0.012],
      ],
      0.06,
      0.008,
      fine,
    ),
  ),
  gloss(
    T.black,
    wire(
      fine,
      [
        [0.066, 0.056, 0],
        [0.09, 0.09, 0],
        [0.066, 0.11, 0],
        [0.048, 0.086, 0],
        [0.058, 0.058, 0],
      ],
      0.0042,
      14,
    ),
  ),
  ...(fine
    ? [-0.03, 0, 0.03].map((x) =>
        matte(T.black, box(false, [0.006, 0.003, 0.056], 0, [x, 0.0012, 0])),
      )
    : []),
  stuck('stay', 0.056, 0.028, [0.04, 0.026, 0.03], T.paper),
];

const floorLamp: GoodsMaker = (fine, [metal = T.black, shade = T.cream, trim = T.brass]) => [
  gloss(
    metal,
    turned(
      fine,
      [
        [0, 0],
        [0.12, 0, 0.006],
        [0.116, 0.016, 0.008],
        [0.014, 0.024, 0.01],
        [0, 0.024],
      ],
      { near: 30 },
    ),
  ),
  gloss(metal, bar(fine, [0, 0.02, 0], [0, 0.78, 0], 0.0085, 10)),
  ...(fine
    ? [gloss(trim, drum(true, 0.014, 0.05, 0.004, { near: 14 }).translate(0, 0.42, 0))]
    : []),
  ...bulb(fine, 0.026, [0, 0.78, 0]),
  matte(
    shade,
    turned(
      fine,
      [
        [0.15, 0.74],
        [0.105, 0.94],
      ],
      { near: 32, far: 10, ease: 0 },
    ),
  ),
  matte(
    T.white,
    turned(
      fine,
      [
        [0.1035, 0.94],
        [0.1485, 0.74],
      ],
      { near: 32, far: 10, ease: 0 },
    ),
  ),
  /* The bar the shade sits on, over the bulb. */
  gloss(trim, bar(fine, [-0.122, 0.86, 0], [0.122, 0.86, 0], 0.0026, 5)),
  gloss(trim, hoop(0.1502, 0.0022, 0.741, fine ? 30 : 9, 3)),
  ...(fine ? [gloss(trim, hoop(0.1052, 0.0022, 0.939, 30, 3))] : []),
  gloss(
    trim,
    wire(
      fine,
      [
        [0.05, 0.86, 0],
        [0.05, 0.75, 0.001],
        [0.05, 0.66, 0],
      ],
      0.0016,
      3,
    ),
  ),
  gloss(
    trim,
    turned(
      fine,
      [
        [0, 0],
        [0.006, 0.006, 0.004],
        [0, 0.014],
      ],
      { near: 8, far: 5 },
    ).translate(0.05, 0.648, 0),
  ),
];

export const HOUSE = {
  'paper-lantern': paperLantern,
  'string-lights': stringLights,
  'warm-bulb-pack': warmBulbs,
  'wall-poster-art': poster,
  'throw-blanket': throwBlanket,
  'curtains-pair': curtains,
  'blackout-blind': blackoutBlind,
  'fruit-bowl': fruitBowl,
  'coat-hooks': coatHooks,
  'wastepaper-bin': bin,
  'bathroom-set': bathroomSet,
  'shower-curtain': showerCurtain,
  'bath-mat': bathMat,
  'ironing-board': ironingBoard,
  'drying-rack': dryingRack,
  'door-stop': doorStop,
  'floor-lamp': floorLamp,
} as const;
