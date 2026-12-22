/**
 * The desk: things to write with, write on and lose. Metres, standing on
 * zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, cut, dice, flat, set, sheet } from './form.ts';
import { bar, board, box, drum, facing, laid, patch, stuck, turned, wire } from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { glass, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** A pen standing at `x`, `z`, leaning `lean`: a barrel, a cap and its clip. */
function pen(
  fine: boolean,
  tone: string,
  barrel: string,
  at: At,
  lean: number,
  r = 0.006,
  tall = 0.15,
): Piece[] {
  const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, [0.06, 0, lean]);
  return [
    gloss(barrel, place(bar(fine, [0, 0, 0], [0, tall * 0.66, 0], r, 8))),
    gloss(tone, place(bar(fine, [0, tall * 0.62, 0], [0, tall, 0], r * 1.22, 8))),
    ...(fine
      ? [
          gloss(
            tone,
            place(box(false, [r * 0.7, tall * 0.26, r * 0.6], 0.001, [0, tall * 0.84, r * 1.5])),
          ),
        ]
      : []),
  ];
}

const biros: GoodsMaker = (fine, [ink = T.cobalt, card = T.mustard]) => [
  matte(card, box(fine, [0.12, 0.1, 0.03], 0.004, [0, 0.05, 0])),
  ...Array.from({ length: fine ? 8 : 5 }, (_, i) =>
    pen(
      fine,
      i % 4 === 3 ? T.tomato : ink,
      T.white,
      [-0.047 + (i * 0.094) / (fine ? 7 : 4), 0.018, 0],
      0,
      0.0052,
      0.15,
    ),
  ).flat(),
  stuck('biros', 0.08, 0.08, [0, 0.048, 0.015], card),
];

const goodPen: GoodsMaker = (fine, [body = T.ink, trim = T.brass]) => {
  const lie = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [-0.085, 0.03, 0.004], [0, 0, -Math.PI / 2]);
  return [
    matte(body, laid(board(fine, [0.22, 0.07, 0.018], 0.008, 0.003), 0.009)),
    matte(T.cream, laid(board(fine, [0.2, 0.05, 0.004], 0.006, 0.001), 0.018)),
    gloss(
      body,
      lie(
        turned(
          fine,
          [
            [0, 0],
            [0.0075, 0.004, 0.004],
            [0.0095, 0.05, 0.02],
            [0.0095, 0.1],
            [0, 0.1],
          ],
          { near: 14, far: 6 },
        ),
      ),
    ),
    gloss(trim, lie(drum(fine, 0.0102, 0.006, 0.001, { near: 14, far: 6 }).translate(0, 0.1, 0))),
    gloss(
      body,
      lie(
        turned(
          fine,
          [
            [0, 0.106],
            [0.0092, 0.106],
            [0.008, 0.14, 0.01],
            [0, 0.142],
          ],
          { near: 14, far: 6 },
        ),
      ),
    ),
    gloss(
      trim,
      lie(
        turned(
          fine,
          [
            [0.006, 0.14],
            [0.004, 0.152],
            [0.0008, 0.172],
            [0, 0.172],
          ],
          { near: 10, far: 5, deep: 0.5 },
        ),
      ),
    ),
    gloss(trim, lie(box(fine, [0.004, 0.05, 0.003], 0.001, [-0.0105, 0.04, 0]))),
  ];
};

const RAINBOW = [T.tomato, T.mustard, T.leaf, T.cobalt, T.plum, T.black] as const;

const markers: GoodsMaker = (fine, [tray = T.black]) => {
  const n = fine ? 6 : 5;
  return [
    matte(tray, box(fine, [0.162, 0.05, 0.036], 0.005, [0, 0.025, 0])),
    ...RAINBOW.slice(0, n).flatMap((tone, i) => {
      const x = -0.0625 + i * (0.125 / (n - 1));
      return [
        gloss(T.white, bar(fine, [x, 0.01, 0], [x, 0.092, 0], 0.0105, 10)),
        gloss(tone, bar(fine, [x, 0.09, 0], [x, 0.142, 0], 0.0118, 10, 0.0095)),
      ];
    }),
  ];
};

const highlighters: GoodsMaker = (fine, [first = T.lemon, second = T.blush]) => {
  const tones = [first, second, T.leafLight, T.sky];
  return tones.flatMap((tone, i) => {
    const lie = (shape: BufferGeometry): BufferGeometry =>
      set(shape, i < 3 ? [(i - 1) * 0.036, 0, 0] : [-0.004, 0.024, 0.01], [0, i < 3 ? 0 : 0.5, 0]);
    return [
      gloss(tone, lie(box(fine, [0.03, 0.022, 0.082], 0.007, [0, 0.011, 0.018]))),
      gloss(T.black, lie(box(fine, [0.027, 0.02, 0.05], 0.006, [0, 0.011, -0.046]))),
      ...(fine ? [gloss(tone, lie(box(false, [0.014, 0.012, 0.012], 0, [0, 0.011, 0.062])))] : []),
    ];
  });
};

const paperReam: GoodsMaker = (fine, [wrap = T.cobalt]) => [
  matte(wrap, box(fine, [0.21, 0.056, 0.29], 0.005, [0, 0.028, 0])),
  patch('ream', 0.19, 0.127, [0, 0.0572, 0.05], wrap),
  matte(
    T.white,
    box(fine, [0.204, 0.003, 0.286], 0.001, [0.004, 0.058, -0.08])
      .scale(1, 1, 0.42)
      .translate(0, 0, -0.06),
  ),
  stuck('ream', 0.066, 0.044, [0, 0.028, 0.145], wrap),
];

const ringBinder: GoodsMaker = (fine, [cloth = T.brick, spare = T.forest]) => {
  const one = (tone: string, x: number, lean: number): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry => set(shape, [x, 0, 0], [0, 0, lean]);
    return [
      matte(tone, place(box(fine, [0.06, 0.27, 0.006], 0.003, [0, 0.135, 0.117]))),
      matte(tone, place(box(fine, [0.005, 0.27, 0.235], 0.002, [-0.0275, 0.135, 0]))),
      matte(tone, place(box(fine, [0.005, 0.27, 0.235], 0.002, [0.0275, 0.135, 0]))),
      matte(T.white, place(box(false, [0.044, 0.25, 0.21], 0, [0, 0.135, -0.004]))),
      print('bills', place(flat(0.036, 0.09, [0, 0.185, 0.1212])), T.paper),
      gloss(
        T.steel,
        place(
          facing(
            turned(
              fine,
              [
                [0.008, 0],
                [0.012, 0.002, 0.001],
                [0.012, 0.004],
                [0.008, 0.004],
              ],
              { near: 14, far: 6 },
            ),
            [0, 0.055, 0.119],
          ),
        ),
      ),
      gloss(T.black, place(facing(drum(false, 0.008, 0.002), [0, 0.055, 0.1195]))),
    ];
  };
  return [...one(cloth, -0.033, 0), ...one(spare, 0.034, 0)];
};

const documentWallet: GoodsMaker = (fine, [card = T.mustard, papers = T.white]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.16, 0, 0]);
  return [
    matte(card, lean(board(fine, [0.26, 0.2, 0.006], 0.006, 0.002, [0, 0.1, -0.012]))),
    matte(papers, lean(board(fine, [0.225, 0.2, 0.008], 0.002, 0.001, [0.006, 0.116, -0.004]))),
    matte(card, lean(board(fine, [0.26, 0.155, 0.006], 0.006, 0.002, [0, 0.0775, 0.006]))),
    print('important', lean(flat(0.12, 0.06, [0, 0.085, 0.0102])), T.paper),
    matte(T.black, lean(box(fine, [0.012, 0.2, 0.002], 0.0008, [0.105, 0.1, 0.0105]))),
  ];
};

const stickyNotes: GoodsMaker = (fine, [first = T.lemon, second = T.blush, third = T.sky]) => {
  const block = (tone: string, at: At, turn: number, tall: number): Piece[] => [
    matte(tone, set(box(fine, [0.084, tall, 0.084], 0.0015, [0, tall / 2, 0]), at, [0, turn, 0])),
  ];
  const curl = sheet(2, fine ? 6 : 2, (u, v) => [
    (u - 0.5) * 0.08,
    0.002 + 0.02 * Math.max(0, v - 0.35) ** 1.6,
    0.04 - v * 0.08,
  ]);
  /* The top note, its far edge lifting. */
  curl.rotateY(0.18).translate(0, 0.083, 0);
  return [
    ...block(third, [0, 0, 0], 0, 0.03),
    ...block(second, [0.003, 0.03, 0], -0.12, 0.026),
    ...block(first, [0, 0.056, 0], 0.18, 0.026),
    print('rentNote', curl, first),
  ];
};

const deskCalendar: GoodsMaker = (fine, [stand = T.oak, wireTone = T.black]) => {
  const lean = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.012, 0.045], [-0.32, 0, 0]);
  return [
    matte(stand, box(fine, [0.19, 0.014, 0.13], 0.004, [0, 0.007, 0])),
    matte(T.paper, lean(board(fine, [0.17, 0.17, 0.006], 0.004, 0.001, [0, 0.085, 0]))),
    print('month', lean(flat(0.164, 0.156, [0, 0.081, 0.0042])), T.paper),
    matte(
      stand,
      set(box(fine, [0.17, 0.165, 0.005], 0.001, [0, 0.0825, 0]), [0, 0.012, -0.052], [0.27, 0, 0]),
    ),
    ...Array.from({ length: fine ? 9 : 3 }, (_, i) =>
      gloss(
        wireTone,
        lean(
          wire(
            fine,
            [
              [0, 0.006, 0.006],
              [0, 0.014, 0.004],
              [0, 0.012, -0.008],
              [0, 0.002, -0.004],
            ],
            0.0013,
            5,
          ).translate(-0.07 + (i * 0.14) / (fine ? 8 : 2), 0.164, 0),
        ),
      ),
    ),
  ];
};

/** Something flat for the wall, leaning where it is sold. */
function leaning(
  fine: boolean,
  size: readonly [number, number],
  label: LabelId,
  frame: string,
  border: number,
  foot: Piece[] = [],
): Piece[] {
  const [w, h] = size;
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.13, 0, 0]);
  return [
    gloss(frame, lean(board(fine, [w, h, 0.012], 0.006, 0.003, [0, h / 2, 0]))),
    print(label, lean(flat(w - border * 2, h - border * 2, [0, h / 2, 0.0068])), T.paper),
    matte(
      T.card,
      set(
        box(false, [w * 0.2, h * 0.7, 0.004], 0, [0, -h * 0.35, 0]),
        [0, h * 0.7, -h * 0.095],
        [0.2, 0, 0],
      ),
    ),
    ...foot,
  ];
}

const wallPlanner: GoodsMaker = (fine, [frame = T.black]) =>
  leaning(fine, [0.36, 0.27], 'planner', frame, 0.008);

const whiteboard: GoodsMaker = (fine, [frame = T.steel, pens = T.tomato]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.13, 0, 0]);
  return [
    ...leaning(fine, [0.34, 0.255], 'board', frame, 0.012),
    gloss(frame, lean(box(fine, [0.16, 0.006, 0.03], 0.002, [0.03, 0.014, 0.02]))),
    gloss(pens, lean(bar(fine, [-0.02, 0.0235, 0.024], [0.04, 0.0235, 0.024], 0.006, 8))),
    matte(T.black, lean(box(fine, [0.036, 0.016, 0.02], 0.003, [0.078, 0.025, 0.02]))),
  ];
};

const stapler: GoodsMaker = (fine, [body = T.tomato, metal = T.steel]) => {
  const arm = cut(
    [
      [-0.075, 0],
      [0.066, 0],
      [0.078, 0.008],
      [0.074, 0.022],
      [0.04, 0.03],
      [-0.06, 0.034],
      [-0.078, 0.022],
    ],
    0.032,
    0.007,
    fine,
  );
  return [
    gloss(T.black, box(fine, [0.165, 0.01, 0.036], 0.004, [0, 0.005, 0])),
    gloss(metal, box(fine, [0.14, 0.012, 0.022], 0.002, [0.004, 0.034, 0]).rotateZ(0.09)),
    gloss(body, arm.rotateZ(0.12).translate(0, 0.036, 0)),
    gloss(T.black, box(fine, [0.024, 0.034, 0.03], 0.004, [-0.062, 0.022, 0])),
    gloss(metal, box(fine, [0.022, 0.003, 0.02], 0.001, [0.066, 0.0112, 0])),
  ];
};

const scissors: GoodsMaker = (fine, [grips = T.tomato, metal = T.steel]) => {
  const half = (side: 1 | -1): Piece[] => {
    const lie = (shape: BufferGeometry): BufferGeometry =>
      set(laid(shape), [0, 0.006 + (side > 0 ? 0.005 : 0), 0], [0, side * 0.17, 0]);
    return [
      gloss(
        metal,
        lie(
          cut(
            [
              [-0.009, -0.03],
              [0.009, -0.03],
              [0.008, 0.06],
              [-side * 0.008, 0.115],
              [-0.009, 0.06],
            ],
            0.004,
            0.001,
            fine,
          ),
        ),
      ),
      gloss(
        grips,
        lie(
          wire(
            fine,
            [
              [0, -0.024, 0],
              [side * 0.004, -0.05, 0],
              [side * 0.034, -0.066, 0],
              [side * 0.036, -0.1, 0],
              [side * 0.012, -0.116, 0],
              [-side * 0.006, -0.096, 0],
              [-side * 0.006, -0.066, 0],
              [side * 0.004, -0.05, 0],
            ],
            0.0075,
            22,
          ),
        ),
      ),
    ];
  };
  return [
    ...half(1),
    ...half(-1),
    gloss(T.brass, drum(fine, 0.007, 0.004, 0.001, { near: 12, far: 6 }).translate(0, 0.012, 0)),
  ];
};

const stickyTape: GoodsMaker = (fine, [body = T.mustard, core = T.white]) => {
  const side = cut(
    [
      [-0.075, 0],
      [0.075, 0],
      [0.078, 0.03],
      [0.068, 0.05],
      [0.058, 0.03],
      [0.03, 0.03],
      [-0.02, 0.05],
      [-0.052, 0.05],
      [-0.076, 0.03],
    ],
    0.05,
    0.006,
    fine,
  );
  const roll = turned(
    fine,
    [
      [0.022, 0],
      [0.036, 0, 0.001],
      [0.036, 0.022, 0.001],
      [0.022, 0.022],
      [0.022, 0.001],
    ],
    { near: 22, far: 10, ease: 1 },
  );
  return [
    gloss(body, side),
    glass(T.amber, set(roll, [-0.03, 0.056, -0.011], [Math.PI / 2, 0, 0])),
    gloss(
      core,
      set(
        turned(
          fine,
          [
            [0.018, 0],
            [0.0225, 0],
            [0.0225, 0.023],
            [0.018, 0.023],
            [0.018, 0],
          ],
          { near: 18, far: 8, ease: 0 },
        ),
        [-0.03, 0.056, -0.0115],
        [Math.PI / 2, 0, 0],
      ),
    ),
    gloss(T.steel, box(fine, [0.004, 0.012, 0.03], 0.001, [0.069, 0.052, 0])),
    glass(
      T.amber,
      sheet(1, 2, (u, v) => [-0.02 + v * 0.088, 0.0905 - v * 0.034, (0.5 - u) * 0.022]),
    ),
  ];
};

const envelopes: GoodsMaker = (fine, [paper = T.white, band = T.tomato]) => {
  const roll = dice(17);
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.2, 0, 0]);
  const n = fine ? 6 : 3;
  return [
    ...Array.from({ length: n }, (_, i) =>
      matte(
        paper,
        lean(
          box(false, [0.2, 0.11, 0.034 / n], 0, [
            (roll() - 0.5) * 0.004,
            0.055 + roll() * 0.003,
            -0.034 + (i * 0.036) / n,
          ]),
        ),
      ),
    ),
    print('envelope', lean(flat(0.2, 0.108, [0, 0.055, 0.0012])), paper),
    matte(band, lean(box(fine, [0.022, 0.116, 0.045], 0.002, [-0.06, 0.056, -0.017]))),
  ];
};

const stamps: GoodsMaker = (fine, [cover = T.cobalt]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.2, 0, 0]);
  const open = (side: 1 | -1): BufferGeometry[] => [
    lean(
      board(fine, [0.086, 0.11, 0.004], 0.004, 0.001, [side * 0.043, 0.055, 0]).translate(
        -side * 0.0,
        0,
        0,
      ),
    ),
  ];
  return [
    ...[...open(1), ...open(-1)].map((shape) => matte(cover, shape)),
    print('postage', lean(flat(0.08, 0.1, [0.043, 0.055, 0.003])), T.paper),
    print('postage', lean(flat(0.08, 0.1, [-0.043, 0.055, 0.003])), T.paper),
    matte(
      T.card,
      set(box(false, [0.03, 0.08, 0.003], 0, [0, -0.04, 0]), [0, 0.085, -0.018], [0.24, 0, 0]),
    ),
  ];
};

const rubberStamp: GoodsMaker = (fine, [wood = T.oak, pad = T.tomato]) => [
  gloss(
    wood,
    turned(
      fine,
      [
        [0, 0.03],
        [0.012, 0.03],
        [0.009, 0.05, 0.01],
        [0.02, 0.08, 0.014],
        [0.014, 0.1, 0.01],
        [0, 0.102],
      ],
      { near: 18, ease: 3 },
    ).translate(-0.02, 0, 0),
  ),
  matte(wood, box(fine, [0.07, 0.02, 0.042], 0.004, [-0.02, 0.022, 0])),
  matte(T.black, box(fine, [0.068, 0.012, 0.04], 0.001, [-0.02, 0.006, 0])),
  gloss(T.black, box(fine, [0.066, 0.012, 0.05], 0.004, [0.068, 0.006, 0.018])),
  matte(pad, box(fine, [0.056, 0.004, 0.04], 0.001, [0.068, 0.013, 0.018])),
];

const organiser: GoodsMaker = (fine, [mesh = T.forest, inside = T.black]) => {
  const pot = (x: number, w: number, h: number, d: number, z: number): Piece[] => [
    gloss(mesh, box(fine, [w, h, 0.005], 0.002, [x, h / 2, z + d / 2])),
    gloss(mesh, box(fine, [w, h, 0.005], 0.002, [x, h / 2, z - d / 2])),
    gloss(mesh, box(fine, [0.005, h, d], 0.002, [x - w / 2, h / 2, z])),
    gloss(mesh, box(fine, [0.005, h, d], 0.002, [x + w / 2, h / 2, z])),
    matte(inside, box(false, [w, 0.006, d], 0, [x, 0.003, z])),
  ];
  return [
    ...pot(-0.055, 0.085, 0.1, 0.1, 0),
    ...pot(0.05, 0.11, 0.06, 0.1, 0),
    ...pen(fine, T.tomato, T.white, [-0.07, 0.008, 0.01], 0.12),
    ...pen(fine, T.cobalt, T.white, [-0.045, 0.008, -0.02], -0.1),
    ...pen(fine, T.mustard, T.mustard, [-0.055, 0.008, 0.02], -0.02, 0.005, 0.17),
    matte(T.lemon, box(fine, [0.076, 0.05, 0.03], 0.002, [0.05, 0.036, 0.02])),
    matte(T.white, box(fine, [0.09, 0.075, 0.012], 0.001, [0.05, 0.045, -0.024])),
  ];
};

export const DESK = {
  'biro-pack': biros,
  'good-pen': goodPen,
  'marker-set': markers,
  'highlighter-set': highlighters,
  'paper-ream': paperReam,
  'ring-binder': ringBinder,
  'document-wallet': documentWallet,
  'sticky-notes': stickyNotes,
  'desk-calendar': deskCalendar,
  'wall-planner': wallPlanner,
  'stapler-desk': stapler,
  'scissors-pair': scissors,
  'sticky-tape': stickyTape,
  'envelope-pack': envelopes,
  'stamp-book': stamps,
  'rubber-stamp': rubberStamp,
  'desk-organiser': organiser,
  'whiteboard-small': whiteboard,
} as const;
