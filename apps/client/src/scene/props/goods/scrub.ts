/**
 * More of what is under the sink, and what leans beside it. Metres,
 * standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, type Corner, cut, dice, hoop, seated, set } from './form.ts';
import {
  around,
  bar,
  board,
  box,
  drum,
  folded,
  hugging,
  patch,
  stuck,
  turned,
  wire,
} from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { glass, gloss, type GoodsMaker, matte, type Piece } from './piece.ts';

/** A bottle under the sink: outline, label, cap. */
function bottle(
  fine: boolean,
  body: string,
  outline: readonly Corner[],
  label: readonly [LabelId, low: number, high: number, arc: number],
  how: { deep?: number; square?: number } = {},
): Piece[] {
  const section = { deep: 0.62, square: 2.8, ...how };
  return [
    gloss(body, seated(turned(fine, outline, { ...section, near: 22, far: 9 }), 0.2, 0.14)),
    hugging(fine, label[0], outline, label[1], label[2], label[3], T.paper, {
      ...section,
      near: 22,
      far: 9,
    }),
  ];
}

const cap = (fine: boolean, tone: string, r: number, tall: number, at: At): Piece =>
  gloss(tone, drum(fine, r, tall, 0.003, { near: 16, far: 6 }).translate(...at));

/** A handle moulded into the side of a big bottle. */
const loop = (fine: boolean, tone: string, x: number, low: number, high: number): Piece =>
  gloss(
    tone,
    wire(
      fine,
      [
        [x - 0.012, high, 0],
        [x + 0.024, high - 0.008, 0],
        [x + 0.026, low + 0.01, 0],
        [x - 0.008, low, 0],
      ],
      0.0085,
      12,
    ),
  );

const floorCleaner: GoodsMaker = (fine, [body = T.leaf, top = T.mustard]) => [
  ...bottle(
    fine,
    body,
    [
      [0, 0],
      [0.055, 0, 0.01],
      [0.057, 0.13, 0.03],
      [0.022, 0.2, 0.03],
      [0.021, 0.212],
      [0, 0.212],
    ],
    ['floors', 0.026, 0.122, 1.1],
  ),
  loop(fine, body, 0.046, 0.12, 0.196),
  cap(fine, top, 0.026, 0.034, [0, 0.206, 0]),
];

const glassCleaner: GoodsMaker = (fine, [liquid = T.sky, trim = T.tomato]) => {
  const head = cut(
    [
      [-0.058, 0.226],
      [-0.058, 0.206],
      [-0.02, 0.196],
      [0.02, 0.196],
      [0.036, 0.21],
      [0.032, 0.236],
      [-0.02, 0.24],
    ],
    0.03,
    0.008,
    fine,
  );
  return [
    glass(
      liquid,
      turned(
        fine,
        [
          [0, 0],
          [0.042, 0, 0.006],
          [0.042, 0.13, 0.02],
          [0.016, 0.17, 0.02],
          [0.016, 0.18],
          [0, 0.18],
        ],
        { near: 22 },
      ),
    ),
    gloss(
      liquid,
      turned(
        fine,
        [
          [0, 0.004],
          [0.038, 0.004, 0.005],
          [0.038, 0.112],
          [0, 0.112],
        ],
        { near: 20, ease: 1 },
      ),
    ),
    around(fine, 'glassClean', 0.0424, 0.024, 0.104, 1.9, T.paper),
    cap(fine, trim, 0.0195, 0.022, [0, 0.176, 0]),
    gloss(trim, head),
    gloss(T.white, box(fine, [0.014, 0.016, 0.018], 0.003, [-0.063, 0.217, 0])),
    gloss(
      T.white,
      cut(
        [
          [-0.026, 0.204],
          [-0.042, 0.17],
          [-0.036, 0.158],
          [-0.028, 0.164],
          [-0.014, 0.198],
        ],
        0.015,
        0.004,
        fine,
      ),
    ),
  ];
};

const softener: GoodsMaker = (fine, [body = T.blush, top = T.plum]) => [
  ...bottle(
    fine,
    body,
    [
      [0, 0],
      [0.046, 0, 0.012],
      [0.06, 0.06, 0.05],
      [0.036, 0.15, 0.05],
      [0.026, 0.188],
      [0, 0.188],
    ],
    ['softener', 0.026, 0.106, 1.0],
    { square: 2.2, deep: 0.66 },
  ),
  cap(fine, top, 0.031, 0.04, [0, 0.184, 0]),
];

const stainRemover: GoodsMaker = (fine, [body = T.white, top = T.tomato]) => [
  gloss(
    body,
    seated(
      turned(
        fine,
        [
          [0, 0],
          [0.054, 0, 0.006],
          [0.054, 0.12, 0.006],
          [0, 0.12],
        ],
        { near: 26 },
      ),
      0.12,
      0.14,
    ),
  ),
  gloss(
    top,
    turned(
      fine,
      [
        [0.057, 0.112],
        [0.057, 0.142, 0.006],
        [0, 0.146],
      ],
      { near: 26 },
    ),
  ),
  around(fine, 'stains', 0.054, 0.014, 0.102, 1.6, top),
  gloss(T.white, box(fine, [0.034, 0.006, 0.012], 0.002, [0, 0.147, 0])),
];

const toiletCleaner: GoodsMaker = (fine, [body = T.cobalt, top = T.tomato]) => {
  const hook = wire(
    fine,
    [
      [0, 0.15, 0],
      [0, 0.182, 0],
      [-0.012, 0.206, 0],
      [-0.034, 0.21, 0],
    ],
    0.0145,
    12,
  );
  return [
    ...bottle(
      fine,
      body,
      [
        [0, 0],
        [0.043, 0, 0.008],
        [0.045, 0.1, 0.03],
        [0.02, 0.152, 0.03],
        [0.018, 0.16],
        [0, 0.16],
      ],
      ['toilet', 0.02, 0.1, 1.3],
      { deep: 0.64 },
    ),
    gloss(body, hook),
    gloss(
      top,
      set(
        drum(fine, 0.0165, 0.03, 0.003, { near: 14, far: 6 }),
        [-0.03, 0.2095, 0],
        [0, 0, Math.PI / 2 + 0.12],
      ),
    ),
  ];
};

const drainUnblocker: GoodsMaker = (fine, [body = T.black, top = T.mustard]) => [
  ...bottle(
    fine,
    body,
    [
      [0, 0],
      [0.048, 0, 0.006],
      [0.048, 0.14, 0.012],
      [0.018, 0.158],
      [0.018, 0.17],
      [0, 0.17],
    ],
    ['drains', 0.036, 0.11, 1.5],
    { square: 4, deep: 0.8 },
  ),
  cap(fine, top, 0.023, 0.032, [0, 0.166, 0]),
];

const airFreshener: GoodsMaker = (fine, [body = T.leafLight, top = T.white]) => [
  gloss(T.steel, drum(fine, 0.031, 0.01, 0.003, { near: 20 })),
  gloss(
    body,
    turned(
      fine,
      [
        [0.03, 0.009],
        [0.03, 0.15, 0.012],
        [0.02, 0.166],
        [0, 0.166],
      ],
      { near: 22 },
    ),
  ),
  gloss(
    top,
    turned(
      fine,
      [
        [0.024, 0.16],
        [0.026, 0.19, 0.012],
        [0.014, 0.206, 0.008],
        [0, 0.208],
      ],
      { near: 18, far: 7 },
    ),
  ),
  gloss(T.black, box(fine, [0.009, 0.007, 0.004], 0.001, [0, 0.19, 0.0232])),
  around(fine, 'fresh', 0.0302, 0.044, 0.124, 2.5, T.paper),
];

const scourers: GoodsMaker = (fine, [pad = T.forest, second = T.brick]) => {
  const roll = dice(43);
  return [
    ...[pad, second, T.steel].map((tone, i) =>
      matte(
        tone,
        set(
          box(fine, [0.1, 0.02, 0.07], 0.007, [0, 0.01, 0]),
          [0, i * 0.02, 0],
          [0, (roll() - 0.5) * 0.2, 0],
        ),
      ),
    ),
    /* A nest of wire wool on top. */
    ...Array.from({ length: fine ? 5 : 2 }, (_, i) =>
      gloss(
        T.steel,
        set(
          hoop(0.022, 0.0044, 0, fine ? 14 : 6, 3),
          [0, 0.074 + (i % 2) * 0.004, 0],
          [i * 0.5, i * 1.1, i * 0.4],
        ),
      ),
    ),
    matte(T.paper, box(fine, [0.034, 0.0625, 0.078], 0.003, [-0.026, 0.0305, 0])),
    stuck('scrub', 0.032, 0.02, [-0.026, 0.032, 0.039], T.lemon),
  ];
};

/** A long handle from the floor to its top, with a hanging eye. */
const shaft = (fine: boolean, tone: string, from: At, to: At, end: string): Piece[] => [
  gloss(tone, bar(fine, from, to, 0.0085, 10)),
  gloss(
    end,
    bar(
      fine,
      [
        to[0] - (to[0] - from[0]) * 0.1,
        to[1] - (to[1] - from[1]) * 0.1,
        to[2] - (to[2] - from[2]) * 0.1,
      ],
      to,
      0.0105,
      10,
    ),
  ),
];

const mopBucket: GoodsMaker = (fine, [bucket = T.tomato, mop = T.white]) => {
  const n = fine ? 16 : 5;
  return [
    gloss(
      bucket,
      seated(
        turned(
          fine,
          [
            [0, 0],
            [0.085, 0, 0.006],
            [0.115, 0.19],
            [0.122, 0.194, 0.002],
            [0.12, 0.2, 0.002],
            [0.108, 0.19],
            [0.08, 0.012],
            [0, 0.012],
          ],
          { near: 28 },
        ),
        0.2,
        0.12,
      ),
    ),
    gloss(
      T.sky,
      turned(
        fine,
        [
          [0, 0.1],
          [0.0945, 0.1],
        ].reverse() as [number, number][],
        { near: 24, ease: 0 },
      ),
    ),
    gloss(
      T.steel,
      wire(
        fine,
        [
          [-0.118, 0.186, 0],
          [-0.12, 0.12, 0.07],
          [0, 0.06, 0.135],
          [0.12, 0.12, 0.07],
          [0.118, 0.186, 0],
        ],
        0.004,
        16,
      ),
    ),
    ...shaft(fine, T.oak, [0.03, 0.2, 0.0], [0.17, 0.74, -0.1], bucket),
    gloss(
      bucket,
      turned(
        fine,
        [
          [0, 0],
          [0.03, 0.002, 0.006],
          [0.016, 0.036],
          [0, 0.04],
        ],
        { near: 16, far: 7 },
      )
        .rotateZ(-0.24)
        .translate(0.022, 0.176, 0),
    ),
    ...Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      return matte(
        mop,
        wire(
          fine,
          [
            [0.024 + s * 0.012, 0.186, c * 0.012],
            [0.024 + s * 0.046, 0.15, c * 0.046],
            [0.02 + s * 0.052, 0.096, c * 0.052],
          ],
          0.0095,
          4,
        ),
      );
    }),
  ];
};

const broom: GoodsMaker = (fine, [head = T.tomato, bristle = T.mustard]) => {
  const n = fine ? 13 : 5;
  return [
    ...shaft(fine, T.oak, [0, 0.13, 0], [0, 0.8, 0], head),
    matte(head, box(fine, [0.27, 0.036, 0.05], 0.012, [0, 0.112, 0])),
    gloss(
      head,
      turned(
        fine,
        [
          [0.017, 0.126],
          [0.015, 0.156, 0.006],
          [0.009, 0.16],
        ],
        { near: 14, far: 6 },
      ),
    ),
    ...Array.from({ length: n }, (_, i) => {
      const x = -0.12 + (i * 0.24) / (n - 1);
      return matte(
        bristle,
        bar(fine, [x, 0.098, 0], [x * 1.12, 0, ((i % 3) - 1) * 0.006], 0.0125, 5, 0.0145).scale(
          1,
          1,
          1.5,
        ),
      );
    }),
  ];
};

const dustpan: GoodsMaker = (fine, [pan = T.teal, bristle = T.white]) => {
  const tray = cut(
    [
      [-0.11, 0],
      [0.11, 0],
      [0.1, 0.17],
      [0.06, 0.19],
      [-0.06, 0.19],
      [-0.1, 0.17],
    ],
    0.006,
    0.002,
    fine,
  );
  const lie = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.005, 0.1], [-Math.PI / 2 + 0.05, 0, 0]);
  return [
    gloss(pan, lie(tray)),
    ...[-1, 1].map((side) =>
      gloss(pan, box(fine, [0.007, 0.05, 0.16], 0.003, [side * 0.103, 0.027, 0.01])),
    ),
    gloss(pan, box(fine, [0.19, 0.062, 0.008], 0.004, [0, 0.036, -0.082])),
    gloss(
      pan,
      set(board(fine, [0.034, 0.13, 0.016], 0.013, 0.005), [0, 0.062, -0.14], [-1.2, 0, 0]),
    ),
    ...Array.from({ length: fine ? 9 : 4 }, (_, i) =>
      matte(
        bristle,
        bar(
          fine,
          [-0.068 + (i * 0.136) / (fine ? 8 : 3), 0.05, 0.03],
          [-0.07 + (i * 0.14) / (fine ? 8 : 3), 0.012, 0.034],
          0.009,
          5,
          0.0105,
        ),
      ),
    ),
    gloss(pan, box(fine, [0.16, 0.022, 0.034], 0.009, [0, 0.058, 0.03])),
    gloss(pan, board(fine, [0.13, 0.026, 0.02], 0.011, 0.006, [0.136, 0.062, 0.03])),
  ];
};

const pegs: GoodsMaker = (fine, [basket = T.rattan, tone = T.tomato, second = T.cobalt]) => {
  const roll = dice(53);
  const one = (at: At, turn: At, colour: string): Piece[] =>
    [-1, 1].map((side) =>
      gloss(
        colour,
        set(
          box(false, [0.0085, 0.06, 0.012], 0, [side * 0.0052, 0, 0]).rotateZ(side * 0.05),
          at,
          turn,
        ),
      ),
    );
  const tones = [tone, second, T.mustard, T.leafLight];
  return [
    matte(
      basket,
      seated(
        turned(
          fine,
          [
            [0, 0],
            [0.066, 0, 0.006],
            [0.08, 0.076],
            [0.083, 0.08, 0.002],
            [0.08, 0.084, 0.002],
            [0.076, 0.076],
          ],
          { near: 24 },
        ),
        0.08,
        0.14,
      ),
    ),
    ...[0.022, 0.046].map((y) =>
      matte(
        T.walnut,
        turned(
          fine,
          [
            [0.0665 + y * 0.18, y],
            [0.0675 + y * 0.18, y + 0.006],
          ],
          { near: 24, ease: 0 },
        ),
      ),
    ),
    matte(
      T.graphite,
      turned(
        fine,
        [
          [0.077, 0.06],
          [0, 0.06],
        ],
        { near: 16, ease: 0 },
      ),
    ),
    ...Array.from({ length: fine ? 11 : 5 }, (_, i) =>
      one(
        [(roll() - 0.5) * 0.1, 0.074 + roll() * 0.018, (roll() - 0.5) * 0.1],
        [roll() * 2.4, roll() * 3, 1 + roll()],
        tones[i % 4] ?? tone,
      ),
    ).flat(),
    ...[-0.03, 0.02].flatMap((x, i) => one([x, 0.104, 0.072], [0, 0.2, 0], tones[i] ?? tone)),
  ];
};

const rubbishBags: GoodsMaker = (fine, [bag = T.black, sleeve = T.mustard]) => [
  gloss(bag, bar(fine, [-0.12, 0.042, 0], [0.12, 0.042, 0], 0.042, 24)),
  ...[-1, 1].flatMap((side) =>
    [0.03, 0.014].map((r, i) =>
      gloss(
        i === 0 ? T.graphite : bag,
        bar(fine, [side * 0.12, 0.042, 0], [side * (0.1206 + i * 0.0006), 0.042, 0], r, 16),
      ),
    ),
  ),
  matte(sleeve, bar(fine, [-0.075, 0.042, 0], [0.075, 0.042, 0], 0.0432, 24)),
  stuck('bags', 0.12, 0.044, [0, 0.044, 0.0425], sleeve),
  gloss(bag, box(fine, [0.23, 0.003, 0.05], 0.001, [0, 0.0025, 0.05])),
];

const cloths: GoodsMaker = (fine, [first = T.sky, second = T.lemon, third = T.blush]) => [
  ...[first, second, third, first].flatMap((tone, i) =>
    folded(fine, [0.16, 0.021, 0.13], [0, i * 0.019, 0], ((i % 3) - 1) * 0.05).map((shape) =>
      matte(tone, shape),
    ),
  ),
  patch('dots', 0.14, 0.11, [0, 0.0795, -0.004], first),
  matte(T.paper, box(fine, [0.03, 0.082, 0.134], 0.006, [0.03, 0.04, 0])),
];

export const SCRUB = {
  'mop-and-bucket': mopBucket,
  'broom-stiff': broom,
  'dustpan-brush': dustpan,
  'scouring-pads': scourers,
  'floor-cleaner': floorCleaner,
  'glass-cleaner': glassCleaner,
  'fabric-softener': softener,
  'stain-remover': stainRemover,
  'clothes-pegs': pegs,
  'rubbish-bags': rubbishBags,
  'cleaning-cloths': cloths,
  'toilet-cleaner': toiletCleaner,
  'drain-unblocker': drainUnblocker,
  'air-freshener': airFreshener,
} as const;
