/**
 * The odd shelf: things nobody needs and every flat has. Metres, standing on
 * zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, cut, dice, flat, hoop, leaf, roundel, seated, set, spun } from './form.ts';
import { around, bar, board, box, drum, facing, laid, stuck, token, turned, wire } from './kit.ts';
import { glass, glow, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';
import { key } from './tools.ts';

const trafficCone: GoodsMaker = (fine, [body = T.tomato, band = T.white]) => [
  matte(body, box(fine, [0.24, 0.022, 0.24], 0.007, [0, 0.011, 0])),
  matte(
    body,
    seated(
      turned(
        fine,
        [
          [0.092, 0.02],
          [0.084, 0.034],
          [0.026, 0.33, 0.008],
          [0.02, 0.334],
          [0.019, 0.322],
        ],
        { near: 28, far: 11 },
      ),
      0.33,
      0.14,
    ),
  ),
  ...(
    [
      [0.12, 0.17],
      [0.225, 0.262],
    ] as const
  ).map(([a, b]) =>
    gloss(
      band,
      turned(
        fine,
        [
          [0.085 - (a - 0.034) * 0.196, a],
          [0.085 - (b - 0.034) * 0.196, b],
        ],
        { near: 28, far: 11, ease: 0 },
      ),
    ),
  ),
  /* It came home in this. */
  matte(
    T.cobalt,
    turned(
      fine,
      [
        [0.032, 0.3],
        [0.044, 0.304, 0.004],
        [0.04, 0.342, 0.016],
        [0, 0.366],
      ],
      { near: 18, far: 8 },
    ),
  ),
  matte(
    T.white,
    spun(
      [
        [0, 0],
        [0.012, 0.004],
        [0.014, 0.014],
        [0, 0.026],
      ],
      fine ? 12 : 6,
    ).translate(0, 0.356, 0),
  ),
];

const oldKey: GoodsMaker = (fine, [metal = T.copper, tag = T.cream]) => [
  ...key(fine, metal, [0, 0, 0], 0.5, 1.7),
  matte(
    T.tomato,
    wire(
      fine,
      [
        [0.012, 0.012, 0.02],
        [0.05, 0.008, 0.03],
        [0.08, 0.006, 0.02],
      ],
      0.0018,
      8,
    ),
  ),
  matte(
    tag,
    set(
      laid(
        cut(
          [
            [-0.036, -0.02],
            [0.026, -0.02],
            [0.038, 0],
            [0.026, 0.02],
            [-0.036, 0.02],
          ],
          0.0024,
          0,
          false,
        ),
      ),
      [0.112, 0.0014, 0.016],
      [0, Math.PI + 0.1, 0],
    ),
  ),
  print(
    'notThis',
    set(flat(0.05, 0.025, [0, 0, 0]).rotateX(-Math.PI / 2), [0.114, 0.003, 0.016], [0, 0.1, 0]),
    T.paper,
  ),
];

const stoppedClock: GoodsMaker = (fine, [body = T.brick, metal = T.brass]) => [
  gloss(
    body,
    facing(
      turned(
        fine,
        [
          [0, -0.034],
          [0.07, -0.034, 0.012],
          [0.082, 0, 0.01],
          [0.078, 0.026, 0.004],
          [0.07, 0.028],
        ],
        { near: 30, far: 12 },
      ),
      [0, 0.1, 0],
    ),
  ),
  print('clock', roundel(0.071, fine ? 28 : 12, [0, 0.1, 0.0266]), T.white),
  ...(
    [
      [0.036, 0.0062, 2.3],
      [0.054, 0.0044, -0.86],
    ] as const
  ).map(([long, wide, turn]) =>
    gloss(
      T.black,
      set(
        box(false, [wide, long, 0.002], 0, [0, long / 2 - 0.006, 0]),
        [0, 0.1, 0.029],
        [0, 0, turn],
      ),
    ),
  ),
  gloss(
    metal,
    hoop(0.074, 0.0046, 0, fine ? 32 : 10, fine ? 5 : 3)
      .rotateX(Math.PI / 2)
      .translate(0, 0.1, 0.026),
  ),
  ...[-1, 1].flatMap((side): Piece[] => [
    gloss(
      metal,
      set(
        turned(
          fine,
          [
            [0.03, 0],
            [0.026, 0.016, 0.01],
            [0, 0.026],
          ],
          { near: 18, far: 7 },
        ),
        [side * 0.045, 0.166, 0],
        [0, 0, -side * 0.5],
      ),
    ),
    gloss(metal, bar(fine, [side * 0.042, 0.032, 0], [side * 0.062, 0, 0.004], 0.0066, 8)),
  ]),
  gloss(
    metal,
    wire(
      fine,
      [
        [-0.026, 0.186, 0],
        [-0.018, 0.212, 0],
        [0.018, 0.212, 0],
        [0.026, 0.186, 0],
      ],
      0.0042,
      12,
    ),
  ),
  /* The crack. */
  ...(fine
    ? [
        gloss(T.graphite, bar(true, [0.02, 0.146, 0.0292], [0.034, 0.128, 0.0292], 0.0009, 3)),
        gloss(T.graphite, bar(true, [0.034, 0.128, 0.0292], [0.03, 0.116, 0.0292], 0.0009, 3)),
        gloss(T.graphite, bar(true, [0.034, 0.128, 0.0292], [0.052, 0.122, 0.0292], 0.0009, 3)),
      ]
    : []),
];

const bottleCaps: GoodsMaker = (fine, [lid = T.mustard]) => {
  const roll = dice(83);
  const tones = [T.tomato, T.cobalt, T.mustard, T.leaf, T.white, T.teal];
  const cap = (at: At, turn: At, i: number): Piece =>
    gloss(
      tones[i % tones.length] ?? lid,
      set(
        turned(
          false,
          [
            [0.015, 0],
            [0.0135, 0.006],
            [0, 0.0072],
          ],
          { far: fine ? 9 : 5, ease: 0 },
        ),
        at,
        turn,
      ),
    );
  return [
    glass(
      T.glass,
      turned(
        fine,
        [
          [0, 0],
          [0.056, 0, 0.008],
          [0.058, 0.12, 0.014],
          [0.044, 0.14],
          [0.044, 0.15],
        ],
        { near: 26 },
      ),
    ),
    ...Array.from({ length: fine ? 40 : 9 }, (_, i) => {
      const a = roll() * Math.PI * 2;
      const level = Math.floor(i / (fine ? 8 : 2));
      const r = 0.022 + roll() * 0.018;
      return cap(
        [Math.sin(a + i) * r, 0.0155 + level * 0.0145 + roll() * 0.004, Math.cos(a + i) * r],
        [roll() * 1.8 - 0.9, roll() * 6, roll() * 1.8 - 0.9],
        i,
      );
    }),
    gloss(lid, drum(fine, 0.049, 0.02, 0.004, { near: 24 }).translate(0, 0.144, 0)),
    cap([0.076, 0, 0.03], [0, 0, 0], 0),
    cap([0.084, 0, 0.062], [0, 0.4, 0], 1),
  ];
};

const ticketStub: GoodsMaker = (fine, [card = T.mustard, base = T.walnut]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0.012, 0], [-0.16, 0, 0]);
  const torn = Array.from({ length: 9 }, (_, i): [number, number] => [
    0.075 + (i % 2) * 0.006,
    (i / 8) * 0.074,
  ]);
  return [
    matte(card, lean(cut([[-0.075, 0], ...torn, [-0.075, 0.074]], 0.0026, 0, false))),
    print('stub', lean(flat(0.13, 0.065, [-0.004, 0.037, 0.0016])), T.paper),
    gloss(base, box(fine, [0.13, 0.02, 0.044], 0.005, [0, 0.01, 0])),
  ];
};

const snowGlobe: GoodsMaker = (fine, [base = T.brick, roof = T.tomato]) => {
  const roll = dice(89);
  const r = 0.062;
  const c = 0.09;
  return [
    gloss(
      base,
      turned(
        fine,
        [
          [0, 0],
          [0.058, 0, 0.006],
          [0.05, 0.036, 0.006],
          [0, 0.036],
        ],
        { near: 26 },
      ),
    ),
    ...(fine ? [gloss(T.brass, hoop(0.053, 0.0026, 0.03, 26, 4))] : []),
    glass(
      T.glass,
      spun(
        Array.from({ length: fine ? 12 : 6 }, (_, i): [number, number] => {
          const a = 0.62 + (i / (fine ? 11 : 5)) * (Math.PI - 0.62);
          return [Math.sin(a) * r, c - Math.cos(a) * r];
        }),
        fine ? 24 : 10,
      ),
    ),
    matte(
      T.white,
      turned(
        fine,
        [
          [0.042, 0.038],
          [0.034, 0.05, 0.01],
          [0, 0.056],
        ],
        { near: 18, far: 8 },
      ),
    ),
    /* The flat, one window lit. */
    matte(T.cream, box(fine, [0.034, 0.034, 0.028], 0.002, [0, 0.068, 0])),
    matte(
      roof,
      cut(
        [
          [-0.022, 0],
          [0.022, 0],
          [0, 0.02],
        ],
        0.034,
        0.001,
        fine,
      ).translate(0, 0.085, 0),
    ),
    glow(T.bulb, box(false, [0.009, 0.011, 0.002], 0, [-0.008, 0.072, 0.0142])),
    matte(T.walnut, box(false, [0.009, 0.018, 0.002], 0, [0.008, 0.06, 0.0142])),
    matte(
      T.leaf,
      turned(
        fine,
        [
          [0.011, 0],
          [0, 0.036],
        ],
        { near: 7, far: 5, ease: 0 },
      ).translate(0.03, 0.05, 0.008),
    ),
    ...Array.from({ length: fine ? 16 : 4 }, () => {
      const a = roll() * 6.28;
      const q = 0.02 + roll() * 0.026;
      return matte(
        T.white,
        box(false, [0.0028, 0.0028, 0.0028], 0, [
          Math.sin(a) * q,
          0.08 + roll() * 0.05,
          Math.cos(a) * q,
        ]),
      );
    }),
    stuck('mine', 0.044, 0.022, [0, 0.018, 0.0535], T.paper),
  ];
};

const rubberDuck: GoodsMaker = (fine, [body = T.lemon, bill = T.tomato]) => [
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0],
        [0.04, 0.002, 0.014],
        [0.054, 0.026, 0.02],
        [0.04, 0.054, 0.02],
        [0, 0.062],
      ],
      { deep: 1.24, near: 24, ease: 4 },
    ),
  ),
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0],
        [0.012, 0.004, 0.008],
        [0, 0.046],
      ],
      { near: 12, far: 6 },
    )
      .rotateX(-0.9)
      .translate(0, 0.032, -0.046),
  ),
  gloss(
    body,
    spun(
      Array.from({ length: fine ? 10 : 6 }, (_, i): [number, number] => {
        const a = (i / (fine ? 9 : 5)) * Math.PI;
        return [Math.sin(a) * 0.034, 0.086 - Math.cos(a) * 0.034];
      }),
      fine ? 20 : 9,
    ).translate(0, 0, 0.022),
  ),
  gloss(
    bill,
    turned(
      fine,
      [
        [0, 0],
        [0.018, 0.004, 0.006],
        [0.012, 0.018, 0.008],
        [0, 0.022],
      ],
      { deep: 0.44, near: 14, far: 6 },
    )
      .rotateX(Math.PI / 2)
      .translate(0, 0.08, 0.05),
  ),
  ...[-1, 1].flatMap((side) => [
    gloss(
      T.black,
      spun(
        [
          [0, -0.0052],
          [0.0046, 0],
          [0, 0.0052],
        ],
        fine ? 9 : 5,
      ).translate(side * 0.0145, 0.094, 0.0505),
    ),
    gloss(
      body,
      set(
        turned(
          fine,
          [
            [0, 0],
            [0.018, 0.012, 0.01],
            [0.01, 0.042, 0.01],
            [0, 0.046],
          ],
          { deep: 0.4, near: 12, far: 6 },
        ),
        [side * 0.05, 0.034, 0.012],
        [-1.3, side * 0.12, 0],
      ),
    ),
  ]),
  /* A hat. It is that sort of duck. */
  gloss(
    T.black,
    turned(
      fine,
      [
        [0, 0],
        [0.024, 0],
        [0.024, 0.003],
        [0.015, 0.003],
        [0.0155, 0.026, 0.001],
        [0, 0.026],
      ],
      { near: 18, far: 7, ease: 1 },
    )
      .rotateZ(-0.16)
      .translate(0.004, 0.115, 0.02),
  ),
];

const gnome: GoodsMaker = (fine, [hat = T.tomato, coat = T.cobalt]) => [
  gloss(
    T.black,
    cut(
      [
        [-0.03, 0],
        [0.03, 0],
        [0.034, 0.016],
        [-0.034, 0.016],
      ],
      0.06,
      0.006,
      fine,
    ).translate(0, 0, 0.012),
  ),
  gloss(
    coat,
    turned(
      fine,
      [
        [0, 0.012],
        [0.05, 0.014, 0.012],
        [0.054, 0.05, 0.02],
        [0.034, 0.11, 0.02],
        [0, 0.114],
      ],
      { deep: 0.86, near: 24, ease: 3 },
    ),
  ),
  gloss(
    T.black,
    turned(
      fine,
      [
        [0.0535, 0.05],
        [0.0515, 0.064],
      ],
      { deep: 0.87, near: 24, ease: 0 },
    ),
  ),
  ...(fine ? [gloss(T.brass, box(true, [0.02, 0.016, 0.006], 0.002, [0, 0.057, 0.0455]))] : []),
  gloss(
    T.clay,
    turned(
      fine,
      [
        [0, 0.1],
        [0.03, 0.108, 0.012],
        [0.028, 0.142, 0.012],
        [0, 0.148],
      ],
      { near: 18, far: 8 },
    ),
  ),
  matte(
    T.white,
    cut(
      [
        [-0.03, 0.134],
        [0.03, 0.134],
        [0.034, 0.112],
        [0.02, 0.084],
        [0.004, 0.062],
        [-0.016, 0.086],
        [-0.034, 0.112],
      ],
      0.022,
      0.008,
      fine,
    ).translate(0, 0, 0.024),
  ),
  gloss(
    T.blush,
    spun(
      [
        [0, -0.0085],
        [0.0075, -0.003],
        [0.0075, 0.004],
        [0, 0.0085],
      ],
      fine ? 10 : 5,
    ).translate(0, 0.134, 0.038),
  ),
  ...[-0.012, 0.012].map((x) =>
    gloss(
      T.black,
      spun(
        [
          [0, -0.0036],
          [0.0034, 0],
          [0, 0.0036],
        ],
        6,
      ).translate(x, 0.143, 0.0285),
    ),
  ),
  gloss(
    hat,
    turned(
      fine,
      [
        [0.038, 0.142],
        [0.036, 0.152, 0.006],
        [0.018, 0.2, 0.02],
        [0, 0.25],
      ],
      { near: 22, far: 8 },
    ),
  ),
  ...[-1, 1].map((side) =>
    gloss(
      coat,
      wire(
        fine,
        [
          [side * 0.036, 0.102, 0],
          [side * 0.058, 0.078, 0.014],
          [side * 0.034, 0.06, 0.044],
        ],
        0.0115,
        8,
      ),
    ),
  ),
  /* Fishing in nothing, with a red float to prove it. */
  gloss(
    T.tomato,
    drum(fine, 0.0085, 0.015, 0.003, { near: 10, far: 3 }).translate(0.074, 0.02, 0.12),
  ),
  gloss(T.oak, bar(fine, [0.03, 0.05, 0.036], [0.074, 0.205, 0.118], 0.0046, 7)),
  matte(T.white, bar(false, [0.074, 0.204, 0.118], [0.074, 0.03, 0.12], 0.0014, 3)),
];

const lavaLamp: GoodsMaker = (fine, [liquid = T.plum, wax = T.tomato, metal = T.brass]) => {
  const blob = (y: number, r: number, k: number, x = 0): Piece =>
    glow(
      wax,
      spun(
        Array.from({ length: fine ? 8 : 5 }, (_, i): [number, number] => {
          const a = (i / (fine ? 7 : 4)) * Math.PI;
          return [Math.sin(a) * r, y - Math.cos(a) * r * k];
        }),
        fine ? 14 : 7,
      ).translate(x, 0, 0),
    );
  return [
    gloss(
      metal,
      turned(
        fine,
        [
          [0, 0],
          [0.05, 0, 0.004],
          [0.034, 0.058, 0.01],
          [0.044, 0.086, 0.003],
          [0, 0.086],
        ],
        { near: 26 },
      ),
    ),
    glass(
      liquid,
      turned(
        fine,
        [
          [0.043, 0.084],
          [0.05, 0.12, 0.03],
          [0.028, 0.236],
          [0, 0.236],
        ],
        { near: 24 },
      ),
    ),
    blob(0.1, 0.038, 0.5),
    blob(0.142, 0.019, 1.4, 0.006),
    blob(0.182, 0.014, 1.1, -0.008),
    blob(0.216, 0.016, 0.8, 0.002),
    gloss(
      metal,
      turned(
        fine,
        [
          [0.0295, 0.23],
          [0.021, 0.274, 0.004],
          [0, 0.276],
        ],
        { near: 22 },
      ),
    ),
  ];
};

const discoBall: GoodsMaker = (fine, [first = T.chrome, second = T.steel, third = T.sky]) => {
  const r = 0.094;
  const c = 0.128;
  const rows = fine ? 9 : 5;
  const out: Piece[] = [];
  for (let i = 0; i < rows; i += 1) {
    const a = ((i + 0.5) / rows) * Math.PI;
    const n = Math.max(4, Math.round(Math.sin(a) * (fine ? 18 : 8)));
    const tall = (Math.PI * r) / rows;
    const wide = (2 * Math.PI * r * Math.sin(a)) / n;
    for (let k = 0; k < n; k += 1) {
      const b = (k / n) * Math.PI * 2 + i * 0.4;
      const tone = [first, second, first, third][(k * 3 + i * 5) % 4] ?? first;
      const tile = flat(wide * 0.93, tall * 0.93, [0, 0, r]);
      out.push(
        gloss(
          tone,
          tile
            .rotateX(a - Math.PI / 2)
            .rotateY(b)
            .translate(0, c, 0),
        ),
      );
    }
  }
  return [
    gloss(
      T.graphite,
      spun(
        [
          [0, c - r * 0.97],
          [r * 0.7, c - r * 0.68],
          [r * 0.97, c],
          [r * 0.7, c + r * 0.68],
          [0, c + r * 0.97],
        ],
        fine ? 16 : 8,
      ),
    ),
    ...out,
    gloss(
      T.brass,
      drum(fine, 0.014, 0.014, 0.003, { near: 12, far: 6 }).translate(0, c + r - 0.002, 0),
    ),
    gloss(
      T.brass,
      hoop(0.008, 0.002, 0, fine ? 12 : 6, 4)
        .rotateX(Math.PI / 2)
        .translate(0, c + r + 0.019, 0),
    ),
    gloss(
      T.black,
      turned(
        fine,
        [
          [0, 0],
          [0.05, 0, 0.003],
          [0.044, 0.02, 0.004],
          [0.036, 0.048],
          [0.03, 0.02],
          [0, 0.02],
        ],
        { near: 24 },
      ),
    ),
  ];
};

const neonSign: GoodsMaker = (fine, [light = T.neonPink, back = T.ink]) => {
  /* NAP, bent in one tube to a letter. */
  const stroke = (points: readonly (readonly [number, number])[]): Piece[] =>
    points.slice(1).map(([x, y], i) => {
      const [px, py] = points[i] ?? [x, y];
      return glow(light, bar(fine, [px, py, 0.026], [x, y, 0.026], 0.0062, 7));
    });
  const lean = (piece: Piece): Piece => ({
    ...piece,
    shape: set(piece.shape, [0, 0, 0], [-0.12, 0, 0]),
  });
  const [lo, hi] = [0.05, 0.142];
  const bowl = Array.from({ length: fine ? 8 : 4 }, (_, i): [number, number] => {
    const a = (i / (fine ? 7 : 3)) * Math.PI - Math.PI / 2;
    return [0.094 + Math.cos(a) * 0.027, 0.118 + Math.sin(a) * 0.024];
  });
  return [
    ...[
      gloss(back, board(fine, [0.3, 0.17, 0.012], 0.02, 0.004, [0, 0.096, 0])),
      ...stroke([
        [-0.116, lo],
        [-0.116, hi],
        [-0.068, lo],
        [-0.068, hi],
      ]),
      ...stroke([
        [-0.034, lo],
        [-0.002, hi],
        [0.03, lo],
      ]),
      ...stroke([
        [-0.02, 0.082],
        [0.016, 0.082],
      ]),
      ...stroke([
        [0.07, lo],
        [0.07, hi],
      ]),
      ...stroke([[0.07, 0.142], ...bowl.reverse(), [0.07, 0.094]]),
      ...(
        [
          [-0.116, 0.1],
          [-0.068, 0.1],
          [0.07, 0.07],
          [-0.002, 0.082],
        ] as const
      ).map(([x, y]) => gloss(T.chrome, bar(false, [x, y, 0.004], [x, y, 0.024], 0.0024, 4))),
    ].map(lean),
    matte(
      T.black,
      wire(
        fine,
        [
          [0.12, 0.04, -0.012],
          [0.15, 0.006, -0.03],
          [0.1, 0.004, -0.06],
          [0.02, 0.004, -0.05],
        ],
        0.0032,
        12,
      ),
    ),
    ...[-0.1, 0.1].map((x) =>
      gloss(T.chrome, box(fine, [0.02, 0.014, 0.07], 0.004, [x, 0.007, 0])),
    ),
  ];
};

const fakePlant: GoodsMaker = (fine, [glaze = T.white, green = T.leafLight]) => {
  const n = fine ? 11 : 6;
  return [
    gloss(
      glaze,
      turned(
        fine,
        [
          [0, 0],
          [0.046, 0, 0.004],
          [0.052, 0.08, 0.004],
          [0.047, 0.08],
          [0.044, 0.072],
        ],
        { square: 5, near: 28, far: 12 },
      ),
    ),
    matte(
      T.stone,
      turned(
        fine,
        [
          [0.047, 0.072],
          [0, 0.076],
        ],
        { square: 5, near: 20, far: 8, ease: 0 },
      ),
    ),
    ...Array.from({ length: n }, (_, i) =>
      leaf(0.13 - (i % 3) * 0.02, 0.044, 0.5, fine, 0.1, 4).map((shape) =>
        gloss(green, set(shape, [0, 0.074, 0], [0.24 + (i % 3) * 0.3, i * 2.4, 0])),
      ),
    ).flat(),
    /* The price is still on it. */
    matte(T.white, bar(false, [0.03, 0.15, 0.03], [0.056, 0.106, 0.052], 0.0009, 3)),
    matte(
      T.tomato,
      set(board(fine, [0.04, 0.034, 0.002], 0.005, 0), [0.058, 0.09, 0.054], [0, 0.3, 0.14]),
    ),
    print(
      'realish',
      set(flat(0.034, 0.017, [0, 0, 0.0016]), [0.058, 0.09, 0.054], [0, 0.3, 0.14]),
      T.paper,
    ),
  ];
};

const noveltyMug: GoodsMaker = (fine, [glaze = T.white, inside = T.tomato]) => [
  gloss(
    glaze,
    seated(
      turned(
        fine,
        [
          [0, 0],
          [0.046, 0, 0.006],
          [0.05, 0.1, 0.002],
          [0.047, 0.104, 0.002],
          [0.044, 0.1],
        ],
        { near: 28 },
      ),
      0.1,
      0.1,
    ),
  ),
  gloss(
    inside,
    turned(
      fine,
      [
        [0.045, 0.101],
        [0.042, 0.012, 0.01],
        [0, 0.01],
      ],
      { near: 24 },
    ),
  ),
  around(fine, 'okayest', 0.0496, 0.016, 0.088, 1.45, T.paper),
  gloss(
    inside,
    wire(
      fine,
      [
        [0.047, 0.082, 0],
        [0.084, 0.078, 0],
        [0.086, 0.034, 0],
        [0.046, 0.024, 0],
      ],
      0.0078,
      16,
    ),
  ),
];

const fridgeMagnets: GoodsMaker = (
  fine,
  [door = T.steel, first = T.tomato, second = T.mustard],
) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.16, 0, 0]);
  return [
    gloss(door, lean(board(fine, [0.2, 0.22, 0.01], 0.01, 0.003, [0, 0.11, 0]))),
    matte(
      T.paper,
      lean(board(false, [0.11, 0.13, 0.001], 0.002, 0, [-0.02, 0.1, 0.0062]).rotateZ(0.03)),
    ),
    print('rentNote', lean(flat(0.1, 0.1, [-0.02, 0.1, 0.0072]).rotateZ(0.03)), T.paper),
    gloss(
      first,
      lean(
        facing(
          turned(
            fine,
            [
              [0.017, 0],
              [0.015, 0.01, 0.004],
              [0, 0.012],
            ],
            { near: 18, far: 7 },
          ),
          [-0.02, 0.158, 0.007],
        ),
      ),
    ),
    ...[0, 1, 2, 3, 4].map((i) =>
      gloss(
        second,
        lean(
          facing(
            turned(
              fine,
              [
                [0.0085, 0],
                [0.007, 0.007, 0.002],
                [0, 0.008],
              ],
              { near: 10, far: 5 },
            ),
            [
              0.07 + Math.cos((i / 5) * 6.28) * 0.0115,
              0.17 + Math.sin((i / 5) * 6.28) * 0.0115,
              0.005,
            ],
          ),
        ),
      ),
    ),
    gloss(
      T.walnut,
      lean(facing(drum(fine, 0.0065, 0.011, 0.002, { near: 10, far: 5 }), [0.07, 0.17, 0.005])),
    ),
    gloss(
      T.cobalt,
      lean(
        cut(
          [
            [-0.014, -0.012],
            [0.014, -0.012],
            [0.014, 0.006],
            [0, 0.018],
            [-0.014, 0.006],
          ],
          0.008,
          0.002,
          fine,
        ).translate(0.07, 0.11, 0.009),
      ),
    ),
    gloss(T.leaf, lean(board(fine, [0.036, 0.018, 0.008], 0.006, 0.002, [0.068, 0.062, 0.009]))),
  ];
};

const windChime: GoodsMaker = (fine, [wood = T.walnut, metal = T.brass]) => {
  const n = 6;
  const y = 0.3;
  return [
    gloss(wood, drum(fine, 0.056, 0.014, 0.004, { near: 24 }).translate(0, y, 0)),
    ...Array.from({ length: n }, (_, i): Piece[] => {
      const a = (i / n) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * 0.042, Math.cos(a) * 0.042];
      const long = 0.13 + i * 0.016;
      return [
        gloss(metal, bar(fine, [x, y - 0.03, z], [x, y - 0.03 - long, z], 0.0066, 9)),
        matte(T.white, bar(false, [x, y, z], [x, y - 0.03, z], 0.0012, 3)),
      ];
    }).flat(),
    matte(T.white, bar(false, [0, y, 0], [0, 0.07, 0], 0.001, 3)),
    gloss(wood, drum(fine, 0.022, 0.01, 0.003, { near: 16, far: 5 }).translate(0, 0.17, 0)),
    matte(
      T.tomato,
      cut(
        [
          [-0.018, 0],
          [0.018, 0],
          [0.024, 0.034],
          [0, 0.05],
          [-0.024, 0.034],
        ],
        0.005,
        0.0015,
        fine,
      ).translate(0, 0.036, 0),
    ),
    gloss(
      T.white,
      hoop(0.011, 0.002, 0, fine ? 12 : 6, fine ? 4 : 3)
        .rotateX(Math.PI / 2)
        .translate(0, y + 0.024, 0),
    ),
    /* Its own bracket, so it can stand in a shop. */
    gloss(
      T.black,
      wire(
        fine,
        [
          [0, y + 0.036, 0],
          [0, y + 0.05, -0.03],
          [0, y + 0.04, -0.085],
          [0, 0.01, -0.085],
        ],
        0.0055,
        14,
      ),
    ),
    gloss(T.black, box(fine, [0.13, 0.012, 0.1], 0.004, [0, 0.006, -0.055])),
  ];
};

const moneyJar: GoodsMaker = (fine, [lid = T.tomato]) => {
  const roll = dice(97);
  return [
    glass(
      T.glass,
      turned(
        fine,
        [
          [0, 0],
          [0.056, 0, 0.01],
          [0.058, 0.12, 0.014],
          [0.045, 0.142],
          [0.045, 0.152],
        ],
        { near: 26 },
      ),
    ),
    /* Not much in it. */
    ...Array.from({ length: fine ? 14 : 5 }, (_, i) => {
      const a = i * 2.4;
      const r = 0.016 + roll() * 0.024;
      return gloss(
        i % 4 === 0 ? T.copper : T.brass,
        set(
          drum(false, 0.0145, 0.004, 0, { far: fine ? 10 : 6 }),
          [Math.sin(a) * r, 0.006 + Math.floor(i / 5) * 0.007, Math.cos(a) * r],
          [(roll() - 0.5) * 0.7, 0, (roll() - 0.5) * 0.7],
        ),
      );
    }),
    gloss(lid, drum(fine, 0.05, 0.02, 0.004, { near: 24 }).translate(0, 0.146, 0)),
    matte(T.black, box(false, [0.036, 0.0015, 0.007], 0, [0, 0.1664, 0])),
    around(fine, 'rentJar', 0.0582, 0.044, 0.116, 1.24, T.paper),
    gloss(
      T.brass,
      set(
        drum(fine, 0.0145, 0.004, 0.001, { near: 14, far: 6 }),
        [0.012, 0.168, 0.002],
        [Math.PI / 2 - 0.1, 0, 0],
      ),
    ),
  ];
};

const record: GoodsMaker = (fine, [sleeve = T.cobalt, second = T.tomato]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.15, 0, 0]);
  const c: At = [0.075, 0.13, -0.001];
  return [
    matte(sleeve, lean(board(fine, [0.24, 0.24, 0.006], 0.002, 0.001, [-0.02, 0.12, 0.002]))),
    print('record', lean(flat(0.234, 0.234, [-0.02, 0.12, 0.0058])), T.white),
    gloss(
      T.black,
      lean(
        facing(drum(fine, 0.112, 0.003, 0.0008, { near: 40, far: 16 }), [
          c[0],
          c[1] - 0.01,
          -0.004,
        ]),
      ),
    ),
    ...(fine
      ? [0.1, 0.085, 0.07].map((r) =>
          gloss(
            T.graphite,
            lean(
              hoop(r, 0.0007, 0, 36, 3)
                .rotateX(Math.PI / 2)
                .translate(c[0], c[1] - 0.01, -0.0008),
            ),
          ),
        )
      : []),
    gloss(
      second,
      lean(facing(drum(fine, 0.036, 0.001, 0, { near: 22, far: 10 }), [c[0], c[1] - 0.01, -0.001])),
    ),
    matte(T.oak, box(fine, [0.28, 0.018, 0.06], 0.005, [0.02, 0.009, -0.006])),
  ];
};

const cassette: GoodsMaker = (fine, [shell = T.mustard, second = T.teal]) => {
  const tape = (tone: string, place: (shape: BufferGeometry) => BufferGeometry): Piece[] => [
    gloss(tone, place(board(fine, [0.13, 0.082, 0.015], 0.006, 0.002, [0, 0.041, 0]))),
    print('cassette', place(flat(0.112, 0.056, [0, 0.048, 0.0085])), T.white),
    gloss(
      tone,
      place(
        cut(
          [
            [-0.04, 0],
            [0.04, 0],
            [0.034, 0.016],
            [-0.034, 0.016],
          ],
          0.019,
          0.001,
          fine,
        ),
      ),
    ),
    ...[-1, 1].map((side) =>
      gloss(
        T.white,
        place(
          facing(
            turned(
              fine,
              [
                [0.0092, 0],
                [0.0092, 0.001],
                [0.0055, 0.001],
                [0.0055, 0],
              ],
              { near: 12, far: 6, ease: 0 },
            ),
            [side * 0.024, 0.046, 0.0084],
          ),
        ),
      ),
    ),
  ];
  return [
    ...tape(shell, (shape) => set(shape, [0.01, 0, 0.012], [-0.2, 0, 0])),
    ...tape(second, (shape) => set(shape, [-0.02, 0.008, -0.022], [-0.24, 0.05, 0.12])),
    /* Wound back in by hand, nearly. */
    matte(
      T.walnut,
      wire(
        fine,
        [
          [0.03, 0.006, 0.02],
          [0.05, 0.004, 0.045],
          [0.076, 0.012, 0.05],
          [0.06, 0.004, 0.066],
          [0.03, 0.004, 0.056],
        ],
        0.0018,
        18,
      ),
    ),
  ];
};

const oldMap: GoodsMaker = (fine, [frame = T.walnut, tape = T.tomato]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.14, 0, 0]);
  return [
    print('oldMap', lean(flat(0.3, 0.2, [0, 0.122, 0.002])), T.white),
    matte(T.vellum, lean(box(false, [0.3, 0.2, 0.003], 0, [0, 0.122, 0]))),
    ...[0.018, 0.226].flatMap((y) => [
      gloss(frame, lean(bar(fine, [-0.166, y, 0.001], [0.166, y, 0.001], 0.0085, 10))),
      ...[-0.168, 0.168].map((x) =>
        gloss(
          T.brass,
          lean(
            spun(
              [
                [0, -0.011],
                [0.01, -0.003],
                [0.01, 0.004],
                [0, 0.011],
              ],
              fine ? 10 : 5,
            ).translate(x, y, 0.001),
          ),
        ),
      ),
    ]),
    matte(
      tape,
      lean(
        wire(
          fine,
          [
            [-0.13, 0.232, 0],
            [0, 0.29, 0],
            [0.13, 0.232, 0],
          ],
          0.002,
          2,
        ),
      ),
    ),
    matte(
      T.card,
      set(box(false, [0.05, 0.19, 0.004], 0, [0, -0.095, 0]), [0, 0.19, -0.034], [0.24, 0, 0]),
    ),
  ];
};

const doorbell: GoodsMaker = (fine, [body = T.brass, card = T.forest]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.14, 0, 0]);
  return [
    matte(card, lean(board(fine, [0.13, 0.19, 0.006], 0.008, 0.001, [0, 0.095, 0]))),
    matte(card, box(fine, [0.13, 0.008, 0.05], 0.002, [0, 0.004, 0])),
    gloss(
      body,
      lean(
        facing(
          turned(
            fine,
            [
              [0.036, 0],
              [0.034, 0.012, 0.004],
              [0.02, 0.018, 0.004],
              [0, 0.018],
            ],
            { near: 26, far: 10 },
          ),
          [0, 0.118, 0.003],
        ),
      ),
    ),
    gloss(
      T.cream,
      lean(
        facing(
          turned(
            fine,
            [
              [0.0135, 0.016],
              [0.012, 0.026, 0.004],
              [0, 0.028],
            ],
            { near: 18, far: 8 },
          ),
          [0, 0.118, 0.003],
        ),
      ),
    ),
    print('bell', lean(flat(0.104, 0.052, [0, 0.042, 0.0042])), T.paper),
  ];
};

const welcomeSign: GoodsMaker = (fine, [wood = T.oak, rope = T.walnut]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.12, 0, 0]);
  return [
    matte(wood, lean(board(fine, [0.28, 0.13, 0.014], 0.012, 0.004, [0, 0.076, 0]))),
    print('mostly', lean(flat(0.22, 0.11, [0, 0.076, 0.0082])), T.paper),
    matte(
      rope,
      lean(
        wire(
          fine,
          [
            [-0.11, 0.128, 0.004],
            [-0.06, 0.18, -0.004],
            [0, 0.206, -0.006],
            [0.06, 0.18, -0.004],
            [0.11, 0.128, 0.004],
          ],
          0.0042,
          14,
        ),
      ),
    ),
    ...[-0.11, 0.11].map((x) =>
      gloss(
        T.brass,
        lean(facing(drum(fine, 0.0066, 0.004, 0.001, { near: 10, far: 5 }), [x, 0.128, 0.006])),
      ),
    ),
    matte(wood, box(fine, [0.2, 0.012, 0.07], 0.004, [0, 0.006, -0.006])),
  ];
};

const coinTray: GoodsMaker = (fine, [glaze = T.teal]) => {
  const roll = dice(101);
  return [
    gloss(
      glaze,
      turned(
        fine,
        [
          [0, 0],
          [0.066, 0, 0.004],
          [0.086, 0.02, 0.008],
          [0.088, 0.024, 0.002],
          [0.082, 0.024],
          [0.062, 0.007],
          [0, 0.007],
        ],
        { deep: 0.74, near: 28, far: 10 },
      ),
    ),
    ...Array.from({ length: fine ? 13 : 5 }, (_, i) => {
      const a = i * 2.39;
      const r = Math.sqrt(i / 13) * 0.05;
      return gloss(
        [T.brass, T.steel, T.copper][i % 3] ?? T.brass,
        set(
          drum(fine, 0.0125 + (i % 3) * 0.0015, 0.0032, 0.0006, { near: 9, far: 5, ease: 0 }),
          [Math.sin(a) * r, 0.0075 + (i % 4) * 0.0034, Math.cos(a) * r * 0.7],
          [(roll() - 0.5) * 0.24, 0, (roll() - 0.5) * 0.24],
        ),
      );
    }),
    ...(fine ? key(true, T.steel, [0.03, 0.02, 0.014], -0.7, 0.6) : []),
    gloss(
      T.tomato,
      laid(token(fine, 0.012, 0.012, 0.006, 0.002, 16), 0.0235).translate(-0.03, 0, 0.014),
    ),
  ];
};

const dicePair: GoodsMaker = (fine, [tone = T.tomato, spot = T.white]) => {
  const one = (size: number, at: At, turn: number, up: number): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, [0, turn, 0]);
    const h = size / 2;
    const spots: Record<number, [number, number][]> = {
      1: [[0, 0]],
      2: [
        [-1, 1],
        [1, -1],
      ],
      3: [
        [-1, 1],
        [0, 0],
        [1, -1],
      ],
      5: [
        [-1, 1],
        [1, 1],
        [0, 0],
        [-1, -1],
        [1, -1],
      ],
      6: [
        [-1, 1],
        [-1, 0],
        [-1, -1],
        [1, 1],
        [1, 0],
        [1, -1],
      ],
    };
    const face = (n: number, to: (shape: BufferGeometry) => BufferGeometry): Piece[] =>
      (spots[n] ?? []).map(([x, y]) =>
        gloss(
          spot,
          place(
            to(
              facing(
                turned(
                  fine,
                  [
                    [size * 0.085, 0],
                    [0, 0.0006],
                  ],
                  { near: 10, far: 5, ease: 0 },
                ),
                [x * size * 0.25, y * size * 0.25, h + 0.0002],
              ),
            ),
          ).translate(0, h, 0),
        ),
      );
    return [
      gloss(tone, place(block([size, size, size], size * 0.14, [0, h, 0], fine))),
      ...face(up, (s) => s.rotateX(-Math.PI / 2)),
      ...face(up === 6 ? 2 : 3, (s) => s),
      ...face(up === 6 ? 3 : 1, (s) => s.rotateY(Math.PI / 2)),
    ];
  };
  return [...one(0.062, [-0.04, 0, 0], 0.4, 6), ...one(0.062, [0.044, 0, 0.018], -0.3, 5)];
};

export const ODDMENTS = {
  'traffic-cone-orange': trafficCone,
  'lucky-key-old': oldKey,
  'stopped-clock-old': stoppedClock,
  'bottle-cap-jar': bottleCaps,
  'old-ticket-stub': ticketStub,
  'snow-globe': snowGlobe,
  'rubber-duck': rubberDuck,
  'garden-gnome': gnome,
  'lava-lamp': lavaLamp,
  'disco-ball': discoBall,
  'neon-sign': neonSign,
  'fake-plant': fakePlant,
  'novelty-mug': noveltyMug,
  'fridge-magnets': fridgeMagnets,
  'wind-chime': windChime,
  'piggy-bank': moneyJar,
  'vinyl-record': record,
  'cassette-tape': cassette,
  'old-map-print': oldMap,
  'spare-doorbell': doorbell,
  'welcome-sign': welcomeSign,
  'coin-tray': coinTray,
  'dice-set': dicePair,
} as const;
