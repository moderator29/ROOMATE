/**
 * The bathroom shelf: bottles, tubes, tins and the things that go missing.
 * Every bottle has its own outline, so they are told apart without reading.
 * Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import {
  type At,
  block,
  type Corner,
  cut,
  dice,
  flat,
  hoop,
  pushed,
  roundel,
  seated,
  set,
  sheet,
} from './form.ts';
import {
  around,
  bar,
  board,
  box,
  drum,
  folded,
  hugging,
  laid,
  patch,
  stuck,
  token,
  turned,
  wire,
} from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { glass, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** A bottle: its outline, its cap, and a label wound round the front. */
function bottle(
  fine: boolean,
  body: string,
  outline: readonly Corner[],
  label: readonly [LabelId, low: number, high: number, arc: number],
  {
    deep = 0.62,
    square = 2.6,
    paper = T.paper,
    tall = 0.2,
  }: { deep?: number; square?: number; paper?: string; tall?: number } = {},
): Piece[] {
  const shape = turned(fine, outline, { deep, square, ease: 2, far: 10 });
  return [
    gloss(body, seated(shape, tall, 0.12)),
    hugging(fine, label[0], outline, label[1], label[2], label[3], paper, {
      deep,
      square,
      far: 10,
    }),
  ];
}

/** A pump: a collar, a stem and a flat spout. */
function pump(fine: boolean, tone: string, y: number): Piece[] {
  return [
    gloss(tone, drum(fine, 0.017, 0.016, 0.002, { near: 12, far: 6 }).translate(0, y, 0)),
    gloss(tone, bar(fine, [0, y + 0.014, 0], [0, y + 0.034, 0], 0.005, 8)),
    gloss(tone, box(fine, [0.05, 0.011, 0.018], 0.004, [0.012, y + 0.038, 0])),
  ];
}

const showerGel: GoodsMaker = (fine, [body = T.teal, cap = T.white]) => [
  ...bottle(
    fine,
    body,
    [
      [0, 0.03],
      [0.034, 0.03, 0.004],
      [0.047, 0.075, 0.03],
      [0.05, 0.17, 0.03],
      [0.03, 0.212, 0.02],
      [0, 0.214],
    ],
    ['gel', 0.082, 0.165, 1.25],
    { paper: cap },
  ),
  gloss(cap, drum(fine, 0.036, 0.034, 0.004, { deep: 0.62, square: 2.6 })),
];

const shampoo: GoodsMaker = (fine, [body = T.mustard, cap = T.white]) => [
  ...bottle(
    fine,
    body,
    [
      [0, 0],
      [0.041, 0, 0.008],
      [0.043, 0.13, 0.03],
      [0.022, 0.168, 0.02],
      [0.02, 0.18],
      [0, 0.18],
    ],
    ['shampoo', 0.03, 0.112, 1.4],
    { deep: 0.8, square: 2.2 },
  ),
  gloss(cap, drum(fine, 0.024, 0.034, 0.004, { near: 16 }).translate(0, 0.176, 0)),
];

const conditioner: GoodsMaker = (fine, [body = T.white, cap = T.mustard]) => [
  ...bottle(
    fine,
    body,
    [
      [0, 0],
      [0.045, 0, 0.012],
      [0.04, 0.1, 0.05],
      [0.03, 0.17, 0.02],
      [0.028, 0.182],
      [0, 0.182],
    ],
    ['conditioner', 0.026, 0.108, 1.3],
    { deep: 0.7 },
  ),
  gloss(cap, drum(fine, 0.03, 0.03, 0.004, { deep: 0.7, square: 2.6 }).translate(0, 0.18, 0)),
];

const hairOil: GoodsMaker = (fine, [oil = T.amber, cap = T.black]) => [
  glass(
    T.glass,
    turned(
      fine,
      [
        [0, 0],
        [0.033, 0, 0.006],
        [0.033, 0.085, 0.014],
        [0.012, 0.1],
        [0.012, 0.112],
      ],
      { square: 4 },
    ),
  ),
  gloss(
    oil,
    turned(
      fine,
      [
        [0, 0.004],
        [0.0305, 0.004, 0.004],
        [0.0305, 0.07],
        [0, 0.07],
      ],
      { square: 4, ease: 1 },
    ),
  ),
  gloss(cap, drum(fine, 0.015, 0.024, 0.002, { near: 14 }).translate(0, 0.106, 0)),
  matte(
    cap,
    turned(
      fine,
      [
        [0.008, 0.128],
        [0.0095, 0.142, 0.006],
        [0.004, 0.165, 0.006],
        [0, 0.166],
      ],
      { near: 10, far: 5 },
    ),
  ),
  around(fine, 'hairOil', 0.0335, 0.012, 0.066, 0.85, T.paper, { square: 4 }),
];

const bodyLotion: GoodsMaker = (fine, [body = T.blush, cap = T.white]) => [
  ...bottle(
    fine,
    body,
    [
      [0, 0],
      [0.042, 0, 0.008],
      [0.043, 0.15, 0.02],
      [0.016, 0.172, 0.01],
      [0.015, 0.178],
      [0, 0.178],
    ],
    ['lotion', 0.034, 0.126, 1.5],
    { deep: 1, square: 2 },
  ),
  ...pump(fine, cap, 0.174),
];

/** A tube standing on its cap: round at the foot, pressed flat at the top. */
function tube(
  fine: boolean,
  body: string,
  cap: string,
  r: number,
  tall: number,
  foot = 0.03,
): Piece[] {
  const skin = pushed(
    turned(
      fine,
      [
        [r * 0.92, foot],
        [r, foot + 0.01],
        [r, foot + tall * 0.5],
        [r, foot + tall],
      ],
      { near: 20, far: 10, ease: 0 },
    ),
    (p) => {
      const k = Math.min(1, Math.max(0, (p.y - foot) / tall));
      p.z *= 1 - 0.94 * k ** 1.3;
      p.x *= 1 + 0.32 * k;
    },
  );
  return [
    gloss(body, skin),
    gloss(body, box(fine, [r * 2.66, 0.016, 0.005], 0.002, [0, foot + tall + 0.004, 0])),
    gloss(cap, drum(fine, r * 0.94, foot, 0.004, { near: 18 })),
  ];
}

/** A label on a tube: it leans back as the tube thins. */
function tubeLabel(
  fine: boolean,
  label: LabelId,
  r: number,
  foot: number,
  tall: number,
  low: number,
  high: number,
  arc: number,
  paper: string,
): Piece {
  const face = sheet(fine ? 8 : 3, 3, (u, v) => {
    const y = foot + tall * (low + (high - low) * v);
    const k = (y - foot) / tall;
    const a = (u - 0.5) * arc;
    return [Math.sin(a) * r * (1 + 0.32 * k), y, Math.cos(a) * r * (1 - 0.94 * k ** 1.3) + 0.0012];
  });
  return print(label, face, paper);
}

const faceWash: GoodsMaker = (fine, [body = T.white, cap = T.leafLight]) => [
  ...tube(fine, body, cap, 0.031, 0.15),
  tubeLabel(fine, 'faceWash', 0.031, 0.03, 0.15, 0.16, 0.66, 1.9, cap),
];

const sunCream: GoodsMaker = (fine, [body = T.lemon, cap = T.tomato]) => [
  ...bottle(
    fine,
    body,
    [
      [0, 0.028],
      [0.03, 0.028],
      [0.052, 0.05, 0.02],
      [0.054, 0.13, 0.04],
      [0.026, 0.178, 0.03],
      [0, 0.18],
    ],
    ['sunCream', 0.06, 0.142, 1.15],
    { deep: 0.5, paper: T.white },
  ),
  gloss(cap, drum(fine, 0.032, 0.03, 0.004, { deep: 0.55 })),
];

const moisturiser: GoodsMaker = (fine, [jar = T.cobalt, lid = T.brass]) => [
  gloss(
    jar,
    turned(
      fine,
      [
        [0, 0],
        [0.045, 0, 0.008],
        [0.047, 0.042],
        [0, 0.042],
      ],
      { near: 26 },
    ),
  ),
  gloss(lid, drum(fine, 0.0485, 0.026, 0.004, { near: 26 }).translate(0, 0.041, 0)),
  around(fine, 'cream', 0.047, 0.006, 0.037, 1.35, T.paper),
];

const lipBalm: GoodsMaker = (fine, [stick = T.brick, balm = T.blush]) => [
  gloss(stick, drum(fine, 0.017, 0.068, 0.002, { near: 18 })),
  gloss(T.white, drum(fine, 0.0145, 0.012, 0.001, { near: 16 }).translate(0, 0.066, 0)),
  matte(
    balm,
    turned(
      fine,
      [
        [0.012, 0.077],
        [0.012, 0.09],
        [0.004, 0.099, 0.006],
        [0, 0.099],
      ],
      { near: 14 },
    ),
  ),
  around(fine, 'lips', 0.017, 0.016, 0.044, 1.9, T.paper),
  gloss(stick, drum(fine, 0.018, 0.044, 0.003, { near: 18 }).translate(0.046, 0, 0.016)),
];

const toothbrushes: GoodsMaker = (fine, [one = T.cobalt, two = T.tomato, cup = T.white]) => {
  const brush = (tone: string, x: number, lean: number): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry =>
      set(shape, [x, 0.014, 0], [0.08, 0, lean]);
    return [
      gloss(
        tone,
        place(
          wire(
            fine,
            [
              [0, 0, 0],
              [0.002, 0.07, 0.003],
              [0, 0.13, -0.002],
              [0, 0.18, 0],
            ],
            0.0052,
            8,
          ),
        ),
      ),
      gloss(tone, place(box(fine, [0.015, 0.036, 0.007], 0.003, [0, 0.19, 0]))),
      matte(T.white, place(box(fine, [0.012, 0.03, 0.014], 0.002, [0, 0.191, 0.009]))),
    ];
  };
  return [
    gloss(
      cup,
      turned(fine, [
        [0, 0],
        [0.036, 0, 0.005],
        [0.041, 0.092],
        [0.039, 0.094],
        [0.036, 0.09],
        [0.032, 0.012],
        [0, 0.012],
      ]),
    ),
    ...brush(one, -0.012, 0.2),
    ...brush(two, 0.012, -0.24),
    around(fine, 'notYours', 0.0392, 0.036, 0.062, 1.35, T.paper),
  ];
};

const toothpaste: GoodsMaker = (fine, [body = T.white, cap = T.cobalt]) => {
  const r = 0.024;
  const long = 0.15;
  /* Lying down, thumbed in at the middle by someone. */
  const skin = pushed(
    turned(
      fine,
      [
        [r * 0.5, 0],
        [r, 0.012],
        ...[0.2, 0.3, 0.4, 0.5, 0.6, 0.8].map((k): Corner => [r, long * k]),
        [r, long],
      ],
      { near: 18, far: 8, ease: 1 },
    ),
    (p) => {
      const k = Math.max(0, p.y / long);
      p.z *= (1 - 0.92 * k ** 1.5) * (1 - 0.3 * Math.exp(-(((k - 0.45) / 0.14) ** 2)));
      p.x *= 1 + 0.3 * k;
    },
  );
  const lay = (shape: BufferGeometry): BufferGeometry =>
    shape
      .rotateX(-Math.PI / 2)
      .rotateY(-Math.PI / 2)
      .translate(0, r, 0);
  const label = sheet(fine ? 6 : 3, fine ? 6 : 2, (u, v) => {
    const k = 0.2 + 0.62 * u;
    const a = (v - 0.5) * 1.5;
    const dent = 1 - 0.3 * Math.exp(-(((k - 0.45) / 0.14) ** 2));
    return [
      k * long,
      r + Math.cos(a) * r * (1 - 0.92 * k ** 1.5) * dent + 0.0014,
      -Math.sin(a) * r * (1 + 0.3 * k),
    ];
  });
  return [
    gloss(body, lay(skin)),
    gloss(body, lay(box(fine, [r * 2.6, 0.014, 0.004], 0.0015, [0, long + 0.004, 0]))),
    gloss(cap, lay(drum(fine, 0.0145, 0.024, 0.002, { near: 12 }).translate(0, -0.022, 0))),
    print('toothpaste', label, T.white),
  ];
};

const deodorant: GoodsMaker = (fine, [body = T.ink, cap = T.sky]) => {
  const how = { deep: 0.6, square: 3 };
  return [
    gloss(
      body,
      turned(
        fine,
        [
          [0, 0],
          [0.036, 0, 0.005],
          [0.038, 0.095],
          [0, 0.095],
        ],
        how,
      ),
    ),
    gloss(
      cap,
      turned(
        fine,
        [
          [0.038, 0.096],
          [0.037, 0.14, 0.02],
          [0, 0.15],
        ],
        how,
      ),
    ),
    around(fine, 'deodorant', 0.0382, 0.02, 0.08, 1.15, T.paper, how),
  ];
};

const hairBrush: GoodsMaker = (fine, [back = T.walnut, pad = T.blush]) => {
  const pins: Piece[] = [];
  const [across, down] = fine ? [5, 7] : [2, 3];
  for (let j = 0; j < down; j += 1)
    for (let i = 0; i < across; i += 1) {
      const [u, v] = [(i + 0.5) / across - 0.5, (j + 0.5) / down - 0.5];
      if (Math.hypot(u, v) > 0.6) continue;
      const at: At = [u * 0.056, 0.026, v * 0.09 - 0.05];
      pins.push(matte(T.black, bar(fine, at, [at[0] * 1.1, 0.054, at[2]], 0.0014, 3)));
    }
  return [
    gloss(back, laid(token(fine, 0.04, 0.062, 0.02, 0.006, 22), 0.012).translate(0, 0, -0.05)),
    matte(
      pad,
      turned(
        fine,
        [
          [0.032, 0.02],
          [0.031, 0.028, 0.004],
          [0, 0.036],
        ],
        { deep: 1.55, near: 18 },
      ).translate(0, 0, -0.05),
    ),
    ...pins,
    gloss(
      back,
      wire(
        fine,
        [
          [0, 0.013, 0.004],
          [0, 0.015, 0.05],
          [0, 0.012, 0.11],
          [0, 0.012, 0.124],
        ],
        0.011,
        8,
      ),
    ),
    gloss(
      back,
      turned(
        fine,
        [
          [0, 0],
          [0.012, 0.004, 0.004],
          [0.012, 0.018, 0.004],
          [0, 0.022],
        ],
        { near: 10, far: 6 },
      ).translate(0, 0.001, 0.124),
    ),
  ];
};

const comb: GoodsMaker = (fine, [tone = T.terracotta, clip = T.brass]) => {
  const long = 0.17;
  const n = fine ? 26 : 9;
  const teeth: [number, number][] = [];
  for (let i = 0; i < n; i += 1) {
    const x = -long / 2 + 0.008 + (i / (n - 1)) * (long - 0.016);
    const w = ((long - 0.016) / (n - 1)) * 0.28;
    teeth.push([x - w, -0.004], [x - w * 0.6, -0.028], [x + w * 0.6, -0.028], [x + w, -0.004]);
  }
  const outline: [number, number][] = [
    [long / 2, -0.026],
    [long / 2, 0.01],
    [long / 2 - 0.01, 0.018],
    [-long / 2 + 0.01, 0.018],
    [-long / 2, 0.01],
    [-long / 2, -0.026],
    ...teeth,
  ];
  /* Leaning in its little stand, teeth down. */
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0.038, 0], [-0.22, 0, 0]);
  return [
    gloss(tone, lean(cut(outline, 0.006, fine ? 0.0012 : 0, fine))),
    gloss(clip, block([0.11, 0.012, 0.034], 0.004, [0, 0.006, 0.004], fine, 1)),
  ];
};

const nailClippers: GoodsMaker = (fine, [metal = T.steel, grip = T.tomato]) => {
  const blade = (lift: number, tilt: number): BufferGeometry =>
    set(laid(board(fine, [0.022, 0.1, 0.0045], 0.006, 0.0012)), [0, lift, 0], [tilt, 0, 0]);
  return [
    gloss(metal, blade(0.005, 0.02)),
    gloss(metal, blade(0.016, -0.1)),
    gloss(metal, box(fine, [0.02, 0.016, 0.006], 0.002, [0, 0.012, -0.05])),
    gloss(
      grip,
      set(laid(board(fine, [0.018, 0.082, 0.006], 0.007, 0.002)), [0, 0.034, 0.004], [-0.3, 0, 0]),
    ),
    gloss(metal, bar(fine, [0, 0.002, -0.034], [0, 0.03, -0.034], 0.004, 8)),
  ];
};

const razors: GoodsMaker = (fine, [tone = T.cobalt, card = T.white]) => {
  const one = (x: number): Piece[] => [
    gloss(
      tone,
      wire(
        fine,
        [
          [x, 0.03, 0.017],
          [x, 0.09, 0.02],
          [x, 0.142, 0.014],
          [x, 0.158, 0.022],
        ],
        0.0062,
        7,
      ),
    ),
    gloss(T.steel, box(fine, [0.034, 0.013, 0.012], 0.003, [x, 0.164, 0.024])),
    gloss(tone, box(fine, [0.036, 0.005, 0.01], 0.002, [x, 0.155, 0.025])),
  ];
  return [
    matte(card, board(fine, [0.13, 0.205, 0.004], 0.008, 0.001, [0, 0.1025, 0])),
    matte(tone, box(fine, [0.13, 0.024, 0.03], 0.004, [0, 0.012, 0.008])),
    ...[-0.04, 0, 0.04].flatMap(one),
    stuck('razors', 0.034, 0.026, [0, 0.19, 0.002], T.paper),
  ];
};

const shavingCream: GoodsMaker = (fine, [body = T.forest, trim = T.steel]) => [
  gloss(trim, drum(fine, 0.031, 0.012, 0.004, { near: 22 })),
  gloss(
    body,
    turned(
      fine,
      [
        [0.03, 0.011],
        [0.03, 0.14, 0.01],
        [0.017, 0.155],
        [0, 0.155],
      ],
      { near: 22, far: 9 },
    ),
  ),
  gloss(
    T.white,
    turned(
      fine,
      [
        [0.022, 0.15],
        [0.022, 0.18, 0.006],
        [0.012, 0.192, 0.004],
        [0, 0.192],
      ],
      { near: 16, far: 6 },
    ),
  ),
  around(fine, 'shaving', 0.03, 0.036, 0.112, 2.3, T.paper),
];

const perfume: GoodsMaker = (fine, [scent = T.clay, cap = T.brass]) => [
  glass(T.glass, block([0.08, 0.09, 0.034], 0.008, [0, 0.045, 0], fine)),
  gloss(scent, box(fine, [0.068, 0.06, 0.022], 0.005, [0, 0.038, 0])),
  gloss(cap, drum(fine, 0.011, 0.016, 0.001, { near: 12 }).translate(0, 0.088, 0)),
  gloss(cap, block([0.036, 0.036, 0.03], 0.006, [0, 0.12, 0], fine, 1)),
  stuck('perfume', 0.05, 0.025, [0, 0.042, 0.0172], T.paper),
];

const makeUp: GoodsMaker = (fine, [shell = T.plum, trim = T.brass]) => {
  const lid = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.014, -0.05], [-0.32, 0, 0]);
  return [
    gloss(shell, laid(board(fine, [0.18, 0.1, 0.018], 0.012, 0.004), 0.009)),
    patch('makeUp', 0.16, 0.08, [0, 0.0192, 0], T.white),
    gloss(shell, lid(board(fine, [0.18, 0.1, 0.01], 0.012, 0.003, [0, 0.052, 0]))),
    gloss(T.chrome, lid(flat(0.158, 0.08, [0, 0.052, 0.0062]))),
    gloss(trim, box(fine, [0.03, 0.008, 0.006], 0.002, [0, 0.011, 0.051])),
    matte(T.black, bar(fine, [0.108, 0.006, 0.05], [0.108, 0.006, -0.03], 0.0045, 7)),
    gloss(trim, bar(fine, [0.108, 0.006, -0.03], [0.108, 0.006, -0.046], 0.0055, 8)),
    matte(
      T.blush,
      turned(
        fine,
        [
          [0.005, 0],
          [0.011, 0.018, 0.006],
          [0, 0.034],
        ],
        { near: 10, far: 5 },
      )
        .rotateX(-Math.PI / 2)
        .translate(0.108, 0.008, -0.046),
    ),
  ];
};

const handMirror: GoodsMaker = (fine, [frame = T.brass, back = T.walnut]) => {
  const stand = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.24, 0, 0]);
  return [
    gloss(frame, stand(token(fine, 0.066, 0.076, 0.014, 0.005, 30).translate(0, 0.18, 0))),
    print(
      'glass',
      stand(
        roundel(0.0585, fine ? 28 : 10, [0, 0, 0])
          .scale(0.94, 1.1, 1)
          .translate(0, 0.18, 0.0074),
      ),
      T.white,
    ),
    gloss(
      frame,
      stand(
        turned(
          fine,
          [
            [0, 0.004],
            [0.012, 0.004, 0.005],
            [0.009, 0.05, 0.02],
            [0.013, 0.085, 0.01],
            [0.008, 0.108],
            [0, 0.108],
          ],
          { near: 12, far: 6 },
        ),
      ),
    ),
    matte(
      back,
      set(box(fine, [0.02, 0.11, 0.004], 0.001, [0, -0.055, 0]), [0, 0.105, -0.032], [0.36, 0, 0]),
    ),
  ];
};

const hairTies: GoodsMaker = (fine, [one = T.tomato, two = T.cobalt, three = T.mustard]) => [
  matte(T.paper, board(fine, [0.1, 0.13, 0.004], 0.006, 0.001, [0, 0.065, 0])),
  matte(T.paper, box(fine, [0.1, 0.006, 0.034], 0.002, [0, 0.003, 0.008])),
  ...[one, two, three, T.black].map((tone, i) =>
    matte(
      tone,
      set(
        hoop(0.021, 0.0052, 0, fine ? 18 : 7, fine ? 6 : 3),
        [(i % 2 === 0 ? -1 : 1) * 0.024, 0.036 + Math.floor(i / 2) * 0.05, 0.008],
        [Math.PI / 2, 0, 0],
      ),
    ),
  ),
];

const cottonPads: GoodsMaker = (fine, [tie = T.sky]) => {
  const roll = dice(41);
  const count = fine ? 9 : 4;
  const tall = 0.15 / count;
  return [
    ...Array.from({ length: count }, (_, i) =>
      matte(
        T.white,
        drum(fine, 0.036 + roll() * 0.001, tall * 0.94, tall * 0.35, {
          near: 18,
          far: 7,
        }).translate((roll() - 0.5) * 0.003, i * tall, 0),
      ),
    ),
    around(fine, 'cotton', 0.0378, 0.036, 0.112, 2.2, tie),
    matte(tie, drum(fine, 0.012, 0.018, 0.004, { near: 8, far: 5 }).translate(0, 0.15, 0)),
  ];
};

const soap: GoodsMaker = (fine, [bar1 = T.sage, dish = T.walnut]) => [
  gloss(dish, laid(board(fine, [0.13, 0.086, 0.014], 0.02, 0.004), 0.007)),
  gloss(
    bar1,
    turned(
      fine,
      [
        [0, 0],
        [0.04, 0.001, 0.008],
        [0.043, 0.02, 0.012],
        [0.034, 0.036, 0.012],
        [0, 0.038],
      ],
      { deep: 0.66, square: 3, near: 24, ease: 3 },
    ).translate(0, 0.014, 0),
  ),
  patch('soap', 0.046, 0.023, [0, 0.0535, 0], bar1),
];

const faceTowel: GoodsMaker = (fine, [cloth = T.blush, band = T.white]) => {
  const pile = [0, 0.026, 0.052].flatMap((lift, i) =>
    folded(fine, [0.17, 0.028, 0.13], [0, lift, 0], (i - 1) * 0.03),
  );
  return [
    ...pile.map((shape) => matte(cloth, shape)),
    ...[0, 0.026, 0.052].map((lift) =>
      matte(band, box(fine, [0.012, 0.0285, 0.131], 0.006, [0.05, lift + 0.0143, 0.0008])),
    ),
    stuck('sorry', 0.05, 0.025, [-0.02, 0.041, 0.0655], T.paper),
  ];
};

export const BATH = {
  'good-soap-bar': soap,
  'shower-gel': showerGel,
  'shampoo-bottle': shampoo,
  'conditioner-bottle': conditioner,
  'hair-oil': hairOil,
  'body-lotion': bodyLotion,
  'face-wash': faceWash,
  'moisturiser-pot': moisturiser,
  'sun-cream': sunCream,
  'lip-balm': lipBalm,
  'toothbrush-set': toothbrushes,
  'toothpaste-tube': toothpaste,
  'deodorant-stick': deodorant,
  'hair-brush': hairBrush,
  'hair-comb': comb,
  'nail-clippers': nailClippers,
  'razor-pack': razors,
  'shaving-cream': shavingCream,
  'perfume-bottle': perfume,
  'make-up-kit': makeUp,
  'hand-mirror': handMirror,
  'hair-ties': hairTies,
  'cotton-pads': cottonPads,
  'face-towel': faceTowel,
} as const;
