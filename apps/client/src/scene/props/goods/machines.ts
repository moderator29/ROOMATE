/**
 * Machines that plug in and take up room: screens, speakers, the iron, the
 * vacuum, fans, and everything with a door on the kitchen counter. Metres,
 * standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, cut, flat, hoop, PROUD, seated, set } from './form.ts';
import { fanHead } from './gadgets.ts';
import { bar, board, box, drum, facing, laid, patch, stuck, turned, wire } from './kit.ts';
import { glass, glow, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** A round loudspeaker facing +z. */
function cone(fine: boolean, r: number, at: At, ring: string): Piece[] {
  return [
    gloss(
      ring,
      facing(
        turned(
          fine,
          [
            [r, 0],
            [r * 1.08, 0.002],
            [r * 1.08, 0.007, 0.002],
            [r * 0.94, 0.008],
          ],
          { near: 26, far: 8 },
        ),
        at,
      ),
    ),
    matte(
      T.graphite,
      facing(
        turned(
          fine,
          [
            [r * 0.95, 0.007],
            [r * 0.8, 0.004, 0.004],
            [r * 0.34, -0.004],
            [0, -0.004],
          ],
          { near: 24, far: 5 },
        ),
        [at[0], at[1], at[2] + 0.004],
      ),
    ),
    gloss(
      T.black,
      facing(
        turned(
          fine,
          [
            [r * 0.34, 0],
            [r * 0.22, r * 0.12],
            [0, r * 0.17],
          ],
          { near: 16, far: 5 },
        ),
        at,
      ),
    ),
  ];
}

const partySpeaker: GoodsMaker = (fine, [body = T.black, accent = T.tomato]) => [
  gloss(body, block([0.24, 0.42, 0.2], 0.022, [0, 0.215, 0], fine)),
  matte(T.graphite, board(fine, [0.21, 0.36, 0.006], 0.018, 0.002, [0, 0.205, 0.1])),
  ...cone(fine, 0.08, [0, 0.12, 0.1], accent),
  ...cone(fine, 0.056, [0, 0.282, 0.1], accent),
  gloss(
    T.steel,
    wire(
      fine,
      [
        [-0.07, 0.424, 0],
        [-0.06, 0.454, 0],
        [0.06, 0.454, 0],
        [0.07, 0.424, 0],
      ],
      0.009,
      12,
    ),
  ),
  ...(fine ? [-0.03, 0, 0.03] : [0]).map((x) =>
    glow(accent, box(false, [0.016, 0.006, 0.002], 0, [x, 0.4, 0.1012])),
  ),
  ...[-0.09, 0.09].map((x) => matte(T.black, box(false, [0.03, 0.008, 0.16], 0, [x, 0.004, 0]))),
];

/** A screen in its shell on a foot. */
function screen(
  fine: boolean,
  w: number,
  h: number,
  label: 'show' | 'desk',
  shell: string,
  foot: 'feet' | 'stem',
  base: number,
): Piece[] {
  const y = base + h / 2;
  const legs =
    foot === 'feet'
      ? [-1, 1].map((side) =>
          gloss(
            shell,
            cut(
              [
                [-0.07, 0],
                [0.07, 0],
                [0.012, base + 0.01],
                [-0.012, base + 0.01],
              ],
              0.012,
              0.003,
              fine,
            )
              .rotateY(Math.PI / 2)
              .translate(side * w * 0.36, 0, 0),
          ),
        )
      : [
          gloss(shell, laid(board(fine, [w * 0.42, 0.15, 0.01], 0.03, 0.003), 0.005)),
          gloss(shell, box(fine, [0.04, base + 0.05, 0.014], 0.005, [0, (base + 0.05) / 2, -0.03])),
        ];
  return [
    gloss(shell, board(fine, [w, h, 0.02], 0.007, 0.004, [0, y, 0])),
    gloss(T.black, block([w * 0.6, h * 0.55, 0.03], 0.012, [0, y - h * 0.08, -0.018], fine, 1)),
    print(label, flat(w - 0.014, h - 0.018, [0, y + 0.002, 0.01 + PROUD]), T.white),
    glow(T.tomato, box(false, [0.006, 0.003, 0.002], 0, [w * 0.45, base + 0.005, 0.0105])),
    ...legs,
  ];
}

const television: GoodsMaker = (fine, [shell = T.black]) =>
  screen(fine, 0.72, 0.4, 'show', shell, 'feet', 0.04);
const monitor: GoodsMaker = (fine, [shell = T.black]) =>
  screen(fine, 0.42, 0.28, 'desk', shell, 'stem', 0.09);

const laptop: GoodsMaker = (fine, [shell = T.steel]) => {
  const [w, d] = [0.3, 0.2];
  const lid = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.014, -d / 2 + 0.004], [-0.3, 0, 0]);
  return [
    gloss(shell, laid(board(fine, [w, d, 0.013], 0.01, 0.003), 0.0065)),
    patch('keys', w - 0.034, 0.1, [0, 0.0137, -0.03], T.graphite),
    gloss(
      T.graphite,
      laid(board(fine, [0.09, 0.05, 0.001], 0.004, 0), 0.0135).translate(0, 0, 0.056),
    ),
    gloss(shell, lid(board(fine, [w, 0.2, 0.008], 0.01, 0.002, [0, 0.1, 0]))),
    gloss(T.black, lid(board(fine, [w - 0.006, 0.194, 0.002], 0.008, 0, [0, 0.1, 0.004]))),
    print('desk', lid(flat(w - 0.02, 0.174, [0, 0.102, 0.0052 + PROUD])), T.white),
    gloss(
      T.black,
      bar(fine, [-0.12, 0.013, -d / 2 + 0.004], [0.12, 0.013, -d / 2 + 0.004], 0.005, 8),
    ),
  ];
};

const keyboard: GoodsMaker = (fine, [shell = T.cream, caps = T.white]) => {
  const tilt = (shape: BufferGeometry): BufferGeometry =>
    shape.rotateX(0.07).translate(0, 0.006, 0);
  const rows = fine ? 5 : 2;
  const caps3d = Array.from({ length: rows }, (_, j) =>
    matte(
      caps,
      tilt(
        box(fine, [0.284, 0.008, 0.084 / rows], 0.003, [
          0,
          0.021,
          -0.045 + (j + 0.5) * (0.096 / rows),
        ]),
      ),
    ),
  );
  return [
    gloss(shell, tilt(block([0.31, 0.02, 0.12], 0.008, [0, 0.01, 0], fine))),
    ...caps3d,
    print(
      'keys',
      tilt(
        flat(0.284, 0.094, [0, 0, 0])
          .rotateX(-Math.PI / 2)
          .translate(0, 0.0258, 0.003),
      ),
      caps,
    ),
    gloss(
      T.tomato,
      tilt(drum(fine, 0.008, 0.012, 0.002, { near: 14, far: 6 }).translate(0.138, 0.018, -0.05)),
    ),
  ];
};

const iron: GoodsMaker = (fine, [body = T.teal, trim = T.white]) => {
  const plan = (k: number): [number, number][] =>
    (
      [
        [-0.095, -0.045],
        [-0.02, -0.052],
        [0.05, -0.036],
        [0.105, 0],
        [0.05, 0.036],
        [-0.02, 0.052],
        [-0.095, 0.045],
        [-0.105, 0],
      ] as const
    ).map(([x, y]) => [x * k, y * k]);
  return [
    gloss(T.chrome, laid(cut(plan(1), 0.01, 0.002, fine), 0.005)),
    gloss(trim, laid(cut(plan(0.97), 0.018, 0.005, fine), 0.019)),
    gloss(body, laid(cut(plan(0.86), 0.04, 0.016, fine), 0.045)),
    gloss(
      body,
      wire(
        fine,
        [
          [0.055, 0.056, 0],
          [0.04, 0.105, 0],
          [-0.03, 0.118, 0],
          [-0.085, 0.108, 0],
          [-0.082, 0.056, 0],
        ],
        0.013,
        18,
      ).scale(1, 1, 1.15),
    ),
    gloss(T.tomato, drum(fine, 0.014, 0.008, 0.002, { near: 16 }).translate(0.03, 0.062, 0)),
    /* The water window, just proud of the body on both sides. */
    glass(T.sky, box(fine, [0.05, 0.018, 0.093], 0.006, [-0.02, 0.044, 0])),
    matte(
      T.black,
      wire(
        fine,
        [
          [-0.088, 0.1, 0],
          [-0.125, 0.09, 0.01],
          [-0.13, 0.02, 0.03],
          [-0.1, 0.005, 0.08],
          [-0.02, 0.005, 0.085],
        ],
        0.0042,
        16,
      ),
    ),
  ];
};

const vacuum: GoodsMaker = (fine, [body = T.tomato, trim = T.black]) => [
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0.02],
        [0.09, 0.02, 0.02],
        [0.1, 0.08, 0.03],
        [0.07, 0.15, 0.03],
        [0, 0.156],
      ],
      { deep: 1.4, near: 26, ease: 3 },
    ).translate(0.06, 0, 0),
  ),
  glass(
    T.glass,
    turned(
      fine,
      [
        [0.05, 0.1],
        [0.052, 0.17, 0.01],
        [0, 0.176],
      ],
      { near: 20 },
    ).translate(0.06, 0.02, 0.04),
  ),
  ...[-1, 1].map((side) =>
    matte(
      trim,
      set(
        drum(fine, 0.056, 0.022, 0.005, { near: 22 }),
        [0.06 + side * 0.1 + 0.011, 0.056, -0.05],
        [0, 0, Math.PI / 2],
      ),
    ),
  ),
  gloss(
    trim,
    wire(
      fine,
      [
        [0.06, 0.17, -0.07],
        [0.06, 0.2, -0.02],
        [0.06, 0.196, 0.06],
      ],
      0.009,
      10,
    ),
  ),
  matte(
    trim,
    wire(
      fine,
      [
        [0.06, 0.1, 0.13],
        [0.04, 0.16, 0.2],
        [-0.04, 0.3, 0.17],
        [-0.11, 0.44, 0.02],
        [-0.12, 0.5, -0.02],
      ],
      0.0125,
      22,
    ),
  ),
  gloss(T.steel, bar(fine, [-0.12, 0.5, -0.02], [-0.15, 0.03, 0.12], 0.0095, 10)),
  gloss(body, box(fine, [0.19, 0.028, 0.06], 0.01, [-0.15, 0.016, 0.14])),
  gloss(trim, bar(fine, [-0.122, 0.47, -0.012], [-0.116, 0.54, -0.036], 0.014, 10)),
];

const sewingMachine: GoodsMaker = (fine, [body = T.cream, trim = T.teal]) => {
  const arm = cut(
    [
      [-0.14, 0.13],
      [-0.14, 0.2],
      [-0.12, 0.215],
      [0.12, 0.22],
      [0.145, 0.2],
      [0.145, 0.03],
      [0.07, 0.03],
      [0.062, 0.12],
      [0.04, 0.14],
      [-0.07, 0.14],
      [-0.08, 0.1],
      [-0.128, 0.1],
    ],
    0.085,
    0.014,
    fine,
  );
  return [
    gloss(trim, block([0.32, 0.036, 0.14], 0.01, [0, 0.018, 0.006], fine)),
    gloss(body, arm),
    gloss(trim, facing(drum(fine, 0.022, 0.01, 0.003, { near: 20 }), [0.105, 0.155, 0.04])),
    gloss(
      T.steel,
      set(drum(fine, 0.034, 0.018, 0.005, { near: 22 }), [0.166, 0.165, 0], [0, 0, Math.PI / 2]),
    ),
    gloss(T.steel, bar(fine, [-0.104, 0.1, 0.01], [-0.104, 0.052, 0.01], 0.0042, 7)),
    gloss(T.steel, box(fine, [0.03, 0.004, 0.046], 0.0015, [-0.104, 0.044, 0.02])),
    gloss(
      T.steel,
      laid(board(fine, [0.07, 0.06, 0.003], 0.006, 0.0008), 0.0372).translate(-0.104, 0, 0.012),
    ),
    matte(T.tomato, drum(fine, 0.016, 0.036, 0.003, { near: 16 }).translate(0.06, 0.22, 0)),
    matte(T.white, drum(fine, 0.019, 0.004, 0.001, { near: 16 }).translate(0.06, 0.218, 0)),
    print(
      'gingham',
      flat(0.15, 0.1, [0, 0, 0])
        .rotateX(-Math.PI / 2)
        .translate(-0.11, 0.0405, 0.03),
      T.tomato,
    ),
  ];
};

const towerFan: GoodsMaker = (fine, [body = T.white, grille = T.graphite]) => [
  gloss(
    grille,
    turned(
      fine,
      [
        [0, 0],
        [0.1, 0, 0.008],
        [0.098, 0.018, 0.008],
        [0.04, 0.03],
        [0, 0.03],
      ],
      { near: 28 },
    ),
  ),
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0.028],
        [0.058, 0.028, 0.008],
        [0.058, 0.56, 0.02],
        [0, 0.565],
      ],
      { near: 24, square: 2.6 },
    ),
  ),
  matte(grille, box(fine, [0.066, 0.4, 0.02], 0.006, [0, 0.29, 0.05])),
  ...Array.from({ length: fine ? 13 : 4 }, (_, i) =>
    gloss(
      body,
      box(false, [0.066, 0.006, 0.004], 0, [0, 0.11 + (i * 0.36) / (fine ? 12 : 3), 0.0615]),
    ),
  ),
  glow(T.sky, box(false, [0.02, 0.006, 0.002], 0, [0, 0.525, 0.0585])),
];

const standingFan: GoodsMaker = (fine, [body = T.forest, blades = T.brass]) => [
  ...fanHead(fine, 0.15, body, blades, [0, 0.56, 0.02]),
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0],
        [0.13, 0, 0.008],
        [0.126, 0.014, 0.01],
        [0.02, 0.036, 0.02],
        [0.014, 0.06],
        [0, 0.06],
      ],
      { near: 24, far: 6 },
    ),
  ),
  gloss(blades, bar(fine, [0, 0.05, 0], [0, 0.5, -0.02], 0.0095, 8)),
  gloss(body, box(fine, [0.034, 0.08, 0.034], 0.008, [0, 0.5, -0.03])),
  ...(fine
    ? [0, 1, 2].map((i) =>
        gloss(T.cream, box(false, [0.014, 0.008, 0.012], 0, [-0.02 + i * 0.02, 0.022, 0.096])),
      )
    : []),
];

const heater: GoodsMaker = (fine, [body = T.cream, trim = T.walnut]) => {
  const bars = [0.07, 0.115, 0.16];
  return [
    gloss(body, block([0.3, 0.22, 0.09], 0.024, [0, 0.13, 0], fine)),
    gloss(T.chrome, box(fine, [0.25, 0.15, 0.012], 0.006, [0, 0.118, 0.04])),
    ...bars.map((y) => glow('#ff7a3a', bar(fine, [-0.11, y, 0.052], [0.11, y, 0.052], 0.0065, 8))),
    ...Array.from({ length: fine ? 9 : 4 }, (_, i) =>
      gloss(
        T.steel,
        bar(
          fine,
          [-0.115 + (i * 0.23) / (fine ? 8 : 3), 0.045, 0.063],
          [-0.115 + (i * 0.23) / (fine ? 8 : 3), 0.19, 0.063],
          0.0022,
          4,
        ),
      ),
    ),
    ...[-0.1, 0.1].map((x) => matte(trim, box(fine, [0.03, 0.02, 0.13], 0.005, [x, 0.01, 0]))),
    gloss(trim, facing(drum(fine, 0.012, 0.012, 0.003, { near: 14 }), [0.11, 0.215, 0.043])),
    gloss(
      trim,
      wire(
        fine,
        [
          [-0.05, 0.236, 0],
          [-0.04, 0.258, 0],
          [0.04, 0.258, 0],
          [0.05, 0.236, 0],
        ],
        0.007,
        10,
      ),
    ),
  ];
};

const microwave: GoodsMaker = (fine, [body = T.cream, trim = T.black]) => {
  const [w, h, d] = [0.36, 0.21, 0.24];
  return [
    gloss(body, seated(block([w, h, d], 0.014, [0, h / 2 + 0.008, 0], fine), h, 0.1)),
    gloss(trim, board(fine, [0.25, 0.17, 0.012], 0.012, 0.003, [-0.045, 0.112, d / 2])),
    glow('#6b4a24', board(fine, [0.2, 0.12, 0.002], 0.01, 0, [-0.055, 0.112, d / 2 + 0.0068])),
    gloss(
      T.steel,
      bar(fine, [0.066, 0.05, d / 2 + 0.018], [0.066, 0.174, d / 2 + 0.018], 0.0055, 8),
    ),
    ...[0.06, 0.164].map((y) =>
      gloss(T.steel, box(false, [0.008, 0.008, 0.02], 0, [0.066, y, d / 2 + 0.009])),
    ),
    stuck('microwave', 0.066, 0.033, [0.13, 0.168, d / 2], T.white),
    ...[0, 1, 2, 3, 4, 5].map((i) =>
      gloss(
        trim,
        box(fine, [0.017, 0.012, 0.005], 0.002, [
          0.109 + (i % 3) * 0.021,
          0.128 - Math.floor(i / 3) * 0.02,
          d / 2 + 0.001,
        ]),
      ),
    ),
    gloss(T.steel, facing(drum(fine, 0.017, 0.014, 0.003, { near: 18 }), [0.13, 0.064, d / 2])),
    ...[-0.14, 0.14].map((x) => matte(T.black, box(false, [0.03, 0.01, 0.2], 0, [x, 0.005, 0]))),
  ];
};

const blender: GoodsMaker = (fine, [base = T.tomato, drink = T.leafLight]) => [
  gloss(
    base,
    turned(
      fine,
      [
        [0, 0],
        [0.066, 0, 0.008],
        [0.062, 0.05, 0.02],
        [0.045, 0.082, 0.01],
        [0, 0.082],
      ],
      { square: 3, near: 24 },
    ),
  ),
  gloss(T.steel, facing(drum(fine, 0.017, 0.012, 0.003, { near: 18 }), [0, 0.036, 0.057])),
  glass(
    T.glass,
    turned(
      fine,
      [
        [0.04, 0.082],
        [0.044, 0.09],
        [0.06, 0.245],
        [0.057, 0.245],
        [0.042, 0.094],
      ],
      { near: 22, ease: 0 },
    ),
  ),
  gloss(
    drink,
    turned(
      fine,
      [
        [0, 0.088],
        [0.0405, 0.088],
        [0.05, 0.175],
        [0, 0.178],
      ],
      { near: 22, ease: 0 },
    ),
  ),
  matte(
    T.black,
    turned(
      fine,
      [
        [0.061, 0.244],
        [0.061, 0.258, 0.004],
        [0.022, 0.262],
        [0.02, 0.278, 0.004],
        [0, 0.278],
      ],
      { near: 22 },
    ),
  ),
  glass(
    T.glass,
    wire(
      fine,
      [
        [0.056, 0.225, 0],
        [0.094, 0.215, 0],
        [0.09, 0.14, 0],
        [0.05, 0.12, 0],
      ],
      0.0075,
      14,
    ),
  ),
];

const riceCooker: GoodsMaker = (fine, [body = T.white, trim = T.tomato]) => [
  gloss(
    body,
    seated(
      turned(
        fine,
        [
          [0, 0],
          [0.095, 0, 0.012],
          [0.108, 0.04, 0.03],
          [0.108, 0.12, 0.01],
          [0, 0.12],
        ],
        { near: 28 },
      ),
      0.12,
      0.12,
    ),
  ),
  gloss(
    T.steel,
    turned(
      fine,
      [
        [0.109, 0.118],
        [0.11, 0.126, 0.002],
        [0.1, 0.13],
      ],
      { near: 28 },
    ),
  ),
  gloss(
    body,
    turned(
      fine,
      [
        [0.104, 0.128],
        [0.09, 0.158, 0.03],
        [0.02, 0.17],
        [0, 0.17],
      ],
      { near: 28 },
    ),
  ),
  gloss(
    trim,
    turned(
      fine,
      [
        [0.01, 0.168],
        [0.02, 0.182, 0.005],
        [0.016, 0.192, 0.004],
        [0, 0.192],
      ],
      { near: 16 },
    ),
  ),
  gloss(T.black, board(fine, [0.05, 0.05, 0.012], 0.01, 0.003, [0, 0.058, 0.106])),
  glow('#ffb04a', box(false, [0.012, 0.005, 0.002], 0, [0, 0.07, 0.1125])),
  gloss(trim, box(fine, [0.022, 0.014, 0.008], 0.003, [0, 0.048, 0.114])),
  ...[-1, 1].map((side) =>
    gloss(T.black, box(fine, [0.03, 0.016, 0.05], 0.006, [side * 0.12, 0.098, 0])),
  ),
];

const airFryer: GoodsMaker = (fine, [body = T.black, trim = T.brass]) => [
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0],
        [0.095, 0, 0.012],
        [0.108, 0.06, 0.05],
        [0.1, 0.19, 0.06],
        [0.04, 0.25, 0.04],
        [0, 0.254],
      ],
      { near: 28, ease: 4, square: 2.5 },
    ),
  ),
  gloss(
    T.graphite,
    turned(
      fine,
      [
        [0.107, 0.024],
        [0.111, 0.03, 0.004],
        [0.111, 0.118, 0.006],
        [0.107, 0.122],
      ],
      { near: 14, arc: 1.5, square: 2.5 },
    ),
  ),
  gloss(trim, box(fine, [0.03, 0.03, 0.05], 0.009, [0, 0.085, 0.124])),
  gloss(trim, bar(fine, [0, 0.092, 0.148], [0, 0.036, 0.152], 0.011, 10)),
  gloss(
    trim,
    set(hoop(0.026, 0.003, 0, fine ? 22 : 9, 4), [0, 0.18, 0.099], [Math.PI / 2 - 0.42, 0, 0]),
  ),
  glow(
    '#ffb04a',
    set(board(false, [0.026, 0.012, 0.002], 0.002, 0), [0, 0.18, 0.101], [-0.42, 0, 0]),
  ),
];

const coffeeMaker: GoodsMaker = (fine, [body = T.forest, trim = T.steel]) => [
  gloss(body, block([0.17, 0.03, 0.2], 0.01, [0, 0.015, 0], fine, 1)),
  gloss(body, block([0.17, 0.24, 0.07], 0.014, [0, 0.14, -0.062], fine)),
  gloss(body, block([0.17, 0.07, 0.19], 0.016, [0, 0.245, 0], fine)),
  gloss(trim, drum(fine, 0.056, 0.006, 0.002, { near: 24 }).translate(0, 0.029, 0.034)),
  glass(
    T.glass,
    turned(
      fine,
      [
        [0, 0.036],
        [0.05, 0.036, 0.008],
        [0.058, 0.08, 0.03],
        [0.044, 0.142],
        [0.046, 0.148],
      ],
      { near: 24 },
    ).translate(0, 0, 0.034),
  ),
  gloss(
    '#3a1f12',
    turned(
      fine,
      [
        [0, 0.038],
        [0.048, 0.038, 0.007],
        [0.055, 0.082],
        [0, 0.084],
      ],
      { near: 24, ease: 1 },
    ).translate(0, 0, 0.034),
  ),
  matte(
    T.black,
    turned(
      fine,
      [
        [0.046, 0.146],
        [0.046, 0.158, 0.003],
        [0, 0.16],
      ],
      { near: 20 },
    ).translate(0, 0, 0.034),
  ),
  matte(
    T.black,
    wire(
      fine,
      [
        [0.044, 0.142, 0.05],
        [0.082, 0.136, 0.07],
        [0.082, 0.076, 0.07],
        [0.054, 0.066, 0.05],
      ],
      0.007,
      12,
    ),
  ),
  matte(
    T.black,
    turned(
      fine,
      [
        [0.02, 0.196],
        [0.032, 0.214],
        [0, 0.214],
      ],
      { near: 16 },
    ).translate(0, 0, 0.034),
  ),
  gloss(trim, facing(drum(fine, 0.014, 0.01, 0.003, { near: 18 }), [-0.045, 0.245, 0.093])),
  glow(T.tomato, box(false, [0.01, 0.01, 0.002], 0, [0.05, 0.245, 0.0955])),
  gloss(trim, box(fine, [0.13, 0.006, 0.12], 0.002, [0, 0.282, 0])),
];

export const MACHINES = {
  'big-speaker': partySpeaker,
  'flat-television': television,
  'monitor-screen': monitor,
  'laptop-basic': laptop,
  'keyboard-small': keyboard,
  'iron-steam': iron,
  'vacuum-small': vacuum,
  'sewing-machine': sewingMachine,
  'electric-fan-tower': towerFan,
  'fan-standing': standingFan,
  'heater-small': heater,
  'microwave-small': microwave,
  'blender-jug': blender,
  'rice-cooker': riceCooker,
  'air-fryer': airFryer,
  'coffee-maker': coffeeMaker,
} as const;
