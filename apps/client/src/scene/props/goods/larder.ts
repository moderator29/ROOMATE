/**
 * The kitchen drawer: boards, blades, spoons, jugs, tins and rolls. Metres,
 * standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, cut, hoop, roundedRect, seated, set, sheet, wrapped } from './form.ts';
import {
  bar,
  board,
  box,
  drum,
  facing,
  folded,
  laid,
  patch,
  stuck,
  token,
  turned,
  wire,
} from './kit.ts';
import { glass, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

const nonStick: GoodsMaker = (fine, [body = T.forest, face = T.black, grip = T.oak]) => {
  /* Leaning back to show its face, the way a pan is sold. */
  const lean = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.112, 0], [Math.PI / 2 - 0.24, 0, 0]);
  return [
    gloss(
      body,
      lean(
        turned(
          fine,
          [
            [0, -0.034],
            [0.086, -0.034, 0.01],
            [0.11, 0],
            [0.112, 0.003],
            [0.11, 0.004],
          ],
          { near: 30 },
        ),
      ),
    ),
    matte(
      face,
      lean(
        turned(
          fine,
          [
            [0.11, 0.004],
            [0.107, 0.001],
            [0.086, -0.029, 0.008],
            [0, -0.029],
          ],
          { near: 30 },
        ),
      ),
    ),
    gloss(T.steel, lean(box(fine, [0.022, 0.01, 0.04], 0.003, [0, 0, -0.125]))),
    matte(
      grip,
      lean(laid(board(fine, [0.03, 0.15, 0.016], 0.012, 0.005), 0.004).translate(0, 0, -0.212)),
    ),
  ];
};

const bakingTray: GoodsMaker = (fine, [metal = T.graphite, spare = T.steel]) => {
  const one = (tone: string, z: number, k: number): Piece[] => {
    const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, z], [-0.2, 0, 0]);
    const [w, h] = [0.34 * k, 0.24 * k];
    return [
      gloss(
        tone,
        lean(
          cut(roundedRect(w, h, 0.02, fine ? 4 : 1), 0.022, 0.004, fine, [
            roundedRect(w - 0.024, h - 0.024, 0.014, fine ? 4 : 1),
          ]).translate(0, h / 2, 0),
        ),
      ),
      gloss(tone, lean(board(false, [w - 0.02, h - 0.02, 0.004], 0.012, 0, [0, h / 2, -0.007]))),
    ];
  };
  return [...one(metal, 0.02, 1), ...one(spare, -0.02, 0.92)];
};

const mixingBowl: GoodsMaker = (fine, [glaze = T.mustard, inside = T.white]) => [
  gloss(
    glaze,
    seated(
      turned(
        fine,
        [
          [0, 0],
          [0.056, 0, 0.006],
          [0.1, 0.05, 0.05],
          [0.122, 0.112],
          [0.128, 0.116, 0.003],
          [0.127, 0.124, 0.003],
          [0.12, 0.124],
        ],
        { near: 28, ease: 2 },
      ),
      0.12,
      0.12,
    ),
  ),
  gloss(
    inside,
    turned(
      fine,
      [
        [0.12, 0.124],
        [0.114, 0.112],
        [0.092, 0.05, 0.05],
        [0.03, 0.012, 0.02],
        [0, 0.012],
      ],
      { near: 30, ease: 3 },
    ),
  ),
  gloss(inside, hoop(0.1155, 0.0024, 0.086, fine ? 34 : 12, 4)),
  gloss(
    T.oak,
    set(
      wire(
        fine,
        [
          [0, 0, 0],
          [0, 0.1, 0],
          [0, 0.2, 0],
        ],
        0.0062,
        4,
      ),
      [0.02, 0.016, 0.01],
      [0.16, 0, -0.62],
    ),
  ),
  gloss(
    T.oak,
    set(
      turned(
        fine,
        [
          [0, 0],
          [0.018, 0.012, 0.01],
          [0.016, 0.04, 0.012],
          [0, 0.05],
        ],
        { deep: 0.4, near: 14, far: 6 },
      ),
      [0.012, 0.012, 0.006],
      [0.16, 0, -0.62],
    ),
  ),
];

const choppingBoard: GoodsMaker = (fine, [wood = T.oak, stripe = T.walnut]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.17, 0, 0]);
  return [
    matte(
      wood,
      lean(
        cut(roundedRect(0.2, 0.28, 0.022, fine ? 5 : 2), 0.022, 0.005, fine, [
          roundedRect(0.05, 0.018, 0.009, fine ? 4 : 1).map(([x, y]): [number, number] => [
            x,
            y + 0.112,
          ]),
        ]).translate(0, 0.14, 0),
      ),
    ),
    ...[-0.06, 0.06].map((x) =>
      matte(stripe, lean(box(fine, [0.018, 0.262, 0.0236], 0.004, [x, 0.133, 0]))),
    ),
    matte(
      T.card,
      set(box(false, [0.05, 0.17, 0.004], 0, [0, -0.085, 0]), [0, 0.17, -0.044], [0.24, 0, 0]),
    ),
  ];
};

/** A blade and its handle, pointing up from zero: `long` blade, `wide` at the heel. */
function knife(fine: boolean, long: number, wide: number, grip: string): Piece[] {
  return [
    gloss(
      T.chrome,
      cut(
        [
          [-wide * 0.5, 0],
          [wide * 0.5, 0],
          [wide * 0.5, long * 0.55],
          [wide * 0.28, long * 0.86],
          [-wide * 0.44, long],
          [-wide * 0.5, long * 0.8],
        ],
        0.004,
        0.0012,
        fine,
      ),
    ),
    gloss(T.steel, box(fine, [wide * 0.92, 0.012, 0.012], 0.002, [0, -0.004, 0])),
    matte(grip, board(fine, [wide * 0.72, 0.1, 0.016], 0.008, 0.005, [0, -0.058, 0])),
    ...(fine
      ? [-0.034, -0.058, -0.082].map((y) =>
          gloss(T.brass, facing(drum(true, 0.0026, 0.0005, 0, { near: 6 }), [0, y, 0.0079])),
        )
      : []),
  ];
}

const kitchenKnife: GoodsMaker = (fine, [grip = T.black, card = T.tomato]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.14, 0, 0]);
  return [
    matte(card, lean(board(fine, [0.1, 0.3, 0.005], 0.008, 0.001, [0, 0.15, 0]))),
    ...knife(fine, 0.17, 0.036, grip).map((p) => ({
      ...p,
      shape: lean(p.shape.translate(0, 0.122, 0.012)),
    })),
    ...[0.07, 0.2].map((y) =>
      matte(T.black, lean(box(false, [0.05, 0.008, 0.022], 0, [0, y, 0.008]))),
    ),
    matte(card, box(fine, [0.1, 0.008, 0.05], 0.002, [0, 0.004, -0.006])),
  ];
};

const knifeBlock: GoodsMaker = (fine, [wood = T.walnut, grip = T.black]) => {
  const tip = (shape: BufferGeometry): BufferGeometry => shape.rotateX(-0.42);
  const slots = (
    [
      [-0.032, 0.03, 1],
      [0, 0.034, 1.12],
      [0.032, 0.03, 1],
      [-0.032, -0.022, 0.8],
      [0, -0.022, 0.8],
      [0.032, -0.022, 0.8],
    ] as const
  ).slice(0, fine ? 6 : 4);
  return [
    matte(
      wood,
      cut(
        [
          [-0.07, 0],
          [0.075, 0],
          [0.045, 0.14],
          [-0.055, 0.19],
          [-0.085, 0.16],
        ],
        0.11,
        0.008,
        fine,
      ).rotateY(-Math.PI / 2),
    ),
    ...slots.flatMap(([x, z, k]): Piece[] => [
      matte(
        grip,
        tip(board(fine, [0.02 * k, 0.09 * k, 0.015], 0.006, 0.004, [0, 0.045 * k, 0])).translate(
          x,
          0.163 - z * 0.5,
          -0.006 + z,
        ),
      ),
      ...(fine
        ? [
            gloss(
              T.steel,
              tip(box(false, [0.02 * k, 0.008, 0.013], 0, [0, -0.002, 0])).translate(
                x,
                0.163 - z * 0.5,
                -0.006 + z,
              ),
            ),
          ]
        : []),
    ]),
    matte(wood, box(fine, [0.1, 0.008, 0.03], 0.002, [0, 0.004, 0.066])),
  ];
};

/** A jar of utensils: what stands in it is the caller's. */
function crock(fine: boolean, glaze: string, line: string, inside: Piece[]): Piece[] {
  return [
    gloss(
      glaze,
      seated(
        turned(
          fine,
          [
            [0, 0],
            [0.05, 0, 0.006],
            [0.054, 0.13],
            [0.052, 0.134, 0.002],
            [0.048, 0.13],
          ],
          { near: 26 },
        ),
        0.13,
        0.12,
      ),
    ),
    matte(
      T.graphite,
      turned(
        fine,
        [
          [0.048, 0.13],
          [0.046, 0.1],
          [0, 0.1],
        ],
        { near: 22, ease: 0 },
      ),
    ),
    gloss(line, hoop(0.0535, 0.0026, 0.108, fine ? 26 : 9, 4)),
    ...inside,
  ];
}

const woodenSpoons: GoodsMaker = (fine, [glaze = T.cobalt, wood = T.oak]) => {
  const spoon = (at: At, lean: At, tone: string, slotted: boolean): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, lean);
    return [
      matte(tone, place(bar(fine, [0, 0, 0], [0, 0.18, 0], 0.0062, 7, 0.0075))),
      matte(
        tone,
        place(
          turned(
            fine,
            [
              [0, 0.172],
              [0.017, 0.186, 0.012],
              [0.024, 0.214, 0.016],
              [0.014, 0.244, 0.012],
              [0, 0.248],
            ],
            { deep: 0.38, near: 14, far: 6 },
          ),
        ),
      ),
      ...(slotted && fine
        ? [-0.007, 0.007].map((x) =>
            matte(T.walnut, place(box(false, [0.004, 0.034, 0.02], 0, [x, 0.21, 0]))),
          )
        : []),
    ];
  };
  return crock(fine, glaze, T.white, [
    ...spoon([-0.012, 0.04, 0.004], [0.08, 0.3, 0.2], wood, false),
    ...spoon([0.012, 0.04, 0.008], [0.1, -0.3, -0.24], T.walnut, false),
    ...spoon([0, 0.05, -0.014], [-0.16, 0, 0.03], wood, true),
  ]);
};

const spatulas: GoodsMaker = (fine, [glaze = T.cream, head = T.tomato, second = T.teal]) => {
  const one = (at: At, lean: At, tone: string, square: boolean): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, lean);
    return [
      gloss(T.steel, place(bar(fine, [0, 0, 0], [0, 0.17, 0], 0.005, 7))),
      matte(
        tone,
        place(
          square
            ? board(fine, [0.052, 0.076, 0.007], 0.01, 0.003, [0, 0.206, 0])
            : cut(
                [
                  [-0.02, 0],
                  [0.02, 0],
                  [0.026, 0.05],
                  [0.018, 0.078],
                  [-0.022, 0.066],
                  [-0.026, 0.03],
                ],
                0.009,
                0.004,
                fine,
              ).translate(0, 0.164, 0),
        ),
      ),
    ];
  };
  return crock(fine, glaze, head, [
    ...one([-0.012, 0.04, 0.004], [0.08, 0.2, 0.22], head, true),
    ...one([0.014, 0.04, 0.006], [0.1, -0.2, -0.24], second, false),
    ...one([0, 0.05, -0.014], [-0.16, 0, 0], T.black, true),
  ]);
};

const tinOpener: GoodsMaker = (fine, [grip = T.tomato, metal = T.steel]) => {
  const lie = (shape: BufferGeometry): BufferGeometry => laid(shape, 0.014);
  return [
    ...[-1, 1].flatMap((side): Piece[] => [
      gloss(
        metal,
        lie(
          cut(
            [
              [0.004, 0.05],
              [0.016, 0.02],
              [0.022, -0.02],
              [0.012, -0.02],
              [0.002, 0.016],
            ].map(([x = 0, y = 0]): [number, number] => [x * side, y]),
            0.007,
            0,
            false,
          ),
        ),
      ),
      matte(
        grip,
        lie(board(fine, [0.02, 0.11, 0.018], 0.009, 0.005))
          .rotateY(side * 0.1)
          .translate(side * 0.022, 0, 0.066),
      ),
    ]),
    gloss(metal, laid(token(fine, 0.022, 0.022, 0.006, 0.0015, 18), 0.022).translate(0, 0, -0.036)),
    gloss(
      T.black,
      laid(token(fine, 0.009, 0.009, 0.006, 0.001, 12), 0.027).translate(0, 0, -0.036),
    ),
    gloss(metal, bar(fine, [0, 0.004, -0.02], [0, 0.044, -0.02], 0.005, 8)),
    matte(
      grip,
      set(
        board(fine, [0.075, 0.022, 0.012], 0.01, 0.004),
        [0, 0.048, -0.02],
        [-Math.PI / 2, 0.5, 0],
      ),
    ),
  ];
};

const peeler: GoodsMaker = (fine, [grip = T.leaf, metal = T.steel]) => {
  const lie = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0.012, 0], [0, 0.4, 0]);
  return [
    matte(
      grip,
      lie(
        turned(
          fine,
          [
            [0, 0],
            [0.01, 0.002, 0.005],
            [0.013, 0.04, 0.02],
            [0.009, 0.092, 0.01],
            [0, 0.096],
          ],
          { near: 14, far: 7 },
        ).rotateX(Math.PI / 2),
      ),
    ),
    gloss(
      metal,
      lie(
        wire(
          fine,
          [
            [0, 0, 0.004],
            [-0.028, 0, -0.014],
            [-0.03, 0, -0.05],
            [0.03, 0, -0.05],
            [0.028, 0, -0.014],
            [0, 0, 0.004],
          ],
          0.0035,
          20,
        ),
      ),
    ),
    gloss(T.chrome, lie(box(fine, [0.054, 0.003, 0.011], 0.001, [0, 0.003, -0.05]))),
    /* What it was doing. */
    matte(
      T.tomato,
      wire(
        fine,
        [
          [0.05, 0.004, -0.02],
          [0.072, 0.02, 0.0],
          [0.05, 0.03, 0.02],
          [0.04, 0.012, 0.034],
          [0.07, 0.005, 0.05],
        ],
        0.0045,
        14,
      ).scale(1, 0.8, 1),
    ),
  ];
};

const grater: GoodsMaker = (fine, [metal = T.steel, grip = T.tomato]) => {
  const tall = 0.19;
  const wall = (turn: number): BufferGeometry =>
    sheet(1, 1, (u, v) => {
      const half = 0.05 - 0.017 * v;
      return [(u - 0.5) * 2 * half, 0.004 + v * tall, half * 0.86];
    }).rotateY(turn);
  return [
    ...[0, 1, 2, 3].map((i) =>
      i < 2 || fine
        ? print('holes', wall((i * Math.PI) / 2), metal)
        : gloss(metal, wall((i * Math.PI) / 2)),
    ),
    ...[0, 1, 2, 3].map((i) => {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const [s, c] = [Math.sin(a) * Math.SQRT2, Math.cos(a) * Math.SQRT2];
      return gloss(
        metal,
        bar(fine, [s * 0.05, 0, c * 0.043], [s * 0.033, tall + 0.004, c * 0.0285], 0.0036, 6),
      );
    }),
    matte(T.black, box(false, [0.064, 0.004, 0.056], 0, [0, tall + 0.003, 0])),
    matte(
      grip,
      wire(
        fine,
        [
          [-0.03, tall, 0],
          [-0.026, tall + 0.034, 0],
          [0.026, tall + 0.034, 0],
          [0.03, tall, 0],
        ],
        0.0085,
        12,
      ),
    ),
  ];
};

const sieve: GoodsMaker = (fine, [metal = T.steel, grip = T.cobalt]) => {
  const tip = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.1, 0], [Math.PI / 2 - 0.42, 0, 0]);
  return [
    print(
      'holes',
      tip(
        turned(
          fine,
          [
            [0.082, 0],
            [0.066, -0.034, 0.03],
            [0.02, -0.052, 0.02],
            [0, -0.052],
          ].reverse() as [number, number, number?][],
          { near: 24 },
        ),
      ),
      metal,
    ),
    print(
      'holes',
      tip(
        turned(
          fine,
          [
            [0.081, 0.001],
            [0.064, -0.032, 0.03],
            [0.02, -0.05, 0.02],
            [0, -0.05],
          ],
          { near: 24 },
        ),
      ),
      T.stone,
    ),
    gloss(metal, tip(hoop(0.083, 0.0045, 0, fine ? 28 : 10, 5))),
    gloss(
      metal,
      tip(
        wire(
          fine,
          [
            [-0.014, 0, -0.082],
            [-0.01, 0.002, -0.13],
          ],
          0.004,
          2,
        ),
      ),
    ),
    gloss(
      metal,
      tip(
        wire(
          fine,
          [
            [0.014, 0, -0.082],
            [0.01, 0.002, -0.13],
          ],
          0.004,
          2,
        ),
      ),
    ),
    matte(
      grip,
      tip(laid(board(fine, [0.028, 0.1, 0.014], 0.011, 0.005)).translate(0, 0.002, -0.17)),
    ),
    gloss(
      metal,
      tip(
        wire(
          fine,
          [
            [-0.02, 0, 0.08],
            [0, 0, 0.104],
            [0.02, 0, 0.08],
          ],
          0.0035,
          6,
        ),
      ),
    ),
  ];
};

const colander: GoodsMaker = (fine, [body = T.tomato]) => [
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0],
        [0.05, 0, 0.004],
        [0.052, 0.014],
        [0, 0.014],
      ],
      { near: 26 },
    ),
  ),
  print(
    'holes',
    turned(
      fine,
      [
        [0.05, 0.014],
        [0.09, 0.045, 0.04],
        [0.112, 0.098],
      ],
      { near: 28, far: 10, ease: 3 },
    ),
    body,
  ),
  gloss(
    body,
    turned(
      fine,
      [
        [0.111, 0.097],
        [0.122, 0.102, 0.003],
        [0.121, 0.108, 0.003],
        [0.108, 0.105],
      ],
      { near: 28, far: 10 },
    ),
  ),
  matte(
    body,
    turned(
      fine,
      [
        [0.108, 0.105],
        [0.085, 0.048, 0.04],
        [0.04, 0.018, 0.01],
        [0, 0.017],
      ],
      { near: 28, far: 10 },
    ),
  ),
  ...[-1, 1].map((side) =>
    gloss(
      body,
      wire(
        fine,
        [
          [side * 0.112, 0.103, -0.034],
          [side * 0.148, 0.103, -0.026],
          [side * 0.156, 0.103, 0],
          [side * 0.148, 0.103, 0.026],
          [side * 0.112, 0.103, 0.034],
        ],
        0.0065,
        12,
      ),
    ),
  ),
];

const measuringJug: GoodsMaker = (fine, [mark = T.tomato]) => [
  glass(
    T.glass,
    turned(
      fine,
      [
        [0, 0],
        [0.05, 0, 0.006],
        [0.062, 0.15],
        [0.066, 0.156],
        [0.06, 0.152],
        [0.047, 0.008],
        [0, 0.008],
      ],
      { near: 26 },
    ),
  ),
  gloss(
    T.sky,
    turned(
      fine,
      [
        [0, 0.009],
        [0.047, 0.009],
        [0.0525, 0.075],
        [0, 0.075],
      ],
      { near: 24, ease: 0 },
    ),
  ),
  print(
    'jugMarks',
    set(
      turned(
        fine,
        [
          [0.0508, 0.02],
          [0.0605, 0.142],
        ],
        { near: 6, far: 3, ease: 0, arc: 0.62 },
      ),
      [0, 0, 0],
      [0, 0.35, 0],
    ),
    T.paper,
  ),
  glass(
    T.glass,
    wire(
      fine,
      [
        [0.058, 0.136, 0],
        [0.1, 0.132, 0],
        [0.102, 0.05, 0],
        [0.052, 0.036, 0],
      ],
      0.0085,
      16,
    ),
  ),
  gloss(mark, hoop(0.0635, 0.0026, 0.155, fine ? 26 : 10, 4)),
  glass(
    T.glass,
    cut(
      [
        [-0.014, 0],
        [0.014, 0],
        [0, 0.026],
      ],
      0.012,
      0.002,
      fine,
    )
      .rotateX(-Math.PI / 2)
      .rotateY(Math.PI / 2)
      .translate(-0.058, 0.15, 0),
  ),
];

const scales: GoodsMaker = (fine, [body = T.teal, bowl = T.white]) => [
  gloss(body, block([0.19, 0.036, 0.2], 0.012, [0, 0.018, 0], fine)),
  stuck('scales', 0.076, 0.028, [0, 0.019, 0.1], T.white),
  gloss(
    T.steel,
    turned(
      fine,
      [
        [0, 0.036],
        [0.075, 0.036],
        [0.077, 0.044, 0.002],
        [0, 0.045],
      ],
      { near: 26 },
    ).translate(0, 0, -0.012),
  ),
  gloss(
    bowl,
    turned(
      fine,
      [
        [0, 0.046],
        [0.04, 0.046, 0.004],
        [0.08, 0.075, 0.03],
        [0.092, 0.112],
        [0.089, 0.113],
      ],
      { near: 28, ease: 3 },
    ).translate(0, 0, -0.012),
  ),
  matte(
    T.cream,
    turned(
      fine,
      [
        [0.089, 0.113],
        [0.084, 0.1],
        [0.05, 0.106, 0.03],
        [0, 0.118],
      ],
      { near: 28 },
    ).translate(0, 0, -0.012),
  ),
];

const cutlery: GoodsMaker = (fine, [grip = T.forest, tray = T.oak]) => {
  const handle = (x: number, z: number): Piece =>
    gloss(grip, laid(board(fine, [0.013, 0.09, 0.009], 0.005, 0.003), 0.018).translate(x, 0, z));
  const stem = (x: number): Piece =>
    gloss(T.steel, box(false, [0.006, 0.004, 0.05], 0, [x, 0.018, -0.012]));
  const tines = fine ? [-0.0075, -0.0025, 0.0025, 0.0075] : [-0.006, 0.006];
  const spoon = (x: number, k: number): Piece =>
    gloss(
      T.chrome,
      turned(
        fine,
        [
          [0, 0],
          [0.008 * k, 0.002, 0.003],
          [0.0125 * k, 0.007],
          [0, 0.006],
        ],
        { deep: 1.6, near: 12, far: 5 },
      ).translate(x, 0.0135, -0.05),
    );
  return [
    matte(
      tray,
      laid(
        cut(roundedRect(0.2, 0.24, 0.012, fine ? 2 : 1), 0.034, 0.004, fine, [
          roundedRect(0.18, 0.22, 0.008, fine ? 2 : 1),
        ]),
        0.017,
      ),
    ),
    matte(T.cream, box(false, [0.19, 0.006, 0.23], 0, [0, 0.01, 0])),
    ...[-0.066, -0.022, 0.022, 0.066].flatMap((x) => [handle(x, 0.05), ...(fine ? [stem(x)] : [])]),
    ...tines.map((dx) =>
      gloss(T.chrome, box(false, [0.0024, 0.003, 0.034], 0, [-0.066 + dx, 0.0165, -0.07])),
    ),
    gloss(T.chrome, box(fine, [0.02, 0.004, 0.018], 0.0015, [-0.066, 0.016, -0.046])),
    gloss(
      T.chrome,
      laid(
        cut(
          [
            [-0.007, 0],
            [0.007, 0],
            [0.007, 0.05],
            [-0.002, 0.064],
            [-0.007, 0.05],
          ],
          0.003,
          0.0008,
          fine,
        ),
        0.0155,
      ).translate(-0.022, 0, -0.034),
    ),
    spoon(0.022, 1.15),
    spoon(0.066, 0.85),
  ];
};

const foodContainers: GoodsMaker = (
  fine,
  [lid = T.tomato, second = T.cobalt, third = T.mustard],
) => {
  const one = (w: number, h: number, d: number, at: At, tone: string, fill: string): Piece[] => [
    glass(T.glass, block([w, h, d], 0.012, [at[0], at[1] + h / 2, at[2]], fine, 1)),
    matte(
      fill,
      box(fine, [w - 0.014, h * 0.55, d - 0.014], 0.008, [at[0], at[1] + h * 0.32, at[2]]),
    ),
    gloss(tone, box(fine, [w + 0.008, 0.014, d + 0.008], 0.005, [at[0], at[1] + h + 0.005, at[2]])),
  ];
  return [
    ...one(0.2, 0.075, 0.14, [0, 0, 0], lid, T.ochre),
    ...one(0.16, 0.058, 0.12, [-0.012, 0.088, 0], second, T.leaf),
    /* The lid that fits none of them. */
    ...one(0.1, 0.05, 0.1, [0.004, 0.158, 0], third, T.brick),
    gloss(
      T.sky,
      set(board(fine, [0.13, 0.1, 0.012], 0.014, 0.004), [0.13, 0.05, 0.03], [-0.2, -0.3, 0.06]),
    ),
  ];
};

const filterJug: GoodsMaker = (fine, [body = T.cobalt, water = T.sky]) => {
  const how = { deep: 0.62, square: 3, near: 24 };
  return [
    glass(
      T.glass,
      turned(
        fine,
        [
          [0, 0],
          [0.07, 0, 0.01],
          [0.086, 0.2],
          [0, 0.2],
        ],
        how,
      ),
    ),
    gloss(
      water,
      turned(
        fine,
        [
          [0, 0.006],
          [0.066, 0.006, 0.008],
          [0.073, 0.11],
          [0, 0.11],
        ],
        { ...how, ease: 1 },
      ),
    ),
    gloss(
      body,
      turned(
        fine,
        [
          [0, 0.128],
          [0.02, 0.112],
          [0.026, 0.15],
          [0.076, 0.16],
          [0.08, 0.2],
          [0, 0.2],
        ],
        { ...how, ease: 0 },
      ),
    ),
    gloss(
      body,
      turned(
        fine,
        [
          [0.088, 0.196],
          [0.09, 0.212, 0.005],
          [0.03, 0.222],
          [0, 0.222],
        ],
        how,
      ),
    ),
    gloss(
      body,
      wire(
        fine,
        [
          [0.082, 0.206, 0],
          [0.128, 0.2, 0],
          [0.126, 0.07, 0],
          [0.076, 0.056, 0],
        ],
        0.0095,
        16,
      ),
    ),
    gloss(T.white, box(fine, [0.036, 0.008, 0.022], 0.003, [-0.02, 0.222, 0])),
  ];
};

/** A roll standing on end in a printed sleeve, its loose end out. */
const binLiners: GoodsMaker = (fine, [bag = T.black, sleeve = T.leafLight]) => [
  matte(
    bag,
    turned(
      fine,
      [
        [0.014, 0],
        [0.041, 0, 0.003],
        [0.041, 0.17, 0.003],
        [0.014, 0.17],
        [0.014, 0.15],
      ],
      { near: 24, ease: 1 },
    ),
  ),
  matte(sleeve, drum(fine, 0.0418, 0.08, 0.0005, { near: 24 }).translate(0, 0.045, 0)),
  print('liners', wrapped(0.0418, 0.05, 0.12, 1.5, fine ? 8 : 3).rotateY(-0.16), sleeve),
  matte(
    bag,
    sheet(fine ? 6 : 2, 1, (u, v) => [0.02 + u * 0.05, 0.004 + v * 0.162, 0.036 - u * u * 0.02]),
  ),
  matte(
    bag,
    sheet(fine ? 6 : 2, 1, (u, v) => [
      0.07 - u * 0.05,
      0.004 + v * 0.162,
      0.0355 - (1 - u) * (1 - u) * 0.02,
    ]),
  ),
  gloss(
    T.tomato,
    wire(
      fine,
      [
        [0.064, 0.02, 0.018],
        [0.078, 0.05, 0.02],
        [0.078, 0.12, 0.02],
        [0.064, 0.15, 0.018],
      ],
      0.0022,
      8,
    ),
  ),
];

const foil: GoodsMaker = (fine, [card = T.cobalt]) => {
  const [w, h, d] = [0.32, 0.056, 0.056];
  return [
    matte(card, box(fine, [w, h, d], 0.003, [0, h / 2, 0])),
    stuck('foil', 0.19, 0.0475, [-0.05, h / 2 - 0.002, d / 2], T.white),
    matte(
      card,
      set(box(fine, [w, 0.05, 0.003], 0.001, [0, 0.025, 0]), [0, h, -d / 2 + 0.002], [-0.35, 0, 0]),
    ),
    gloss(
      T.chrome,
      bar(fine, [-w / 2 + 0.012, h - 0.004, 0], [w / 2 - 0.012, h - 0.004, 0], 0.021, 16),
    ),
    gloss(
      T.chrome,
      sheet(fine ? 10 : 3, fine ? 4 : 1, (u, v) => [
        (u - 0.5) * (w - 0.03),
        h + 0.016 - v * v * 0.013 + Math.sin(u * 31) * 0.0014 * v,
        0.006 + v * (0.022 + 0.006 * Math.sin(u * 23)),
      ]),
    ),
  ];
};

const teaTowels: GoodsMaker = (fine, [first = T.tomato, second = T.cobalt]) => {
  const pile: [string, number][] = [
    [second, 0],
    [T.white, 0.024],
    [first, 0.048],
  ];
  return [
    ...pile.flatMap(([tone, lift], i) =>
      folded(fine, [0.2, 0.026, 0.15], [0, lift, 0], (i - 1) * 0.05).map((shape) =>
        matte(tone, shape),
      ),
    ),
    patch('gingham', 0.19, 0.135, [0, 0.0745, -0.006], first, 0.05),
    matte(T.paper, box(fine, [0.03, 0.078, 0.154], 0.006, [-0.05, 0.0375, 0.0])),
  ];
};

export const LARDER = {
  'non-stick-pan': nonStick,
  'baking-tray': bakingTray,
  'mixing-bowl': mixingBowl,
  'chopping-board': choppingBoard,
  'kitchen-knife': kitchenKnife,
  'knife-block': knifeBlock,
  'wooden-spoons': woodenSpoons,
  'spatula-set': spatulas,
  'can-opener': tinOpener,
  'peeler-tool': peeler,
  'grater-box': grater,
  'sieve-mesh': sieve,
  'colander-plastic': colander,
  'measuring-jug': measuringJug,
  'kitchen-scales': scales,
  'cutlery-set': cutlery,
  'food-containers': foodContainers,
  'water-filter-jug': filterJug,
  'bin-liners': binLiners,
  'foil-roll': foil,
  'tea-towels': teaTowels,
} as const;
