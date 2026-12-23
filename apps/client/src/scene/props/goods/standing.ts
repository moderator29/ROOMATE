/**
 * What stands on the floor and the flat's own furniture has no piece for:
 * the bunk, the bed that folds, racks, stands, shelves and a mirror. Sizes
 * follow the flat (a seat at 0.30, a bed at 0.34). Metres, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, cut, dice, flat, pushed, rod, roundedRect, set, sheet } from './form.ts';
import { bar, board, box, drum, facing, turned, wire } from './kit.ts';
import { gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** A pillow lying flat, its middle at `at`. */
const headrest = (fine: boolean, w: number, d: number, tone: string, at: At): Piece[] => [
  matte(tone, block([w, 0.082, d], 0.038, at, fine, 1)),
];

const bunkBed: GoodsMaker = (fine, [frame = T.oak, first = T.cobalt, second = T.tomato]) => {
  const [w, d] = [1.3, 0.72];
  const bunk = (y: number, cloth: string, slept: boolean): Piece[] => [
    ...[-1, 1].map((side) =>
      matte(frame, box(fine, [w, 0.075, 0.03], 0.007, [0, y - 0.05, side * (d / 2 - 0.015)])),
    ),
    ...(fine ? [-1, 1] : []).map((side) =>
      matte(frame, box(false, [0.03, 0.075, d], 0, [side * (w / 2 - 0.02), y - 0.05, 0])),
    ),
    matte(T.white, block([w - 0.08, 0.09, d - 0.07], 0.024, [0, y - 0.03, 0], false)),
    ...headrest(fine, 0.26, 0.44, T.white, [-w / 2 + 0.2, y + 0.055, 0]),
    matte(
      cloth,
      block(
        [w * 0.62, 0.062, d - 0.045],
        0.026,
        [slept ? 0.16 : 0.2, y + 0.026, slept ? 0.012 : 0],
        fine,
        1,
      ),
    ),
    matte(
      T.cream,
      block(
        [0.1, 0.07, d - 0.04],
        0.028,
        [slept ? -0.23 : -0.19, y + 0.03, slept ? 0.012 : 0],
        fine,
        1,
      ),
    ),
  ];
  return [
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z) =>
        matte(
          frame,
          box(fine && z > 0, [0.05, 1.32, 0.05], 0.009, [
            x * (w / 2 - 0.025),
            0.66,
            z * (d / 2 - 0.025),
          ]),
        ),
      ),
    ),
    ...bunk(0.32, first, true),
    ...bunk(0.98, second, false),
    ...(fine ? [1.12, 1.22] : [1.17]).flatMap((y) => [
      matte(frame, box(fine, [w - 0.4, 0.034, 0.022], 0.007, [-0.16, y, d / 2 - 0.02])),
      matte(frame, box(false, [w - 0.06, 0.034, 0.022], 0, [0, y, -d / 2 + 0.02])),
    ]),
    /* The ladder, and a sock on it. */
    ...[0.32, 0.55].map((x) =>
      matte(frame, box(false, [0.028, 1.2, 0.028], 0, [x, 0.6, d / 2 + 0.012])),
    ),
    ...(fine ? [0.18, 0.4, 0.62, 0.84] : [0.4]).map((y) =>
      matte(frame, bar(fine, [0.32, y, d / 2 + 0.012], [0.55, y, d / 2 + 0.012], 0.012, 8)),
    ),

    ...(fine
      ? [
          matte(T.mustard, box(true, [0.036, 0.11, 0.034], 0.009, [0.4, 0.8, d / 2 + 0.022])),
          matte(T.mustard, box(true, [0.036, 0.034, 0.066], 0.011, [0.4, 0.738, d / 2 + 0.04])),
        ]
      : []),
  ];
};

/** The line a blanket takes over the sofa bed: depth, height, from its front hem back. */
const BLANKET: readonly (readonly [number, number])[] = [
  [0.722, 0.12],
  [0.722, 0.2],
  [0.722, 0.262],
  [0.7, 0.286],
  [0.6, 0.29],
  [0.48, 0.29],
  [0.36, 0.292],
  [0.3, 0.304],
  [0.2, 0.306],
  [0.1, 0.306],
];

const sofaBed: GoodsMaker = (fine, [cloth = T.teal, wood = T.oak, blanket = T.mustard]) => {
  const [w, d] = [1.3, 0.62];
  return [
    /* Half way between: the seat pulled out, the back not yet down. */
    matte(cloth, block([w, 0.14, d], 0.035, [0, 0.22, 0], fine, 1)),
    matte(cloth, block([w, 0.12, 0.42], 0.035, [0, 0.215, 0.5], fine, 1)),
    ...[-0.32, 0.32].map((x) =>
      matte(
        cloth,
        set(
          block([0.63, 0.13, 0.42], 0.045, [0, 0, 0], fine),
          [x, 0.48, -0.24],
          [Math.PI / 2 - 0.3, 0, 0],
        ),
      ),
    ),
    ...(fine
      ? [-0.32, 0.32].flatMap((x) =>
          [-0.14, 0.14].map((dx) =>
            gloss(
              wood,
              set(
                drum(true, 0.013, 0.01, 0.003, { near: 7 }),
                [x + dx, 0.5, -0.166],
                [Math.PI / 2 - 0.3, 0, 0],
              ),
            ),
          ),
        )
      : []),
    ...[-1, 1].flatMap((x) => [
      matte(wood, box(fine, [0.045, 0.15, 0.045], 0.009, [x * (w / 2 - 0.07), 0.075, 0.24])),
      matte(wood, box(false, [0.045, 0.15, 0.045], 0, [x * (w / 2 - 0.07), 0.075, -0.24])),
      matte(wood, box(fine, [0.045, 0.155, 0.045], 0.009, [x * (w / 2 - 0.07), 0.077, 0.66])),
    ]),
    ...headrest(fine, 0.4, 0.27, T.white, [-0.36, 0.34, 0.02]),
    /* A blanket somebody slept under: rucked across the seat and hanging off the front. */
    matte(
      blanket,
      sheet(fine ? 12 : 4, fine ? 9 : 5, (u, v) => {
        const step = v * (BLANKET.length - 1);
        const low = Math.min(BLANKET.length - 2, Math.floor(step));
        const [[z0, y0], [z1, y1]] = [BLANKET[low] ?? [0, 0], BLANKET[low + 1] ?? [0, 0]];
        const t = step - low;
        /* Rucks lift it off the seat; they never push it in. */
        const ruck = 0.007 * (1 + Math.sin(u * 13 + v * 5) * Math.sin(v * 9 + 1));
        return [
          -0.04 + u * 0.64 + 0.03 * Math.sin(v * 6),
          y0 + (y1 - y0) * t + (low < 2 ? 0 : ruck),
          z0 + (z1 - z0) * t + (low < 2 ? ruck : 0),
        ];
      }),
    ),
    matte(
      blanket,
      rod(
        Array.from({ length: 7 }, (_, i): At => [
          -0.03 + i * 0.105,
          0.318 + 0.008 * Math.sin(i * 2.1),
          0.12 + 0.02 * Math.sin(i * 1.7),
        ]),
        0.026,
        fine ? 10 : 5,
        fine ? 6 : 4,
      ),
    ),
  ];
};

/** One shoe, toe to +z. */
function shoe(fine: boolean, tone: string, at: At, turn: number): Piece[] {
  const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, [0, turn, 0]);
  const side: [number, number][] = [
    [-0.068, 0.012],
    [0.066, 0.012],
    [0.074, 0.024],
    [0.05, 0.036],
    [0.014, 0.046],
    [-0.012, 0.07],
    [-0.066, 0.074],
  ];
  return [
    matte(tone, place(cut(side, 0.05, 0.012, fine).rotateY(-Math.PI / 2))),
    gloss(T.white, place(box(fine, [0.056, 0.014, 0.148], 0.006, [0, 0.007, 0.002]))),
    ...(fine
      ? [0.01, 0.026].map((z) =>
          matte(
            T.white,
            place(box(false, [0.032, 0.004, 0.005], 0, [0, 0.05 - (z - 0.01) * 0.5, z])),
          ),
        )
      : []),
  ];
}

const shoeRack: GoodsMaker = (fine, [wood = T.oak, first = T.tomato, second = T.cobalt]) => {
  const [w, d] = [0.72, 0.24];
  return [
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z) =>
        matte(
          wood,
          box(false, [0.03, 0.44, 0.03], 0, [x * (w / 2 - 0.015), 0.22, z * (d / 2 - 0.015)]),
        ),
      ),
    ),
    ...[0.09, 0.26, 0.43].flatMap((y) =>
      (fine ? [-0.075, -0.025, 0.025, 0.075] : [0]).map((z) =>
        matte(wood, box(false, [w - 0.03, 0.014, fine ? 0.034 : 0.18], 0, [0, y, z])),
      ),
    ),
    /* What each shelf's slats are nailed to. */
    ...(fine ? [0.075, 0.245, 0.415] : []).flatMap((y) =>
      [-1, 1].map((x) =>
        matte(wood, box(false, [0.018, 0.018, d - 0.05], 0, [x * (w / 2 - 0.022), y, 0])),
      ),
    ),
    ...shoe(fine, first, [-0.24, 0.267, 0.01], 0.08),
    ...shoe(fine, first, [-0.17, 0.267, 0.01], -0.04),
    ...shoe(fine, second, [0.02, 0.097, 0.01], 0),
    ...shoe(fine, second, [0.09, 0.097, 0.0], 0.1),
    /* And the ones that never made it. */
    ...shoe(fine, T.mustard, [0.05, 0, 0.23], 1.1),
    ...(fine ? shoe(true, T.mustard, [0.2, 0, 0.2], -0.5) : []),
  ];
};

const coatStand: GoodsMaker = (fine, [wood = T.walnut, coat = T.mustard, scarf = T.tomato]) => [
  gloss(
    wood,
    turned(
      fine,
      [
        [0, 0],
        [0.15, 0, 0.006],
        [0.14, 0.024, 0.01],
        [0.03, 0.04, 0.02],
        [0, 0.04],
      ],
      { near: 18, far: 6 },
    ),
  ),
  gloss(
    wood,
    turned(
      fine,
      [
        [0.022, 0.03],
        [0.018, 0.6],
        [0.02, 1.16],
        [0.026, 1.2, 0.01],
        [0.018, 1.24],
        [0, 1.25],
      ],
      { near: 14, far: 6 },
    ),
  ),
  ...Array.from({ length: fine ? 6 : 4 }, (_, i) => {
    const a = (i / (fine ? 6 : 4)) * Math.PI * 2 + 0.26;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const y = i % 2 === 0 ? 1.12 : 1.0;
    return gloss(
      wood,
      wire(
        fine,
        [
          [s * 0.01, y - 0.04, c * 0.01],
          [s * 0.09, y - 0.02, c * 0.09],
          [s * 0.13, y + 0.05, c * 0.13],
        ],
        0.0105,
        fine ? 5 : 2,
      ),
    );
  }),
  /* A coat, hung by its loop: the cloth falls in folds and widens at the hem. */
  matte(
    coat,
    pushed(
      turned(
        fine,
        [
          [0, -0.55],
          [0.118, -0.55],
          [0.108, -0.34],
          [0.092, -0.14],
          [0.072, -0.05, 0.03],
          [0.03, -0.006, 0.014],
          [0, 0],
        ],
        { deep: 0.46, near: 22, far: 7 },
      ),
      (p) => {
        const down = Math.min(1, -p.y / 0.55);
        const k = 1 + 0.13 * down * Math.sin(Math.atan2(p.x, p.z) * 7 + 0.6);
        p.x *= k;
        p.z *= k;
      },
    ).translate(0.03, 1.13, 0.1),
  ),
  ...[-1, 1].map((x) =>
    matte(
      coat,
      rod(
        [
          [0.03 + x * 0.034, 1.088, 0.1],
          [0.03 + x * 0.104, 0.98, 0.108],
          [0.03 + x * 0.122, 0.82, 0.118],
          [0.03 + x * 0.116, 0.7, 0.13],
        ],
        0.03,
        fine ? 6 : 3,
        fine ? 8 : 4,
      ),
    ),
  ),
  ...(fine ? [-1, 1] : []).map((x) =>
    matte(
      coat,
      rod(
        [
          [0.03 + x * 0.03, 1.118, 0.092],
          [0.03 + x * 0.034, 1.09, 0.128],
          [0.036, 1.0, 0.147],
        ],
        0.0095,
        4,
        5,
      ),
    ),
  ),
  ...(fine
    ? [0.95, 0.86, 0.77].map((y, i) =>
        gloss(
          T.black,
          facing(drum(true, 0.0095, 0.006, 0.001, { near: 6 }), [0.046, y, 0.144 + i * 0.005]),
        ),
      )
    : []),
  /* The scarf goes over the next arm, one end longer than the other. */
  matte(scarf, box(fine, [0.052, 0.42, 0.02], 0.009, [-0.1, 0.905, 0.004])),
  matte(scarf, box(fine, [0.052, 0.32, 0.02], 0.009, [-0.1, 0.955, -0.05])),
  matte(scarf, box(false, [0.052, 0.022, 0.074], 0.01, [-0.1, 1.116, -0.023])),
  ...(fine ? [0.73, 0.8] : []).map((y) =>
    matte(T.white, box(false, [0.054, 0.014, 0.022], 0, [-0.1, y, 0.004])),
  ),
];

const roomDivider: GoodsMaker = (fine, [frame = T.walnut, panel = T.cream]) => {
  const [w, h] = [0.4, 1.16];
  const leafOf = (x: number, z: number, turn: number): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry => set(shape, [x, 0, z], [0, turn, 0]);
    return [
      matte(
        frame,
        place(
          cut(roundedRect(w, h, 0.012, 1), 0.028, 0.004, fine, [
            roundedRect(w - 0.06, h - 0.07, 0.004, 1),
          ]).translate(0, h / 2 + 0.03, 0),
        ),
      ),
      matte(panel, place(box(false, [w - 0.056, h - 0.066, 0.006], 0, [0, h / 2 + 0.03, 0]))),
      ...(fine ? [0.32, 0.61, 0.9] : []).map((y) =>
        matte(frame, place(box(false, [w - 0.05, 0.016, 0.018], 0, [0, y, 0]))),
      ),
      ...(fine
        ? [matte(frame, place(box(false, [0.016, h - 0.06, 0.018], 0, [0, h / 2 + 0.03, 0])))]
        : []),
      ...(fine ? [-1, 1] : []).map((side) =>
        matte(frame, place(box(false, [0.034, 0.032, 0.03], 0, [side * (w / 2 - 0.03), 0.016, 0]))),
      ),
    ];
  };
  return [
    ...leafOf(-0.376, 0.02, 0.36),
    ...leafOf(0, 0.02, -0.36),
    ...leafOf(0.376, 0.02, 0.36),
    /* A towel thrown over the top. */
    matte(
      T.tomato,
      set(box(fine, [0.2, 0.3, 0.044], 0.01, [0, 1.06, 0]), [0.376, 0, 0.02], [0, 0.36, 0]),
    ),
    matte(
      T.white,
      set(box(false, [0.202, 0.016, 0.046], 0, [0, 0.95, 0]), [0.376, 0, 0.02], [0, 0.36, 0]),
    ),
  ];
};

const fullMirror: GoodsMaker = (fine, [frame = T.oak, note = T.lemon]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.13, 0, 0]);
  const [w, h] = [0.46, 1.16];
  return [
    matte(
      frame,
      lean(
        cut(roundedRect(w, h, 0.03, fine ? 5 : 2), 0.034, 0.008, fine, [
          roundedRect(w - 0.07, h - 0.07, 0.016, fine ? 4 : 1),
        ]).translate(0, h / 2, 0),
      ),
    ),
    /* What it shows: the light from a window across the room. */
    print('glass', lean(flat(w - 0.068, h - 0.068, [0, h / 2, 0.006])), T.white),
    matte(T.taupe, lean(board(false, [w - 0.06, h - 0.06, 0.004], 0.014, 0, [0, h / 2, -0.002]))),
    matte(
      note,
      lean(set(box(false, [0.07, 0.07, 0.001], 0, [0, 0, 0]), [-0.14, 0.86, 0.0075], [0, 0, 0.09])),
    ),
    matte(
      T.walnut,
      set(box(fine, [0.05, 1.0, 0.02], 0.005, [0, -0.5, 0]), [0, 1.0, -0.15], [0.12, 0, 0]),
    ),
  ];
};

/** Things on a shelf: spines, then a pot and a box. */
function shelved(
  fine: boolean,
  y: number,
  from: number,
  to: number,
  seed: number,
  z: number,
): Piece[] {
  const roll = dice(seed);
  const tones = [T.tomato, T.cobalt, T.mustard, T.forest, T.cream, T.brick, T.teal, T.ink];
  const out: Piece[] = [];
  let x = from;
  for (let i = 0; x < to; i += 1) {
    const w = (fine ? 0.02 : 0.15) + roll() * 0.018;
    const h = 0.13 + roll() * 0.05;
    out.push(
      matte(
        tones[Math.floor(roll() * 8)] ?? T.cream,
        box(false, [w, h, 0.12], 0, [x + w / 2, y + h / 2, z + roll() * 0.014]),
      ),
    );
    x += w + 0.0015;
  }
  return out;
}

const bookshelf: GoodsMaker = (fine, [wood = T.walnut, back = T.forest]) => {
  const [w, h, d] = [0.72, 1.3, 0.24];
  const decks = [0.08, 0.32, 0.56, 0.8, 1.04];
  return [
    ...[-1, 1].map((side) =>
      matte(wood, box(fine, [0.026, h, d], 0.005, [side * (w / 2 - 0.013), h / 2, 0])),
    ),
    matte(back, box(false, [w - 0.04, h - 0.08, 0.01], 0, [0, h / 2 + 0.03, -d / 2 + 0.008])),
    ...[...decks, h].map((y) =>
      matte(
        wood,
        box(
          fine && y > 0.9,
          [w - (y === h ? -0.01 : 0.05), 0.024, d - (y === h ? -0.012 : 0.006)],
          0.005,
          [0, y - 0.012, 0],
        ),
      ),
    ),
    matte(wood, box(false, [w - 0.05, 0.056, 0.02], 0, [0, 0.028, d / 2 - 0.03])),
    ...shelved(fine, 1.04, -0.32, 0.1, 13, 0),
    ...(fine ? shelved(true, 0.8, -0.1, 0.3, 29, 0) : []),
    /* Everything else, on the other three. */
    gloss(
      T.white,
      turned(
        fine,
        [
          [0, 0],
          [0.036, 0, 0.004],
          [0.046, 0.07, 0.004],
          [0.04, 0.07],
        ],
        { near: 14, far: 5 },
      ).translate(0.23, 1.04, 0.02),
    ),
    matte(
      T.leaf,
      turned(
        fine,
        [
          [0, 0],
          [0.05, 0.03, 0.03],
          [0.03, 0.09, 0.03],
          [0, 0.1],
        ],
        { near: 11, far: 6 },
      ).translate(0.23, 1.1, 0.02),
    ),
    matte(T.mustard, box(false, [0.18, 0.11, 0.16], 0, [-0.22, 0.855, 0.01])),
    matte(T.rattan, box(fine, [0.28, 0.16, 0.18], 0.02, [-0.17, 0.64, 0.01])),
    gloss(
      T.cobalt,
      turned(
        fine,
        [
          [0, 0],
          [0.03, 0, 0.004],
          [0.05, 0.06, 0.03],
          [0.018, 0.13, 0.02],
          [0.022, 0.15],
        ],
        { near: 14, far: 5 },
      ).translate(0.14, 0.56, 0),
    ),
    ...headrest(fine, 0.24, 0.16, T.tomato, [0.16, 0.36, 0.01]),
    ...(fine ? [gloss(T.black, box(true, [0.22, 0.11, 0.14], 0.01, [-0.18, 0.375, 0.01]))] : []),
    matte(T.card, box(false, [0.26, 0.16, 0.18], 0, [0.18, 0.16, 0])),
    ...(fine ? shoe(true, T.white, [-0.22, 0.08, 0.02], 0.3) : []),
  ];
};

const shelfUnit: GoodsMaker = (fine, [frame = T.black, wood = T.oak]) => {
  const [w, h, d] = [0.84, 0.92, 0.3];
  return [
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z) =>
        gloss(
          frame,
          box(fine, [0.022, h, 0.022], 0.004, [x * (w / 2 - 0.011), h / 2, z * (d / 2 - 0.011)]),
        ),
      ),
    ),
    ...[0.1, 0.38, 0.66, 0.9].map((y) =>
      matte(wood, box(fine, [w - 0.012, 0.024, d - 0.01], 0.005, [0, y, 0])),
    ),
    /* The cross brace, on the one side it was ever fitted. */
    gloss(
      frame,
      bar(
        fine,
        [-w / 2 + 0.01, 0.11, -d / 2 + 0.004],
        [w / 2 - 0.01, 0.89, -d / 2 + 0.004],
        0.004,
        5,
      ),
    ),
    gloss(
      frame,
      bar(
        fine,
        [w / 2 - 0.01, 0.11, -d / 2 + 0.006],
        [-w / 2 + 0.01, 0.89, -d / 2 + 0.006],
        0.004,
        5,
      ),
    ),
    ...shelved(fine, 0.672, -0.36, -0.06, 41, 0),
    matte(T.cobalt, box(fine, [0.24, 0.13, 0.2], 0.008, [0.2, 0.737, 0])),
    matte(T.rattan, box(fine, [0.3, 0.17, 0.22], 0.02, [-0.2, 0.477, 0])),
    gloss(
      T.tomato,
      turned(
        fine,
        [
          [0, 0],
          [0.05, 0, 0.005],
          [0.06, 0.13, 0.004],
          [0.053, 0.13],
        ],
        { near: 20, far: 8 },
      ).translate(0.12, 0.392, 0),
    ),
    matte(T.card, box(fine, [0.3, 0.2, 0.22], 0.004, [0.2, 0.212, 0])),
    /* Two screws left over. */
    ...[0.02, 0.05].map((x) =>
      gloss(T.steel, bar(fine, [x, 0.915, 0.06], [x + 0.022, 0.915, 0.072], 0.0045, 6)),
    ),
  ];
};

const trunk: GoodsMaker = (fine, [body = T.forest, leather = T.walnut, metal = T.brass]) => {
  const [w, h, d] = [0.72, 0.26, 0.4];
  return [
    matte(body, block([w, h, d], 0.012, [0, h / 2 + 0.01, 0], fine)),
    matte(body, block([w + 0.012, 0.085, d + 0.012], 0.026, [0, h + 0.045, 0], fine, 1)),
    ...[-0.22, 0.22].flatMap((x) => [
      matte(leather, box(fine, [0.045, h + 0.092, d + 0.024], 0.009, [x, h / 2 + 0.046, 0])),
      gloss(metal, box(fine, [0.058, 0.05, 0.01], 0.004, [x, h - 0.03, d / 2 + 0.014])),
    ]),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) =>
        [0.034, h + 0.045].map((y) =>
          gloss(
            metal,
            block([0.05, 0.05, 0.05], 0.01, [x * (w / 2 - 0.017), y, z * (d / 2 - 0.017)], fine, 1),
          ),
        ),
      ),
    ),
    gloss(metal, box(fine, [0.07, 0.08, 0.012], 0.005, [0, h - 0.01, d / 2 + 0.008])),
    matte(T.black, box(false, [0.008, 0.022, 0.002], 0, [0, h - 0.02, d / 2 + 0.015])),
    ...[-1, 1].map((x) =>
      matte(
        leather,
        wire(
          fine,
          [
            [x * w * 0.5, 0.2, -0.07],
            [x * (w * 0.5 + 0.03), 0.175, -0.05],
            [x * (w * 0.5 + 0.03), 0.175, 0.05],
            [x * w * 0.5, 0.2, 0.07],
          ],
          0.0095,
          6,
        ),
      ),
    ),
    /* The corner of something somebody shut in it. */
    matte(
      T.tomato,
      set(
        cut(
          [
            [-0.05, 0],
            [0.05, 0],
            [0.012, -0.075],
          ],
          0.004,
          0,
          false,
        ),
        [0.12, h + 0.006, d / 2 + 0.009],
        [0, 0, 0.1],
      ),
    ),
  ];
};

const deskChair: GoodsMaker = (fine, [cloth = T.cobalt, metal = T.black]) => [
  ...Array.from({ length: 5 }, (_, i): Piece[] => {
    const a = (i / 5) * Math.PI * 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    return [
      gloss(
        metal,
        bar(fine, [s * 0.02, 0.066, c * 0.02], [s * 0.2, 0.05, c * 0.2], 0.0155, 5, 0.0105),
      ),
      gloss(
        T.black,
        set(
          drum(fine, 0.022, 0.026, 0.002, { near: 8, far: 3, ease: 0 }),
          [s * 0.2 - Math.cos(a) * 0.013, 0.022, c * 0.2 + Math.sin(a) * 0.013],
          [0, a, 0],
        ),
      ),
    ];
  }).flat(),
  gloss(T.steel, drum(fine, 0.016, 0.17, 0.003, { near: 14, far: 6 }).translate(0, 0.07, 0)),
  gloss(metal, box(fine, [0.16, 0.026, 0.18], 0.008, [0, 0.242, 0])),
  matte(cloth, block([0.4, 0.072, 0.38], 0.032, [0, 0.286, 0.01], fine)),
  gloss(
    metal,
    wire(
      fine,
      [
        [0, 0.25, -0.12],
        [0, 0.26, -0.22],
        [0, 0.4, -0.235],
        [0, 0.56, -0.215],
      ],
      0.014,
      10,
    ),
  ),
  matte(
    cloth,
    set(block([0.36, 0.34, 0.06], 0.028, [0, 0, 0], fine), [0, 0.58, -0.18], [-0.1, 0, 0]),
  ),
  ...[-1, 1].flatMap((side) => [
    gloss(
      metal,
      wire(
        fine,
        [
          [side * 0.1, 0.25, 0],
          [side * 0.23, 0.26, 0],
          [side * 0.23, 0.42, 0],
        ],
        0.0105,
        9,
      ),
    ),
    matte(T.black, box(fine, [0.044, 0.022, 0.2], 0.009, [side * 0.23, 0.43, 0.012])),
  ]),
  /* The jumper that lives on it. */
  matte(
    T.mustard,
    set(
      block([0.3, 0.2, 0.026], 0.011, [0, 0, 0], fine, 1),
      [0.02, 0.665, -0.222],
      [-0.1, 0, 0.03],
    ),
  ),
  matte(
    T.mustard,
    set(block([0.29, 0.03, 0.12], 0.012, [0, 0, 0], fine, 1), [0.02, 0.76, -0.19], [-0.1, 0, 0.03]),
  ),
];

export const STANDING = {
  'bunk-bed': bunkBed,
  'sofa-bed': sofaBed,
  'shoe-rack': shoeRack,
  'coat-stand': coatStand,
  'room-divider': roomDivider,
  'mirror-full': fullMirror,
  'bookshelf-tall': bookshelf,
  'shelf-unit': shelfUnit,
  'storage-trunk': trunk,
  'desk-chair': deskChair,
} as const;
