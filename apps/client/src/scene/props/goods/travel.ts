/**
 * The travel shelf: cases, bags, and the small things sold beside a gate.
 * Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { mask } from './bedding.ts';
import { type At, block, cut, flat, hoop, pillow, pushed, seated, set, sheet } from './form.ts';
import { around, bar, board, box, drum, laid, patch, stuck, turned, wire } from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { glass, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** A hard case on wheels, `tall` to its lid, its handle up. */
function wheeled(
  fine: boolean,
  w: number,
  tall: number,
  d: number,
  shell: string,
  trim: string,
  label: LabelId,
): Piece[] {
  const ribs = fine ? 5 : 3;
  const y = 0.034 + tall / 2;
  return [
    gloss(shell, seated(block([w, tall, d], 0.028, [0, y, 0], fine), tall, 0.12)),
    ...Array.from({ length: ribs }, (_, i) =>
      gloss(
        shell,
        box(fine, [w * 0.05, tall * 0.8, d + 0.012], 0.006, [
          -w * 0.34 + (i * w * 0.68) / (ribs - 1),
          y,
          0,
        ]),
      ),
    ),
    matte(trim, box(fine, [w + 0.003, tall + 0.003, 0.008], 0.004, [0, y, 0])),
    ...[-1, 1].flatMap((side) =>
      [-1, 1].map((front) =>
        gloss(
          T.black,
          set(
            drum(fine, 0.019, 0.016, 0.004, { near: 14, far: 6 }),
            [side * (w / 2 - 0.036) + 0.008, 0.019, front * (d / 2 - 0.028)],
            [0, 0, Math.PI / 2],
          ),
        ),
      ),
    ),
    ...[-1, 1].map((side) =>
      gloss(
        T.steel,
        bar(
          fine,
          [side * w * 0.2, 0.03 + tall, -d * 0.24],
          [side * w * 0.2, 0.03 + tall * 1.32, -d * 0.24],
          0.0055,
          7,
        ),
      ),
    ),
    gloss(
      trim,
      bar(
        fine,
        [-w * 0.24, 0.03 + tall * 1.33, -d * 0.24],
        [w * 0.24, 0.03 + tall * 1.33, -d * 0.24],
        0.011,
        10,
      ),
    ),
    gloss(
      trim,
      wire(
        fine,
        [
          [-0.04, 0.036 + tall, 0.01],
          [-0.034, 0.058 + tall, 0.01],
          [0.034, 0.058 + tall, 0.01],
          [0.04, 0.036 + tall, 0.01],
        ],
        0.0075,
        10,
      ),
    ),
    ...stickers(fine, w, y, d, label),
  ];
}

/** Where it has been. */
const stickers = (_fine: boolean, w: number, y: number, d: number, label: LabelId): Piece[] => [
  print(
    label,
    set(flat(w * 0.3, w * 0.2, [0, 0, 0]), [-w * 0.17, y + 0.05, d / 2 + 0.0072], [0, 0, 0.16]),
    T.white,
  ),
  print(
    'face',
    set(flat(w * 0.2, w * 0.2, [0, 0, 0]), [w * 0.19, y - 0.05, d / 2 + 0.0072], [0, 0, -0.14]),
    T.lemon,
  ),
];

const cabinCase: GoodsMaker = (fine, [shell = T.teal, trim = T.black]) =>
  wheeled(fine, 0.26, 0.32, 0.15, shell, trim, 'cardBeach');
const largeCase: GoodsMaker = (fine, [shell = T.brick, trim = T.black]) =>
  wheeled(fine, 0.36, 0.46, 0.2, shell, trim, 'cardCity');

const duffel: GoodsMaker = (fine, [cloth = T.cobalt, strap = T.walnut]) => {
  const long = 0.4;
  return [
    matte(
      cloth,
      seated(
        pushed(bar(fine, [-long / 2, 0.1, 0], [long / 2, 0.1, 0], 0.1, 26), (p) => {
          if (p.y < 0.02) p.y = Math.max(0, p.y * 0.4);
          p.y *= 1 - 0.06 * Math.cos((p.x / long) * Math.PI);
        }),
        0.2,
        0.14,
      ),
    ),
    ...[-1, 1].map((side) =>
      gloss(
        strap,
        bar(fine, [side * long * 0.5, 0.1, 0], [side * (long * 0.5 + 0.003), 0.1, 0], 0.075, 22),
      ),
    ),
    ...[-0.09, 0.09].map((x) =>
      matte(strap, bar(fine, [x - 0.011, 0.098, 0], [x + 0.011, 0.098, 0], 0.1025, 24)),
    ),
    ...[-1, 1].map((side) =>
      matte(
        strap,
        wire(
          fine,
          [
            [-0.09, 0.16, side * 0.07],
            [-0.07, 0.226, side * 0.036],
            [0.07, 0.226, side * 0.036],
            [0.09, 0.16, side * 0.07],
          ],
          0.0085,
          14,
        ),
      ),
    ),
    matte(T.black, box(fine, [0.3, 0.005, 0.012], 0.002, [0, 0.192, 0])),
    gloss(T.brass, box(fine, [0.006, 0.004, 0.028], 0.001, [0.13, 0.194, 0.014])),
    ...tagAt(fine, [0.13, 0.11, 0.1], T.mustard),
  ];
};

/** A luggage tag on its loop, hanging at `at`. */
function tagAt(fine: boolean, at: At, tone: string): Piece[] {
  return [
    matte(
      tone,
      set(
        board(fine, [0.036, 0.058, 0.005], 0.007, 0.0015),
        [at[0], at[1] - 0.03, at[2]],
        [0, 0, 0.12],
      ),
    ),
    print(
      'mine',
      set(flat(0.026, 0.013, [0, 0, 0.0035]), [at[0], at[1] - 0.034, at[2]], [0, 0, 0.12]),
      T.paper,
    ),
    matte(
      tone,
      wire(
        fine,
        [
          [at[0] - 0.004, at[1] - 0.004, at[2]],
          [at[0] - 0.006, at[1] + 0.024, at[2] - 0.01],
        ],
        0.002,
        2,
      ),
    ),
  ];
}

const rucksack: GoodsMaker = (fine, [cloth = T.forest, trim = T.mustard]) => [
  matte(cloth, seated(block([0.25, 0.34, 0.14], 0.045, [0, 0.17, 0], fine), 0.34, 0.14)),
  matte(cloth, block([0.2, 0.16, 0.06], 0.026, [0, 0.11, 0.084], fine, 1)),
  matte(trim, box(fine, [0.17, 0.007, 0.01], 0.002, [0, 0.16, 0.112])),
  matte(cloth, block([0.24, 0.07, 0.17], 0.032, [0, 0.35, 0.008], fine, 1)),
  ...[-0.06, 0.06].flatMap((x) => [
    matte(T.walnut, box(fine, [0.016, 0.12, 0.008], 0.003, [x, 0.3, 0.0945])),
    gloss(T.brass, box(fine, [0.024, 0.02, 0.008], 0.003, [x, 0.256, 0.094])),
  ]),
  ...[-0.135, 0.135].map((x) =>
    matte(trim, block([0.035, 0.13, 0.1], 0.016, [x, 0.085, 0], fine, 1)),
  ),
  /* The bedroll underneath the lid, and a mug that swings. */
  matte(T.brick, bar(fine, [-0.14, 0.415, 0], [0.14, 0.415, 0], 0.036, 18)),
  ...[-0.07, 0.07].map((x) =>
    matte(T.walnut, bar(fine, [x - 0.006, 0.415, 0], [x + 0.006, 0.415, 0], 0.0375, 16)),
  ),
  ...[-0.07, 0.07].map((x) =>
    matte(
      T.black,
      wire(
        fine,
        [
          [x, 0.33, -0.06],
          [x * 1.1, 0.27, -0.105],
          [x * 1.1, 0.12, -0.1],
          [x, 0.03, -0.06],
        ],
        0.01,
        12,
      ),
    ),
  ),
  gloss(
    T.white,
    turned(
      fine,
      [
        [0, 0],
        [0.018, 0, 0.003],
        [0.02, 0.036],
        [0.017, 0.036],
        [0.015, 0.004],
      ],
      { near: 12, far: 5 },
    ).translate(0.138, 0.132, 0.016),
  ),
];

const luggageTag: GoodsMaker = (fine, [leather = T.tomato, second = T.cobalt]) => {
  const one = (tone: string, x: number, turn: number, label: LabelId): Piece[] => {
    const lie = (shape: BufferGeometry): BufferGeometry => set(shape, [x, 0.004, 0], [0, turn, 0]);
    return [
      matte(
        tone,
        lie(
          laid(
            cut(
              [
                [-0.036, -0.06],
                [0.036, -0.06],
                [0.036, 0.036],
                [0.018, 0.056],
                [-0.018, 0.056],
                [-0.036, 0.036],
              ],
              0.008,
              0.0025,
              fine,
            ),
          ),
        ),
      ),
      patch(label, 0.056, 0.028, [x, 0.0088, 0.014], T.paper, turn),
      gloss(T.brass, lie(hoop(0.007, 0.002, 0.0045, fine ? 14 : 7, 4).translate(0, 0, -0.04))),
      matte(
        tone,
        lie(
          wire(
            fine,
            [
              [0, 0.004, -0.044],
              [-0.02, 0.006, -0.08],
              [0.004, 0.006, -0.104],
              [0.022, 0.006, -0.08],
              [0.002, 0.005, -0.046],
            ],
            0.0032,
            16,
          ),
        ),
      ),
    ];
  };
  return [...one(leather, -0.046, 0.16, 'notThis'), ...one(second, 0.048, -0.14, 'mine')];
};

const luggageStrap: GoodsMaker = (
  fine,
  [first = T.tomato, second = T.mustard, third = T.cobalt],
) => {
  const n = 3;
  return [
    ...Array.from({ length: n }, (_, i) =>
      matte(
        [first, second, third][i] ?? first,
        turned(
          fine,
          [
            [0.05, 0],
            [0.052, 0],
            [0.052, 0.0165],
            [0.02, 0.0165],
            [0.02, 0],
          ],
          { near: 28, far: 10, ease: 0 },
        ).translate(0, i * 0.0165, 0),
      ),
    ),
    gloss(T.black, box(fine, [0.052, 0.052, 0.013], 0.005, [0.062, 0.026, 0.038])),
    gloss(T.black, box(fine, [0.026, 0.04, 0.009], 0.004, [0.098, 0.026, 0.038])),
    ...[first, second, third].map((tone, i) =>
      matte(
        tone,
        sheet(fine ? 8 : 3, 1, (u, v) => [
          -0.05 + u * 0.09,
          i * 0.0165 + v * 0.0165,
          0.012 + u * 0.03 + Math.sin(u * 3) * 0.006 + 0.022,
        ]),
      ),
    ),
  ];
};

const packingCubes: GoodsMaker = (fine, [first = T.teal, second = T.mustard, third = T.brick]) => {
  const one = (
    w: number,
    h: number,
    d: number,
    at: At,
    tone: string,
    turn: number,
    top = false,
  ): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, [0, turn, 0]);
    return [
      matte(tone, place(block([w, h, d], h * 0.32, [0, h / 2, 0], fine))),
      matte(T.black, place(box(fine, [w + 0.002, 0.005, d + 0.002], 0.002, [0, h * 0.66, 0]))),
      gloss(
        T.white,
        place(box(fine, [0.007, 0.022, 0.004], 0.0015, [w * 0.3, h * 0.55, d / 2 + 0.002])),
      ),
      /* Only the top one shows its mesh: the others have a cube on it. */
      ...(top
        ? [
            print(
              'holes',
              place(
                flat(w * 0.62, d * 0.56, [0, 0, 0])
                  .rotateX(-Math.PI / 2)
                  .translate(0, h + 0.0012, 0),
              ),
              tone,
            ),
          ]
        : []),
    ];
  };
  return [
    ...one(0.26, 0.08, 0.18, [0, 0, 0], first, 0),
    ...one(0.21, 0.066, 0.16, [-0.012, 0.08, 0], second, 0.08),
    ...one(0.15, 0.052, 0.12, [0.012, 0.146, 0], third, -0.1, true),
  ];
};

const travelPillow: GoodsMaker = (fine, [cloth = T.plum, toggle = T.brass]) => {
  const ring = wire(
    fine,
    [
      [-0.05, 0, 0.1],
      [-0.088, 0, 0.05],
      [-0.094, 0, -0.012],
      [-0.062, 0, -0.068],
      [0, 0, -0.09],
      [0.062, 0, -0.068],
      [0.094, 0, -0.012],
      [0.088, 0, 0.05],
      [0.05, 0, 0.1],
    ],
    0.044,
    26,
  ).scale(1, 1.05, 1);
  const cap = (x: number): BufferGeometry =>
    turned(
      fine,
      [
        [0, -0.044],
        [0.03, -0.032, 0.01],
        [0.044, 0, 0.02],
        [0.03, 0.032, 0.01],
        [0, 0.044],
      ],
      { near: 14, far: 6 },
    ).translate(x, 0, 0.1);
  const stand = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.136, 0], [Math.PI / 2 - 0.16, 0, 0]);
  return [
    matte(cloth, stand(ring)),
    ...[-0.05, 0.05].map((x) => matte(cloth, stand(cap(x)))),
    matte(
      toggle,
      stand(
        wire(
          fine,
          [
            [-0.05, 0, 0.14],
            [-0.03, 0, 0.158],
            [0, 0.004, 0.16],
          ],
          0.0032,
          5,
        ),
      ),
    ),
    print(
      'window',
      stand(
        flat(0.06, 0.03, [0, 0, 0])
          .rotateX(-Math.PI / 2)
          .translate(0, 0.0468, -0.088),
      ),
      T.paper,
    ),
  ];
};

const travelBottles: GoodsMaker = (fine, [first = T.sky, second = T.blush, third = T.lemon]) => [
  glass(T.glass, block([0.17, 0.09, 0.05], 0.012, [0, 0.045, 0], fine, 1)),
  ...[first, second, third].flatMap((tone, i): Piece[] => {
    const x = -0.05 + i * 0.05;
    return [
      gloss(
        tone,
        turned(
          fine,
          [
            [0, 0.004],
            [0.019, 0.004, 0.004],
            [0.019, 0.078, 0.01],
            [0.009, 0.09],
            [0, 0.09],
          ],
          { near: 14, far: 6 },
        ).translate(x, 0, 0),
      ),
      gloss(T.white, drum(fine, 0.012, 0.022, 0.003, { near: 12, far: 5 }).translate(x, 0.088, 0)),
      ...(fine
        ? [
            stuck(
              (['cream', 'lips', 'soap'] as const)[i] ?? 'soap',
              0.03,
              0.016,
              [x, 0.046, 0.0252],
              T.paper,
            ),
          ]
        : []),
    ];
  }),
  matte(T.tomato, box(fine, [0.172, 0.007, 0.052], 0.002, [0, 0.082, 0])),
];

const washBag: GoodsMaker = (fine, [cloth = T.mustard, trim = T.walnut]) => [
  matte(
    cloth,
    seated(
      pushed(block([0.23, 0.13, 0.1], 0.03, [0, 0.065, 0], fine, 3), (p) => {
        p.z *= 1.14 - Math.max(0, p.y) * 3.4;
      }),
      0.13,
      0.14,
    ),
  ),
  print('stripes', flat(0.16, 0.05, [0, 0.055, 0]).rotateX(-0.17).translate(0, 0.0, 0.0585), cloth),
  gloss(T.brass, box(fine, [0.2, 0.006, 0.01], 0.002, [0, 0.132, 0])),
  gloss(T.brass, box(fine, [0.007, 0.024, 0.004], 0.0015, [0.092, 0.12, 0.016])),
  matte(
    trim,
    wire(
      fine,
      [
        [0.112, 0.08, 0],
        [0.142, 0.09, 0],
        [0.142, 0.046, 0],
        [0.112, 0.04, 0],
      ],
      0.0065,
      12,
    ),
  ),
  gloss(T.tomato, set(bar(fine, [0, 0, 0], [0, 0.09, 0], 0.0045, 7), [-0.06, 0.1, 0], [0, 0, 0.4])),
];

const moneyBelt: GoodsMaker = (fine, [cloth = T.oat, clip = T.black]) => [
  matte(cloth, laid(board(fine, [0.22, 0.11, 0.014], 0.014, 0.005), 0.009)),
  matte(T.taupe, box(fine, [0.19, 0.003, 0.006], 0.001, [0, 0.0165, -0.026])),
  matte(T.taupe, box(fine, [0.19, 0.003, 0.006], 0.001, [0, 0.0165, 0.012])),
  gloss(T.brass, box(fine, [0.016, 0.003, 0.006], 0.001, [0.098, 0.0175, -0.02])),
  matte(
    clip,
    wire(
      fine,
      [
        [-0.11, 0.008, 0],
        [-0.15, 0.007, 0.02],
        [-0.14, 0.007, 0.076],
        [0, 0.007, 0.09],
        [0.13, 0.007, 0.078],
        [0.15, 0.007, 0.02],
        [0.11, 0.008, 0],
      ],
      0.0044,
      26,
    ),
  ),
  gloss(clip, box(fine, [0.04, 0.012, 0.026], 0.004, [0.01, 0.008, 0.09])),
  gloss(
    T.sky,
    set(box(fine, [0.07, 0.003, 0.05], 0.001, [0, 0, 0]), [-0.03, 0.019, -0.05], [0, 0.12, 0]),
  ),
  matte(
    T.leafLight,
    set(box(false, [0.09, 0.002, 0.044], 0, [0, 0, 0]), [0.04, 0.0185, -0.054], [0, -0.14, 0]),
  ),
];

const neckWallet: GoodsMaker = (fine, [cloth = T.ink, cord = T.tomato]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.16, 0, 0]);
  return [
    matte(cloth, lean(board(fine, [0.12, 0.16, 0.014], 0.01, 0.004, [0, 0.08, 0]))),
    glass(T.glass, lean(board(fine, [0.1, 0.06, 0.003], 0.006, 0.0008, [0, 0.052, 0.0085]))),
    print('mapFold', lean(flat(0.09, 0.05, [0, 0.052, 0.0072])), T.paper),
    gloss(cord, lean(box(fine, [0.1, 0.004, 0.006], 0.001, [0, 0.114, 0.0075]))),
    matte(T.cream, lean(board(fine, [0.08, 0.06, 0.004], 0.003, 0.001, [0.004, 0.15, -0.002]))),
    matte(
      cord,
      wire(
        fine,
        [
          [-0.052, 0.152, -0.024],
          [-0.09, 0.12, 0.0],
          [-0.1, 0.006, 0.03],
          [0, 0.005, 0.066],
          [0.1, 0.006, 0.03],
          [0.09, 0.12, 0.0],
          [0.052, 0.152, -0.024],
        ],
        0.0036,
        26,
      ),
    ),
    matte(
      T.card,
      set(box(false, [0.03, 0.11, 0.003], 0, [0, -0.055, 0]), [0, 0.112, -0.026], [0.24, 0, 0]),
    ),
  ];
};

const travelAdapter: GoodsMaker = (fine, [body = T.white, accent = T.tomato]) => [
  gloss(body, block([0.076, 0.09, 0.06], 0.013, [0, 0.045, 0], fine)),
  gloss(accent, box(fine, [0.078, 0.01, 0.062], 0.003, [0, 0.058, 0])),
  ...(
    [
      [-0.013, 0.03],
      [0.013, 0.03],
      [0, 0.043],
    ] as const
  ).map(([x, y]) => matte(T.black, box(false, [0.006, 0.009, 0.002], 0, [x, y, 0.0302]))),
  ...[-0.012, 0.012].map((x) =>
    gloss(T.brass, box(fine, [0.005, 0.03, 0.009], 0.001, [x, 0.103, 0])),
  ),
  gloss(T.brass, bar(fine, [0, 0.088, -0.015], [0, 0.112, -0.015], 0.0034, 7)),
  ...[0.04].map((x) => gloss(accent, box(fine, [0.008, 0.026, 0.014], 0.003, [x, 0.03, 0.004]))),
];

const foldingBag: GoodsMaker = (fine, [cloth = T.leaf, spare = T.tomato]) => {
  const bag = pillow(0.27, 0.27, 0.09, fine).map((skin) =>
    pushed(skin, (p) => {
      p.x *= 1 + 0.12 * (0.5 - p.y / 0.27);
      p.y *= 1.04;
    }).translate(0, 0.137, 0),
  );
  return [
    ...bag.map((skin) => matte(cloth, skin)),
    ...[-1, 1].map((side) =>
      matte(
        cloth,
        wire(
          fine,
          [
            [-0.07, 0.24, side * 0.014],
            [-0.056, 0.33, side * 0.02],
            [0.056, 0.33, side * 0.02],
            [0.07, 0.24, side * 0.014],
          ],
          0.007,
          14,
        ),
      ),
    ),
    print('face', flat(0.12, 0.12, [0, 0.12, 0.0465]), cloth),
    matte(spare, block([0.075, 0.035, 0.055], 0.014, [0.16, 0.0175, 0.04], fine)),
    gloss(
      T.black,
      turned(
        fine,
        [
          [0, 0],
          [0.007, 0.004, 0.003],
          [0, 0.014],
        ],
        { near: 10, far: 5 },
      ).translate(0.16, 0.034, 0.04),
    ),
  ];
};

const travelFlask: GoodsMaker = (fine, [body = T.teal, cap = T.black]) => [
  gloss(
    body,
    seated(
      turned(
        fine,
        [
          [0, 0],
          [0.036, 0, 0.004],
          [0.038, 0.15, 0.03],
          [0.022, 0.19, 0.01],
          [0.021, 0.2],
          [0, 0.2],
        ],
        { near: 24 },
      ),
      0.2,
      0.12,
    ),
  ),
  gloss(T.steel, drum(fine, 0.0225, 0.007, 0.001, { near: 20 }).translate(0, 0.194, 0)),
  gloss(cap, drum(fine, 0.025, 0.032, 0.004, { near: 20 }).translate(0, 0.2, 0)),
  gloss(
    cap,
    wire(
      fine,
      [
        [-0.02, 0.23, 0],
        [-0.016, 0.254, 0],
        [0.016, 0.254, 0],
        [0.02, 0.23, 0],
      ],
      0.0052,
      10,
    ),
  ),
  around(fine, 'face', 0.038, 0.05, 0.12, 1.75, body),
];

const sunHat: GoodsMaker = (fine, [straw = T.oat, ribbon = T.tomato]) => [
  matte(
    straw,
    pushed(
      turned(
        fine,
        [
          [0, 0.014],
          [0.1, 0.012],
          [0.172, 0.0, 0.01],
          [0.174, 0.004],
          [0.1, 0.02],
          [0.084, 0.024],
          [0.08, 0.08, 0.03],
          [0.05, 0.106, 0.02],
          [0, 0.1],
        ],
        { near: 34, far: 14, ease: 3 },
      ),
      (p) => {
        const r = Math.hypot(p.x, p.z);
        if (r > 0.1)
          p.y += Math.max(0, Math.sin(Math.atan2(p.x, p.z) * 2 + 0.4)) * (r - 0.1) * 0.24;
      },
    ),
  ),
  matte(
    ribbon,
    turned(
      fine,
      [
        [0.0848, 0.024],
        [0.0838, 0.05],
      ],
      { near: 32, far: 12, ease: 0 },
    ),
  ),
  ...(fine
    ? [0.115, 0.135, 0.155].map((r) =>
        matte(T.sand, hoop(r, 0.0012, 0.0155 - (r - 0.1) * 0.13, 36, 3)),
      )
    : []),
  ...[-1, 1].map((side) =>
    matte(
      ribbon,
      set(
        box(fine, [0.02, 0.003, 0.07], 0.001, [0, 0, 0.035]),
        [0.078, 0.036, 0.036],
        [0.42, 1.1 + side * 0.24, 0],
      ),
    ),
  ),
];

const beachTowel: GoodsMaker = (fine, [cloth = T.tomato, trim = T.white]) => {
  const long = 0.3;
  return [
    matte(cloth, bar(fine, [-long / 2, 0.06, 0], [long / 2, 0.06, 0], 0.06, 26)),
    /* Wide stripes, all the way round, as the cloth rolled up. */
    ...[-0.126, -0.044, 0.044, 0.126].map((x) =>
      matte(
        trim,
        set(
          turned(
            fine,
            [
              [0.0607, -0.017],
              [0.0607, 0.017],
            ],
            { near: 26, far: 8, ease: 0 },
          ),
          [x, 0.06, 0],
          [0, 0, Math.PI / 2],
        ),
      ),
    ),
    ...[-1, 1].flatMap((side) =>
      [0.044, 0.028, 0.012].map((r, i) =>
        matte(
          i % 2 === 0 ? trim : cloth,
          bar(
            fine,
            [side * (long / 2), 0.06, 0],
            [side * (long / 2 + 0.0008 + i * 0.0008), 0.06, 0],
            r,
            18,
          ),
        ),
      ),
    ),
    ...[-0.08, 0.08].map((x) =>
      matte(T.cobalt, bar(fine, [x - 0.007, 0.06, 0], [x + 0.007, 0.06, 0], 0.0622, 24)),
    ),
    matte(
      T.cobalt,
      wire(
        fine,
        [
          [-0.08, 0.12, 0],
          [-0.06, 0.155, 0],
          [0.06, 0.155, 0],
          [0.08, 0.12, 0],
        ],
        0.0055,
        12,
      ),
    ),
    /* A little of the beach. */
    ...(fine
      ? [
          [0.1, 0.07],
          [-0.12, 0.06],
        ].map(([x = 0, z = 0]) =>
          matte(
            T.sand,
            turned(
              true,
              [
                [0, 0],
                [0.026, 0.0005, 0.004],
                [0, 0.009],
              ],
              { near: 10 },
            ).translate(x, 0, z),
          ),
        )
      : []),
  ];
};

const snorkel: GoodsMaker = (fine, [rubber = T.cobalt, tube = T.mustard]) => {
  const frame: [number, number][] = [
    [-0.078, 0.02],
    [-0.06, 0.044],
    [0, 0.048],
    [0.06, 0.044],
    [0.078, 0.02],
    [0.074, -0.02],
    [0.05, -0.036],
    [0.024, -0.03],
    [0.012, -0.05],
    [-0.012, -0.05],
    [-0.024, -0.03],
    [-0.05, -0.036],
    [-0.074, -0.02],
  ];
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0.054, 0], [-0.14, 0, 0]);
  return [
    gloss(rubber, lean(cut(frame, 0.05, 0.01, fine))),
    glass(
      T.sky,
      lean(
        cut(
          frame
            .slice(0, 9)
            .concat(frame.slice(10))
            .map(([x, y]): [number, number] => [x * 0.86, y * 0.82 + 0.004]),
          0.004,
          0.001,
          fine,
        ).translate(0, 0, 0.0255),
      ),
    ),
    gloss(
      T.sky,
      lean(
        cut(
          [
            [-0.062, 0.03],
            [0.062, 0.03],
            [0.06, -0.018],
            [0.022, -0.02],
            [-0.022, -0.02],
            [-0.06, -0.018],
          ],
          0.002,
          0,
          false,
        ).translate(0, 0, 0.0246),
      ),
    ),
    gloss(
      tube,
      wire(
        fine,
        [
          [-0.05, 0.0145, 0.06],
          [-0.08, 0.0145, 0.05],
          [-0.106, 0.04, 0.02],
          [-0.108, 0.13, 0.0],
          [-0.1, 0.24, -0.02],
        ],
        0.0115,
        22,
      ),
    ),
    gloss(T.tomato, bar(fine, [-0.1015, 0.21, -0.0145], [-0.0985, 0.25, -0.0218], 0.0145, 10)),
    matte(T.black, box(fine, [0.03, 0.02, 0.018], 0.005, [-0.042, 0.0125, 0.062])),
    matte(
      T.black,
      wire(
        fine,
        [
          [-0.08, 0.06, -0.012],
          [-0.06, 0.066, -0.07],
          [0, 0.07, -0.088],
          [0.06, 0.066, -0.07],
          [0.08, 0.06, -0.012],
        ],
        0.0058,
        18,
      ),
    ),
  ];
};

const postcards: GoodsMaker = (fine, [rack = T.cobalt]) => {
  const lean = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.012, 0.018], [-0.2, 0, 0]);
  return [
    matte(
      T.paper,
      lean(set(board(false, [0.15, 0.1, 0.002], 0.002, 0), [0.026, 0.072, -0.0008], [0, 0, -0.16])),
    ),
    print(
      'cardCity',
      lean(set(flat(0.143, 0.094, [0, 0, 0.0014]), [0.026, 0.072, -0.0008], [0, 0, -0.16])),
      T.white,
    ),
    matte(
      T.paper,
      lean(set(board(false, [0.15, 0.1, 0.002], 0.002, 0), [-0.014, 0.056, 0.002], [0, 0, 0.09])),
    ),
    print(
      'cardBeach',
      lean(set(flat(0.143, 0.094, [0, 0, 0.0014]), [-0.014, 0.056, 0.002], [0, 0, 0.09])),
      T.white,
    ),
    gloss(rack, box(fine, [0.16, 0.012, 0.09], 0.004, [0, 0.006, -0.01])),
    gloss(rack, box(fine, [0.16, 0.026, 0.006], 0.003, [0, 0.013, 0.03])),
    gloss(
      rack,
      set(box(fine, [0.12, 0.13, 0.004], 0.002, [0, 0.065, 0]), [0, 0.006, -0.024], [-0.2, 0, 0]),
    ),
  ];
};

const cameraStrap: GoodsMaker = (fine, [cloth = T.tomato, leather = T.walnut]) => [
  print(
    'gingham',
    turned(
      fine,
      [
        [0.066, 0],
        [0.066, 0.034],
      ],
      { near: 34, far: 13, ease: 0 },
    ),
    cloth,
  ),
  matte(
    leather,
    turned(
      fine,
      [
        [0.0645, 0.034],
        [0.0645, 0],
      ],
      { near: 34, far: 13, ease: 0 },
    ),
  ),
  matte(
    cloth,
    turned(
      fine,
      [
        [0.066, 0.034],
        [0.0645, 0.034],
      ],
      { near: 34, far: 13, ease: 0 },
    ),
  ),
  matte(
    leather,
    turned(
      fine,
      [
        [0.048, 0],
        [0.05, 0],
        [0.05, 0.03],
        [0.048, 0.03],
        [0.048, 0],
      ],
      { near: 28, far: 10, ease: 0 },
    ),
  ),
  matte(leather, box(fine, [0.05, 0.034, 0.006], 0.003, [0.052, 0.017, 0.052]).rotateY(0)),
  gloss(T.brass, box(fine, [0.013, 0.026, 0.01], 0.002, [0.08, 0.017, 0.052])),
  matte(
    T.black,
    wire(
      fine,
      [
        [0.084, 0.017, 0.052],
        [0.11, 0.016, 0.05],
        [0.126, 0.014, 0.03],
      ],
      0.0036,
      6,
    ),
  ),
  gloss(
    T.steel,
    set(hoop(0.0095, 0.0022, 0, fine ? 14 : 6, 4), [0.13, 0.013, 0.022], [Math.PI / 2, 0, 0.3]),
  ),
];

export const TRAVEL = {
  'cabin-case': cabinCase,
  'large-suitcase': largeCase,
  'duffel-bag': duffel,
  'rucksack-big': rucksack,
  'luggage-tag': luggageTag,
  'luggage-strap': luggageStrap,
  'packing-cubes': packingCubes,
  'travel-pillow': travelPillow,
  'eye-mask-travel': mask('wakeFood'),
  'travel-bottles': travelBottles,
  'wash-bag': washBag,
  'money-belt': moneyBelt,
  'travel-adapter': travelAdapter,
  'neck-wallet': neckWallet,
  'folding-bag': foldingBag,
  'water-flask-travel': travelFlask,
  'sun-hat-travel': sunHat,
  'beach-towel': beachTowel,
  'snorkel-set': snorkel,
  'postcard-pack': postcards,
  'camera-strap': cameraStrap,
} as const;
