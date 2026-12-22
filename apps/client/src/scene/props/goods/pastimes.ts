/**
 * What a raccoon does on a day off: music, paint, games, books, balls,
 * wheels and a tent. Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, cut, flat, hoop, oval, roundedRect, set, sheet, spun } from './form.ts';
import {
  bar,
  board,
  box,
  coil,
  drum,
  facing,
  folded,
  laid,
  patch,
  stuck,
  turned,
  wire,
} from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { glow, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

type Place = (shape: BufferGeometry) => BufferGeometry;

const leaning =
  (back: number, at: At = [0, 0, 0], turn = 0): Place =>
  (shape) =>
    set(shape, at, [-back, turn, 0]);

const guitar: GoodsMaker = (fine, [wood = T.oak, neck = T.walnut]) => {
  const lean = leaning(0.16);
  const half: [number, number][] = [
    [0.06, 0.012],
    [0.112, 0.04],
    [0.13, 0.095],
    [0.112, 0.15],
    [0.082, 0.18],
    [0.086, 0.215],
    [0.098, 0.25],
    [0.088, 0.29],
    [0.05, 0.316],
  ];
  const body: [number, number][] = [
    ...half,
    ...half.map(([x, y]): [number, number] => [-x, y]).reverse(),
  ];
  return [
    gloss(wood, lean(cut(body, 0.068, 0.006, fine))),
    ...(fine
      ? [
          gloss(
            neck,
            lean(
              cut(
                body.map(([x, y]): [number, number] => [x * 1.018, (y - 0.16) * 1.018 + 0.16]),
                0.056,
                0.003,
                true,
              ).translate(0, 0, -0.003),
            ),
          ),
        ]
      : []),
    matte(
      T.black,
      lean(facing(drum(fine, 0.037, 0.002, 0, { near: 26, far: 10 }), [0, 0.206, 0.0342])),
    ),
    gloss(
      T.cream,
      lean(
        hoop(0.041, 0.0024, 0, fine ? 26 : 10, 4)
          .rotateX(Math.PI / 2)
          .translate(0, 0.206, 0.0348),
      ),
    ),
    matte(neck, lean(box(fine, [0.082, 0.014, 0.01], 0.003, [0, 0.092, 0.038]))),
    gloss(
      neck,
      lean(
        cut(
          [
            [-0.0165, 0],
            [0.0165, 0],
            [0.0145, 0.36],
            [-0.0145, 0.36],
          ],
          0.018,
          0.004,
          fine,
        ).translate(0, 0.236, 0.036),
      ),
    ),
    gloss(
      neck,
      lean(
        cut(
          [
            [-0.0145, 0],
            [0.0145, 0],
            [0.026, 0.02],
            [0.022, 0.09],
            [-0.022, 0.09],
            [-0.026, 0.02],
          ],
          0.014,
          0.003,
          fine,
        ).translate(0, 0.594, 0.03),
      ),
    ),
    ...(fine
      ? Array.from({ length: 9 }, (_, i) =>
          gloss(
            T.brass,
            lean(
              box(false, [0.03, 0.0016, 0.0012], 0, [0, 0.584 - i * (0.034 - i * 0.0013), 0.0455]),
            ),
          ),
        )
      : []),
    ...(fine
      ? [-0.0095, -0.0032, 0.0032, 0.0095].map((x) =>
          gloss(T.chrome, lean(box(false, [0.0011, 0.505, 0.0011], 0, [x, 0.345, 0.0475]))),
        )
      : []),
    ...(fine
      ? [-1, 1].flatMap((side) =>
          [0.62, 0.645, 0.67].map((y) =>
            gloss(
              T.steel,
              lean(bar(true, [side * 0.022, y, 0.03], [side * 0.036, y, 0.03], 0.0046, 6)),
            ),
          ),
        )
      : []),
    /* The stand it came with. */
    ...[-0.075, 0.075].flatMap((x) => [
      gloss(T.black, bar(fine, [x, 0.01, 0.1], [x, 0.01, -0.13], 0.0075, 7)),
      gloss(T.black, bar(fine, [x, 0.012, -0.12], [x * 0.5, 0.2, -0.075], 0.006, 7)),
    ]),
    ...(fine ? [-0.075, 0.075] : []).map((x) =>
      gloss(T.black, bar(true, [x, 0.01, 0.09], [x, 0.035, 0.098], 0.0075, 7)),
    ),
  ];
};

const synth: GoodsMaker = (fine, [body = T.ink, accent = T.tomato]) => {
  const n = 14;
  const wide = 0.42;
  const pitch = (wide - 0.03) / n;
  return [
    gloss(body, block([wide, 0.034, 0.15], 0.009, [0, 0.017, 0], fine)),
    print(
      'piano',
      flat(wide - 0.03, 0.082, [0, 0, 0])
        .rotateX(-Math.PI / 2)
        .translate(0, 0.0352, 0.03),
      T.white,
    ),
    ...(fine
      ? Array.from({ length: n - 1 }, (_, i) => i)
          .filter((i) => ![2, 6].includes(i % 7))
          .map((i) =>
            gloss(
              T.black,
              box(false, [pitch * 0.55, 0.01, 0.05], 0, [
                -(wide - 0.03) / 2 + pitch * (i + 1),
                0.039,
                0.013,
              ]),
            ),
          )
      : [gloss(T.black, box(false, [wide - 0.06, 0.006, 0.03], 0, [0, 0.037, 0.004]))]),
    ...(fine
      ? [0, 1, 2, 3].map((i) =>
          gloss(
            i === 0 ? accent : T.white,
            drum(true, 0.0075, 0.012, 0.002, { near: 12 }).translate(
              -0.18 + i * 0.024,
              0.033,
              -0.048,
            ),
          ),
        )
      : []),
    glow(T.screen, box(false, [0.06, 0.002, 0.022], 0, [0.02, 0.035, -0.046])),
    ...[-0.17, 0.17].map((x) =>
      matte(accent, box(fine, [0.012, 0.036, 0.152], 0.004, [x * 1.24, 0.018, 0])),
    ),
  ];
};

const handDrum: GoodsMaker = (fine, [wood = T.brick, rope = T.cream]) => {
  const n = fine ? 9 : 4;
  return [
    gloss(
      wood,
      turned(
        fine,
        [
          [0, 0],
          [0.078, 0, 0.004],
          [0.066, 0.05, 0.03],
          [0.074, 0.13, 0.04],
          [0.118, 0.25, 0.03],
          [0.118, 0.27],
          [0, 0.27],
        ],
        { near: 28, ease: 3 },
      ),
    ),
    matte(
      T.vellum,
      turned(
        fine,
        [
          [0.121, 0.258],
          [0.12, 0.272, 0.004],
          [0, 0.275],
        ],
        { near: 28 },
      ),
    ),
    matte(rope, hoop(0.1205, 0.0046, 0.246, fine ? 30 : 9, fine ? 4 : 3)),
    matte(rope, hoop(0.076, 0.0046, 0.118, fine ? 24 : 6, fine ? 4 : 3)),
    ...Array.from({ length: n * 2 }, (_, i) => {
      const [a, b] = [(i / (n * 2)) * Math.PI * 2, ((i + 1) / (n * 2)) * Math.PI * 2];
      const [r1, y1, r2, y2] =
        i % 2 === 0 ? [0.122, 0.246, 0.079, 0.118] : [0.079, 0.118, 0.122, 0.246];
      return matte(
        rope,
        bar(
          false,
          [Math.sin(a) * r1, y1, Math.cos(a) * r1],
          [Math.sin(b) * r2, y2, Math.cos(b) * r2],
          0.0028,
          4,
        ),
      );
    }),
    ...(fine
      ? [0.03, 0.05].map((y) =>
          matte(
            T.mustard,
            turned(
              true,
              [
                [0.0755 - y * 0.14, y],
                [0.0748 - y * 0.14, y + 0.008],
              ],
              { near: 26, ease: 0 },
            ),
          ),
        )
      : []),
  ];
};

const paintSet: GoodsMaker = (fine, [tin = T.black]) => {
  const tones = [T.tomato, T.mustard, T.leaf, T.cobalt, T.plum, T.teal, T.blush, T.walnut];
  const lid = leaning(0.4, [0, 0.016, -0.058]);
  return [
    gloss(tin, box(fine, [0.24, 0.02, 0.12], 0.005, [0, 0.01, 0])),
    gloss(tin, lid(board(fine, [0.24, 0.11, 0.008], 0.006, 0.002, [0, 0.055, 0]))),
    print('paints', lid(flat(0.2, 0.1, [0, 0.055, 0.0048])), T.white),
    ...tones.map((tone, i) =>
      gloss(tone, box(fine, [0.022, 0.008, 0.03], 0.004, [-0.0945 + i * 0.027, 0.022, -0.022])),
    ),
    ...tones.map((tone, i) =>
      gloss(
        i < 5 ? tone : T.white,
        box(fine && i < 5, [0.022, 0.006, 0.026], 0.003, [-0.0945 + i * 0.027, 0.021, 0.012]),
      ),
    ),
    gloss(T.oak, bar(fine, [-0.1, 0.027, 0.044], [0.05, 0.027, 0.044], 0.0045, 8, 0.0034)),
    gloss(T.brass, bar(fine, [0.05, 0.027, 0.044], [0.07, 0.027, 0.044], 0.0052, 8)),
    matte(
      T.cobalt,
      turned(
        fine,
        [
          [0.0052, 0],
          [0.0066, 0.012, 0.004],
          [0, 0.034],
        ],
        { near: 8, far: 4 },
      )
        .rotateZ(-Math.PI / 2)
        .translate(0.07, 0.027, 0.044),
    ),
  ];
};

const sketchPad: GoodsMaker = (fine, [cover = T.tomato, back = T.card]) => {
  const lean = leaning(0.24);
  const n = fine ? 11 : 5;
  return [
    matte(back, lean(board(fine, [0.2, 0.25, 0.006], 0.004, 0.001, [0, 0.125, -0.007]))),
    matte(T.paper, lean(box(false, [0.192, 0.242, 0.012], 0, [0, 0.125, 0.0015]))),
    print('sketch', lean(flat(0.17, 0.17, [0, 0.112, 0.0078])), T.paper),
    /* The cover, folded over behind. */
    matte(
      cover,
      set(
        board(fine, [0.2, 0.24, 0.003], 0.004, 0.0008, [0, -0.12, 0]),
        [0, 0.246, -0.066],
        [0.2, 0, 0],
      ),
    ),
    ...Array.from({ length: n }, (_, i) =>
      gloss(
        T.black,
        lean(
          hoop(0.009, 0.0017, 0, fine ? 10 : 5, 3)
            .rotateZ(Math.PI / 2)
            .translate(-0.085 + (i * 0.17) / (n - 1), 0.248, 0),
        ),
      ),
    ),
    matte(T.mustard, bar(fine, [-0.06, 0.005, 0.045], [0.08, 0.005, 0.062], 0.005, 6)),
    matte(T.graphite, bar(fine, [0.08, 0.005, 0.062], [0.092, 0.005, 0.0634], 0.0046, 6, 0.0008)),
  ];
};

const pencils: GoodsMaker = (fine, [tin = T.forest]) => {
  const tones = [T.tomato, T.mustard, T.leafLight, T.teal, T.cobalt, T.plum, T.blush];
  const lean = leaning(0.18);
  return [
    gloss(tin, lean(board(fine, [0.17, 0.19, 0.01], 0.006, 0.002, [0, 0.095, -0.005]))),
    gloss(tin, lean(box(fine, [0.172, 0.05, 0.026], 0.004, [0, 0.025, 0.004]))),
    ...tones.flatMap((tone, i): Piece[] => {
      const x = -0.066 + i * 0.022;
      const top = 0.168 - (i % 3) * 0.008;
      return [
        gloss(tone, lean(bar(fine, [x, 0.02, 0.006], [x, top, 0.006], 0.0088, 6))),
        matte(T.oat, lean(bar(fine, [x, top, 0.006], [x, top + 0.02, 0.006], 0.0084, 6, 0.0026))),
        ...(fine
          ? [
              matte(
                tone,
                lean(bar(true, [x, top + 0.02, 0.006], [x, top + 0.027, 0.006], 0.0026, 5, 0.0004)),
              ),
            ]
          : []),
      ];
    }),
    print('helpful', lean(flat(0.036, 0.036, [0, 0.026, 0.0178])), T.paper),
  ];
};

const chess: GoodsMaker = (fine, [light = T.cream, dark = T.walnut]) => {
  const man = (x: number, z: number, tall: number, tone: string, king: boolean): Piece[] => [
    gloss(
      tone,
      turned(
        fine,
        king
          ? [
              [0, 0],
              [0.0125, 0, 0.002],
              [0.012, 0.006],
              [0.006, 0.014],
              [0.005, tall * 0.62],
              [0.01, tall * 0.66],
              [0.006, tall * 0.72],
              [0.0095, tall * 0.92, 0.003],
              [0, tall],
            ]
          : [
              [0, 0],
              [0.011, 0, 0.002],
              [0.0105, 0.005],
              [0.0045, 0.014],
              [0.0045, tall * 0.55],
              [0.0085, tall * 0.7, 0.004],
              [0, tall],
            ],
        { near: 9, far: 4, ease: 1 },
      ).translate(x, 0.028, z),
    ),
  ];
  const s = 0.03;
  const spots: [number, number, number, string, boolean][] = [
    [-3.5, 3.5, 0.036, light, false],
    [-1.5, 2.5, 0.036, light, false],
    [0.5, 3.5, 0.058, light, true],
    [2.5, 2.5, 0.036, light, false],
    [3.5, 3.5, 0.044, light, true],
    [-2.5, -3.5, 0.044, dark, true],
    [-0.5, -2.5, 0.036, dark, false],
    [0.5, -3.5, 0.058, dark, true],
    [1.5, -0.5, 0.036, dark, false],
    [3.5, -2.5, 0.036, dark, false],
  ];
  return [
    gloss(dark, box(fine, [0.27, 0.027, 0.27], 0.005, [0, 0.0135, 0])),
    print(
      'chess',
      flat(0.24, 0.24, [0, 0, 0])
        .rotateX(-Math.PI / 2)
        .translate(0, 0.0279, 0),
      T.white,
    ),
    ...spots
      .filter((_, i) => fine || i % 2 === 0)
      .flatMap(([x, z, tall, tone, king]) => man(x * s, z * s, tall, tone, king)),
    /* The one that is already out. */
    ...(fine
      ? [
          gloss(
            light,
            set(
              turned(
                true,
                [
                  [0, 0],
                  [0.011, 0, 0.002],
                  [0.0045, 0.014],
                  [0.0085, 0.026, 0.004],
                  [0, 0.036],
                ],
                { near: 8, ease: 1 },
              ),
              [0.158, 0.009, 0.05],
              [0, 0.6, Math.PI / 2],
            ),
          ),
        ]
      : []),
  ];
};

const cards: GoodsMaker = (fine, [back = T.tomato]) => {
  const lie = (x: number, z: number, y: number, turn: number): Piece[] => [
    matte(
      T.paper,
      set(laid(board(fine, [0.062, 0.09, 0.0016], 0.006, 0)), [x, y, z], [0, turn, 0]),
    ),
    print(
      'cards',
      set(flat(0.056, 0.084, [0, 0, 0]).rotateX(-Math.PI / 2), [x, y + 0.0014, z], [0, turn, 0]),
      T.white,
    ),
  ];
  return [
    matte(
      back,
      set(box(fine, [0.066, 0.094, 0.026], 0.003, [0, 0.047, 0]), [-0.044, 0, -0.03], [0, 0.24, 0]),
    ),
    print(
      'cards',
      set(flat(0.056, 0.08, [0, 0.047, 0.0139]), [-0.044, 0, -0.03], [0, 0.24, 0]),
      T.white,
    ),
    ...[0, 1, 2, 3].flatMap((i) =>
      lie(
        0.02 + i * 0.022,
        0.012 + Math.abs(i - 1.5) * 0.004,
        0.0012 + i * 0.0014,
        0.34 - i * 0.24,
      ),
    ),
  ];
};

/** A lidded carton lying flat, the way games and jigsaws are stacked. */
function gameBox(
  fine: boolean,
  w: number,
  h: number,
  d: number,
  tone: string,
  label: LabelId | null,
  top: At,
  turn = 0,
): Piece[] {
  const place: Place = (shape) => set(shape, top, [0, turn, 0]);
  const lw = Math.min(w - 0.02, (d - 0.02) * 1.5);
  return [
    matte(T.paper, place(box(fine, [w - 0.004, h * 0.5, d - 0.004], 0.002, [0, h * 0.25, 0]))),
    matte(tone, place(box(fine, [w, h * 0.78, d], 0.003, [0, h * 0.61, 0]))),
    /* The one underneath has no lid to show. */
    ...(label === null
      ? []
      : [
          print(
            label,
            place(
              flat(lw, lw / 1.5, [0, 0, 0])
                .rotateX(-Math.PI / 2)
                .translate(0, h + 0.001, 0),
            ),
            T.white,
          ),
        ]),
  ];
}

const boardGame: GoodsMaker = (fine, [tone = T.cobalt, second = T.mustard]) => {
  /* Stood on its side, face out, the way a shop shows it. */
  const lean = leaning(0.13);
  return [
    matte(tone, lean(box(fine, [0.28, 0.2, 0.05], 0.004, [0, 0.1, 0]))),
    print('game', lean(flat(0.264, 0.186, [0, 0.1, 0.0259])), T.white),
    ...(
      [
        [-0.1, 0.05, T.tomato],
        [-0.074, 0.062, second],
        [0.1, 0.054, T.leaf],
      ] as const
    ).map(([x, z, colour]) =>
      gloss(
        colour,
        turned(
          fine,
          [
            [0, 0],
            [0.011, 0, 0.002],
            [0.005, 0.016],
            [0.008, 0.024, 0.004],
            [0, 0.032],
          ],
          { near: 12, far: 5 },
        ).translate(x, 0, z),
      ),
    ),
  ];
};

const jigsaw: GoodsMaker = (fine, [tone = T.teal, second = T.brick]) => {
  const bit = (x: number, z: number, turn: number, colour: string): Piece => {
    const [a, b] = [0.013, 0.0055];
    return matte(
      colour,
      set(
        laid(
          cut(
            [
              [-a, -a],
              [-b, -a],
              [-b, -a - b],
              [b, -a - b],
              [b, -a],
              [a, -a],
              [a, -b],
              [a + b, -b],
              [a + b, b],
              [a, b],
              [a, a],
              [-a, a],
            ],
            0.004,
            0,
            false,
          ),
        ),
        [x, 0.002, z],
        [0, turn, 0],
      ),
    );
  };
  return [
    ...gameBox(fine, 0.25, 0.044, 0.18, second, null, [0, 0, 0]),
    ...gameBox(fine, 0.25, 0.044, 0.18, tone, 'jigsaw', [0.004, 0.044, -0.004], 0.07),
    bit(-0.07, 0.115, 0.4, tone),
    bit(0.02, 0.122, 1.2, T.mustard),
    bit(0.066, 0.112, 0.1, T.leaf),
  ];
};

/** A book standing with its cover to the front. `page` is how much paper it has. */
function book(
  fine: boolean,
  w: number,
  h: number,
  page: number,
  cover: string,
  label: LabelId,
  place: Place,
  size = 0.86,
): Piece[] {
  const side = Math.min(w * size, h * size);
  return [
    matte(cover, place(board(fine, [w, h, 0.004], 0.003, 0.001, [0, h / 2, page / 2 + 0.002]))),
    matte(cover, place(board(fine, [w, h, 0.004], 0.003, 0.001, [0, h / 2, -page / 2 - 0.002]))),
    matte(cover, place(box(fine, [0.005, h, page + 0.008], 0.002, [-w / 2 + 0.002, h / 2, 0]))),
    matte(T.vellum, place(box(false, [w - 0.007, h - 0.008, page], 0, [0, h / 2, 0]))),
    print(label, place(flat(side, side, [0.002, h * 0.52, page / 2 + 0.0046])), T.white),
  ];
}

const novel: GoodsMaker = (fine, [cover = T.ink, second = T.mustard]) => [
  ...book(fine, 0.125, 0.18, 0.03, cover, 'lodger', leaning(0.16, [0.01, 0, 0.012]), 0.94),
  ...book(fine, 0.125, 0.18, 0.024, second, 'guide', leaning(0.19, [-0.03, 0, -0.03], 0.1), 0.94),
  matte(
    T.tomato,
    set(box(false, [0.012, 0.05, 0.001], 0, [0, 0, 0]), [0.04, 0.196, -0.02], [-0.16, 0, 0.05]),
  ),
];

const cookbook: GoodsMaker = (fine, [cover = T.tomato, second = T.leaf]) => [
  ...book(fine, 0.19, 0.22, 0.028, cover, 'toast', leaning(0.18), 0.92),
  matte(
    second,
    set(box(false, [0.014, 0.06, 0.001], 0, [0, 0, 0]), [0.03, 0.222, -0.042], [-0.18, 0, 0.06]),
  ),
  matte(
    T.lemon,
    set(box(false, [0.02, 0.03, 0.001], 0, [0, 0, 0]), [-0.05, 0.224, -0.04], [-0.18, 0, -0.05]),
  ),
];

const goodNotebook: GoodsMaker = (fine, [cover = T.forest, band = T.mustard]) => {
  const lean = leaning(0.18);
  return [
    ...book(fine, 0.14, 0.19, 0.022, cover, 'plans', lean, 0.62),
    matte(band, lean(box(fine, [0.007, 0.194, 0.036], 0.002, [0.052, 0.095, 0]))),
    matte(band, lean(box(false, [0.006, 0.03, 0.001], 0, [0.01, -0.004, 0.014]))),
    gloss(band, lean(bar(fine, [0.077, 0.03, 0], [0.077, 0.16, 0], 0.0055, 8))),
    gloss(T.black, lean(bar(fine, [0.077, 0.13, 0], [0.077, 0.172, 0], 0.0062, 8))),
  ];
};

const yogaMat: GoodsMaker = (fine, [mat = T.plum, strap = T.mustard]) => {
  const long = 0.4;
  const r = 0.056;
  return [
    matte(mat, bar(fine, [-long / 2, r, 0], [long / 2, r, 0], r, 26)),
    ...[-1, 1].flatMap((side) =>
      [0.049, 0.036, 0.022, 0.009].map((k, i) =>
        matte(
          i % 2 === 0 ? T.blush : mat,
          bar(
            fine,
            [side * (long / 2), r, 0],
            [side * (long / 2 + 0.0008 + i * 0.0007), r, 0],
            k,
            18,
          ),
        ),
      ),
    ),
    matte(mat, box(fine, [long, 0.007, 0.05], 0.002, [0, 0.0035, 0.044])),
    ...[-0.12, 0.12].map((x) =>
      matte(strap, bar(fine, [x - 0.008, r, 0], [x + 0.008, r, 0], r + 0.0022, 24)),
    ),
    matte(
      strap,
      wire(
        fine,
        [
          [-0.12, r * 2, 0],
          [-0.08, r * 2 + 0.05, 0.01],
          [0.08, r * 2 + 0.05, 0.01],
          [0.12, r * 2, 0],
        ],
        0.0052,
        14,
      ),
    ),
  ];
};

const dumbbells: GoodsMaker = (fine, [tone = T.cobalt, metal = T.steel]) => {
  const one = (z: number, turn: number): Piece[] => {
    const place: Place = (shape) => set(shape, [0, 0.038, z], [0, turn, 0]);
    return [
      gloss(metal, place(bar(fine, [-0.05, 0, 0], [0.05, 0, 0], 0.0125, 12))),
      ...[-1, 1].flatMap((side) => [
        matte(
          tone,
          place(
            turned(
              fine,
              [
                [0, 0],
                [0.038, 0, 0.006],
                [0.042, 0.012, 0.004],
                [0.042, 0.036, 0.004],
                [0.038, 0.048, 0.006],
                [0, 0.048],
              ],
              { near: 6, far: 6 },
            )
              .rotateZ(-side * (Math.PI / 2))
              .translate(side * 0.046, 0, 0),
          ),
        ),
        gloss(metal, place(bar(fine, [side * 0.092, 0, 0], [side * 0.0955, 0, 0], 0.017, 14))),
      ]),
    ];
  };
  return [...one(-0.05, 0.05), ...one(0.052, -0.1)];
};

const skippingRope: GoodsMaker = (fine, [grip = T.tomato, rope = T.white]) => [
  matte(rope, coil(fine, 0.066, 3, 0.0062, [0, 0.007, 0], 0.8)),
  ...[-1, 1].flatMap((side): Piece[] => {
    const place: Place = (shape) => set(shape, [side * 0.028, 0.032, 0.02], [0, side * 0.24, 0]);
    return [
      gloss(
        grip,
        place(
          turned(
            fine,
            [
              [0, 0],
              [0.012, 0.002, 0.004],
              [0.0105, 0.05, 0.02],
              [0.0145, 0.11, 0.004],
              [0, 0.112],
            ],
            { near: 14, far: 6 },
          )
            .rotateX(-Math.PI / 2)
            .translate(0, 0, 0.056),
        ),
      ),
      gloss(T.mustard, place(bar(fine, [0, 0, 0.0], [0, 0, -0.008], 0.0128, 12))),
    ];
  }),
];

const bands: GoodsMaker = (fine, [first = T.teal, second = T.mustard, third = T.tomato]) => {
  const loop = (
    tone: string,
    r: number,
    h: number,
    squash: number,
    at: At,
    turn: number,
  ): Piece[] => [
    matte(
      tone,
      set(
        turned(
          fine,
          [
            [r, 0],
            [r + 0.0026, 0],
            [r + 0.0026, h],
            [r, h],
            [r, 0],
          ],
          { deep: squash, near: 32, far: 12, ease: 0 },
        ),
        at,
        [0, turn, 0],
      ),
    ),
  ];
  return [
    ...loop(first, 0.082, 0.04, 0.72, [0, 0, 0], 0),
    ...loop(second, 0.062, 0.05, 0.7, [0.004, 0, 0.002], 0.3),
    ...loop(third, 0.042, 0.06, 0.74, [0.002, 0, 0.002], -0.3),
    print('tomorrow', flat(0.054, 0.027, [0, 0.02, 0.0622]), T.paper),
  ];
};

/** A ball at rest in the ring a shop stands it in. */
function ball(fine: boolean, r: number, tone: string, stand: string): Piece[] {
  return [
    gloss(
      tone,
      spun(
        Array.from({ length: fine ? 15 : 6 }, (_, i): [number, number] => {
          const a = (i / (fine ? 14 : 5)) * Math.PI;
          return [Math.sin(a) * r, 0.018 + r - Math.cos(a) * r];
        }),
        fine ? 26 : 11,
      ),
    ),
    matte(
      stand,
      turned(
        fine,
        [
          [r * 0.56, 0],
          [r * 0.6, 0.0],
          [r * 0.6, 0.03],
          [r * 0.56, 0.03],
        ],
        { near: 24, ease: 0 },
      ),
    ),
  ];
}

const football: GoodsMaker = (fine, [skin = T.white, spot = T.black]) => {
  const r = 0.1;
  const g = (1 + Math.sqrt(5)) / 2;
  /* Twelve patches, at the twelve corners of an icosahedron. */
  const corners = [-1, 1].flatMap((a) =>
    [-g, g].flatMap((b): At[] => [
      [0, a, b],
      [a, b, 0],
      [b, 0, a],
    ]),
  );
  return [
    ...ball(fine, r, skin, T.tomato),
    ...corners
      .filter((c) => fine || c[2] > -0.5)
      .map(([x, y, z]) => {
        const n = Math.hypot(x, y, z);
        const patchShape = turned(
          false,
          [
            [0.036, -0.0052],
            [0.022, -0.0002],
            [0, 0.0016],
          ],
          { far: 5, ease: 0 },
        );
        const pitch = Math.acos(y / n);
        return gloss(
          spot,
          set(patchShape.translate(0, r, 0).rotateX(pitch).rotateY(Math.atan2(x, z)), [
            0,
            0.018 + r,
            0,
          ]),
        );
      }),
  ];
};

const basketball: GoodsMaker = (fine, [skin = T.copper, line = T.black]) => {
  const r = 0.106;
  const c = 0.018 + r;
  const ring = (turn: At): Piece =>
    matte(line, set(hoop(r + 0.0002, 0.0019, 0, fine ? 34 : 9, 3), [0, c, 0], turn));
  const side = (s: number): Piece => {
    const k = r * 0.82;
    const pts = Array.from({ length: fine ? 22 : 9 }, (_, i): At => {
      const a = (i / (fine ? 22 : 9)) * Math.PI * 2;
      const [y, z] = [Math.sin(a) * k, Math.cos(a) * k * 0.92];
      const x = Math.sqrt(Math.max(0, r * r - y * y - z * z));
      return [s * x, c + y, z];
    });
    return matte(line, wire(fine, pts, 0.0019, 30, true));
  };
  return [
    ...ball(fine, r, skin, T.ink),
    ring([0, 0, 0.3]),
    ring([Math.PI / 2, 0.2, 0]),
    side(1),
    side(-1),
  ];
};

const racket: GoodsMaker = (fine, [frame = T.teal, grip = T.white]) => {
  const lean = leaning(0.2);
  const [rx, ry] = [0.088, 0.112];
  const head = 0.36;
  const strings = fine ? 8 : 1;
  return [
    gloss(
      frame,
      lean(
        cut(oval(rx + 0.012, ry + 0.012, fine ? 34 : 11), 0.018, 0.005, fine, [
          oval(rx, ry, fine ? 34 : 11),
        ]).translate(0, head, 0),
      ),
    ),
    ...Array.from({ length: strings }, (_, i) => {
      const t = ((i + 1) / (strings + 1)) * 2 - 1;
      return [
        matte(
          T.white,
          lean(
            box(false, [0.0016, 2 * ry * Math.sqrt(1 - t * t), 0.0016], 0, [t * rx, head, 0.001]),
          ),
        ),
        matte(
          T.white,
          lean(
            box(false, [2 * rx * Math.sqrt(1 - t * t), 0.0016, 0.0016], 0, [
              0,
              head + t * ry,
              -0.001,
            ]),
          ),
        ),
      ];
    }).flat(),
    ...[-1, 1].map((side) =>
      gloss(
        frame,
        lean(bar(fine, [side * 0.05, head - ry * 0.92, 0], [side * 0.006, 0.17, 0], 0.0075, 7)),
      ),
    ),
    matte(grip, lean(board(fine, [0.03, 0.17, 0.026], 0.008, 0.006, [0, 0.09, 0]))),
    ...(fine
      ? [0.03, 0.055, 0.08, 0.105, 0.13].map((y) =>
          matte(T.stone, lean(box(false, [0.0305, 0.0018, 0.0265], 0, [0, y, 0]))),
        )
      : []),
    gloss(frame, lean(box(fine, [0.034, 0.012, 0.03], 0.004, [0, 0.006, 0]))),
    gloss(
      T.lemon,
      spun(
        [
          [0, 0],
          [0.018, 0.004],
          [0.03, 0.018],
          [0.032, 0.032],
          [0.026, 0.051],
          [0.013, 0.062],
          [0, 0.064],
        ],
        fine ? 18 : 8,
      ).translate(0.078, 0, 0.05),
    ),
    matte(T.white, hoop(0.0322, 0.0015, 0.032, fine ? 20 : 5, 3).translate(0.078, 0, 0.05)),
  ];
};

const goggles: GoodsMaker = (fine, [rubber = T.cobalt, lens = T.sky]) => {
  const eye = (side: number): Piece[] => {
    const shape: [number, number][] = [
      [-0.03, -0.004],
      [-0.022, 0.018],
      [0.006, 0.022],
      [0.032, 0.012],
      [0.034, -0.006],
      [0.018, -0.02],
      [-0.014, -0.02],
    ].map(([x = 0, y = 0]): [number, number] => [x * side, y]);
    const place: Place = (s) => set(s, [side * 0.042, 0.046, 0.03], [-0.1, side * 0.2, 0]);
    return [
      gloss(rubber, place(cut(shape, 0.03, 0.006, fine))),
      gloss(
        lens,
        place(
          cut(
            shape.map(([x, y]): [number, number] => [x * 0.8, y * 0.78]),
            0.004,
            0.0012,
            fine,
          ).translate(0, 0, 0.016),
        ),
      ),
    ];
  };
  return [
    ...eye(1),
    ...eye(-1),
    gloss(
      rubber,
      wire(
        fine,
        [
          [-0.014, 0.048, 0.038],
          [0, 0.053, 0.042],
          [0.014, 0.048, 0.038],
        ],
        0.0036,
        6,
      ),
    ),
    ...[0, 0.012].map((lift) =>
      matte(
        T.black,
        wire(
          fine,
          [
            [-0.074, 0.046 + lift, 0.022],
            [-0.09, 0.05 + lift, -0.02],
            [-0.05, 0.056 + lift * 1.4, -0.066],
            [0.05, 0.056 + lift * 1.4, -0.066],
            [0.09, 0.05 + lift, -0.02],
            [0.074, 0.046 + lift, 0.022],
          ],
          0.0036,
          20,
        ),
      ),
    ),
    gloss(T.white, box(fine, [0.12, 0.024, 0.09], 0.006, [0, 0.012, -0.004])),
    stuck('important', 0.05, 0.02, [0, 0.012, 0.041], T.paper),
  ];
};

const bicycle: GoodsMaker = (fine, [frame = T.tomato, tan = T.walnut]) => {
  const r = 0.17;
  const [bx, fx] = [-0.27, 0.27];
  const wheel = (x: number): Piece[] => [
    matte(
      T.black,
      set(hoop(r - 0.012, 0.0115, 0, fine ? 26 : 8, fine ? 4 : 3), [x, r, 0], [Math.PI / 2, 0, 0]),
    ),
    ...(fine
      ? [gloss(T.steel, set(hoop(r - 0.027, 0.0036, 0, 24, 3), [x, r, 0], [Math.PI / 2, 0, 0]))]
      : []),
    ...(fine ? [gloss(T.steel, bar(true, [x, r, -0.028], [x, r, 0.028], 0.0085, 8))] : []),
    ...(fine
      ? Array.from({ length: 6 }, (_, i) =>
          gloss(
            T.steel,
            set(
              box(false, [(r - 0.027) * 2, 0.0014, 0.0014], 0, [0, 0, 0]),
              [x, r, 0],
              [0, 0, (i / 6) * Math.PI],
            ),
          ),
        )
      : []),
  ];
  const tube = (a: At, b: At, k = 0.0098): Piece => gloss(frame, bar(fine, a, b, k, 6));
  const c: At = [-0.03, 0.15, 0];
  const s: At = [-0.1, 0.36, 0];
  const h: At = [0.19, 0.38, 0];
  return [
    ...wheel(bx),
    ...wheel(fx),
    tube(c, s),
    tube(c, h, 0.0112),
    tube([s[0] + 0.006, s[1] - 0.02, 0], [h[0], h[1] + 0.02, 0]),
    ...(fine ? [-0.02, 0.02] : [0]).flatMap((z) => [
      tube([bx, r, z], [c[0], c[1], z * 0.6], 0.0058),
      tube([bx, r, z], [s[0], s[1] - 0.024, z * 0.3], 0.0058),
      tube([fx, r, z], [h[0] + 0.006, h[1] - 0.02, z * 0.6], 0.0066),
    ]),
    gloss(T.steel, bar(fine, [s[0], s[1], 0], [s[0] - 0.018, s[1] + 0.06, 0], 0.0066, 7)),
    matte(
      tan,
      set(
        cut(
          [
            [-0.05, -0.036],
            [0.01, -0.02],
            [0.055, -0.008],
            [0.06, 0],
            [0.055, 0.008],
            [0.01, 0.02],
            [-0.05, 0.036],
            [-0.06, 0],
          ],
          0.02,
          0.008,
          fine,
        ),
        [s[0] - 0.014, s[1] + 0.07, 0],
        [-Math.PI / 2, 0, 0],
      ),
    ),
    gloss(T.steel, bar(fine, [h[0], h[1], 0], [h[0] - 0.014, h[1] + 0.07, 0], 0.0066, 7)),
    gloss(
      T.steel,
      wire(
        fine,
        [
          [h[0] - 0.05, h[1] + 0.075, -0.12],
          [h[0] - 0.01, h[1] + 0.08, -0.07],
          [h[0] - 0.008, h[1] + 0.07, 0],
          [h[0] - 0.01, h[1] + 0.08, 0.07],
          [h[0] - 0.05, h[1] + 0.075, 0.12],
        ],
        0.0062,
        12,
      ),
    ),
    ...(fine ? [-1, 1] : []).map((z) =>
      matte(
        tan,
        bar(
          fine,
          [h[0] - 0.034, h[1] + 0.0775, z * 0.105],
          [h[0] - 0.08, h[1] + 0.0735, z * 0.135],
          0.0095,
          8,
        ),
      ),
    ),
    ...(fine
      ? [
          gloss(
            T.steel,
            facing(
              turned(
                true,
                [
                  [0.024, 0],
                  [0.034, 0],
                  [0.034, 0.003],
                  [0.024, 0.003],
                ],
                { near: 20, ease: 0 },
              ),
              [c[0], c[1], 0.02],
            ),
          ),
        ]
      : []),
    ...(fine ? [-1, 1] : []).flatMap((z) => [
      gloss(
        T.steel,
        bar(
          true,
          [c[0], c[1], z * 0.03],
          [c[0] + z * 0.036, c[1] - z * 0.045, z * 0.034],
          0.0046,
          6,
        ),
      ),
      matte(
        T.black,
        box(false, [0.04, 0.01, 0.026], 0, [c[0] + z * 0.036, c[1] - z * 0.047, z * 0.05]),
      ),
    ]),
    /* A basket, because it is that sort of bicycle, and the shop's own stand. */
    matte(
      T.rattan,
      turned(
        fine,
        [
          [0, 0],
          [0.05, 0],
          [0.066, 0.08],
          [0.069, 0.083],
          [0.062, 0.08],
        ],
        { square: 3.4, near: 18, far: 4, ease: 0 },
      ).translate(h[0] + 0.07, h[1] - 0.01, 0),
    ),
    gloss(
      T.black,
      wire(
        fine,
        [
          [bx, 0.006, 0.09],
          [bx, r, 0.05],
          [bx, r, -0.05],
          [bx, 0.006, -0.09],
        ],
        0.0058,
        10,
      ),
    ),
    ...(fine
      ? [gloss(T.black, bar(true, [bx - 0.05, 0.006, 0], [bx + 0.05, 0.006, 0], 0.0058, 6))]
      : []),
  ];
};

const bikeLock: GoodsMaker = (fine, [body = T.black, accent = T.mustard]) => [
  gloss(
    T.steel,
    wire(
      fine,
      [
        [-0.05, 0.04, 0],
        [-0.052, 0.13, 0],
        [-0.036, 0.19, 0],
        [0, 0.208, 0],
        [0.036, 0.19, 0],
        [0.052, 0.13, 0],
        [0.05, 0.04, 0],
      ],
      0.0115,
      24,
    ),
  ),
  matte(accent, bar(fine, [-0.0515, 0.07, 0], [-0.0515, 0.13, 0], 0.013, 10)),
  matte(accent, bar(fine, [0.0515, 0.07, 0], [0.0515, 0.13, 0], 0.013, 10)),
  matte(body, bar(fine, [-0.078, 0.026, 0], [0.078, 0.026, 0], 0.026, 16)),
  ...[-0.074, 0.074].map((x) =>
    gloss(accent, bar(fine, [x - 0.006, 0.026, 0], [x + 0.006, 0.026, 0], 0.0275, 16)),
  ),
  gloss(T.steel, facing(drum(fine, 0.009, 0.003, 0.001, { near: 12, far: 6 }), [0, 0.026, 0.0255])),
  gloss(T.black, box(false, [0.002, 0.01, 0.001], 0, [0, 0.026, 0.0292])),
];

const bikeLights: GoodsMaker = (fine, [body = T.black, card = T.lemon]) => {
  const lean = leaning(0.14);
  const lamp = (y: number, tone: string): Piece[] => [
    gloss(
      body,
      lean(
        facing(
          turned(
            fine,
            [
              [0, 0],
              [0.026, 0, 0.004],
              [0.03, 0.03, 0.004],
              [0.026, 0.034],
              [0, 0.034],
            ],
            { near: 20, far: 8 },
          ),
          [0, y, 0.004],
        ),
      ),
    ),
    glow(
      tone,
      lean(
        facing(
          turned(
            fine,
            [
              [0.0235, 0],
              [0.018, 0.007, 0.006],
              [0, 0.009],
            ],
            { near: 18, far: 8 },
          ),
          [0, y, 0.0375],
        ),
      ),
    ),
    matte(body, lean(box(fine, [0.012, 0.072, 0.008], 0.003, [0, y, 0.008]))),
  ];
  return [
    matte(card, lean(board(fine, [0.11, 0.2, 0.005], 0.007, 0.001, [0, 0.1, 0]))),
    matte(card, box(fine, [0.11, 0.007, 0.05], 0.002, [0, 0.0035, 0])),
    ...lamp(0.142, T.bulb),
    ...lamp(0.058, '#ff4a36'),
  ];
};

const skateboard: GoodsMaker = (fine, [deck = T.mustard, wheels = T.tomato]) => {
  const outline = roundedRect(0.12, 0.44, 0.056, fine ? 6 : 3);
  const kick = (shape: BufferGeometry): BufferGeometry => {
    const spots = shape.getAttribute('position');
    for (let i = 0; i < spots.count; i += 1) {
      const over = Math.max(0, Math.abs(spots.getY(i)) - 0.165);
      spots.setZ(i, spots.getZ(i) + over * 0.52);
    }
    shape.computeVertexNormals();
    return shape;
  };
  /* Stood on its tail against the shelf, showing its underside. */
  const lean: Place = (shape) => set(shape.rotateY(Math.PI), [0, 0.236, 0], [-0.2, 0, 0]);
  const axle = (y: number): Piece[] => [
    gloss(T.steel, lean(box(fine, [0.034, 0.05, 0.014], 0.004, [0, y, -0.013]))),
    gloss(T.steel, lean(bar(fine, [-0.052, y, -0.028], [0.052, y, -0.028], 0.0062, 7))),
    ...[-1, 1].map((side) =>
      gloss(
        wheels,
        lean(bar(fine, [side * 0.034, y, -0.028], [side * 0.058, y, -0.028], 0.0195, 14)),
      ),
    ),
  ];
  return [
    matte(T.ink, lean(kick(cut(outline, 0.004, 0, false).translate(0, 0, 0.006)))),
    gloss(deck, lean(kick(cut(outline, 0.01, 0.003, fine)))),
    print('face', lean(flat(0.1, 0.1, [0, 0, 0]).rotateY(Math.PI).translate(0, 0, -0.0064)), deck),
    ...axle(0.128),
    ...axle(-0.128),
    matte(T.oak, box(fine, [0.13, 0.024, 0.13], 0.005, [0, 0.012, 0.02])),
  ];
};

const fishingRod: GoodsMaker = (fine, [grip = T.oak, reel = T.tomato]) => {
  const lean = leaning(0.14);
  return [
    gloss(T.ink, lean(bar(fine, [0, 0.2, 0], [0, 0.86, 0], 0.0062, 7, 0.0018))),
    matte(
      grip,
      lean(
        turned(
          fine,
          [
            [0, 0.02],
            [0.012, 0.02, 0.004],
            [0.01, 0.12, 0.02],
            [0.012, 0.21, 0.004],
            [0, 0.215],
          ],
          { near: 14, far: 6 },
        ),
      ),
    ),
    ...[0.36, 0.52, 0.68, 0.84].map((y, i) =>
      gloss(
        T.steel,
        lean(
          hoop(0.0085 - i * 0.0014, 0.0014, 0, fine ? 10 : 4, 3)
            .rotateX(0.2)
            .translate(0, y, 0.0125 - i * 0.002),
        ),
      ),
    ),
    gloss(reel, lean(bar(fine, [-0.016, 0.15, 0.044], [0.016, 0.15, 0.044], 0.024, 16))),
    ...[-0.018, 0.018].map((x) =>
      gloss(
        T.steel,
        lean(bar(fine, [x - 0.002, 0.15, 0.044], [x + 0.002, 0.15, 0.044], 0.029, 16)),
      ),
    ),
    gloss(T.steel, lean(bar(fine, [0, 0.15, 0.012], [0, 0.15, 0.03], 0.006, 7))),
    gloss(
      T.black,
      lean(
        wire(
          fine,
          [
            [0.02, 0.15, 0.044],
            [0.032, 0.15, 0.044],
            [0.032, 0.13, 0.05],
            [0.046, 0.128, 0.05],
          ],
          0.0036,
          8,
        ),
      ),
    ),
    matte(
      T.white,
      lean(
        wire(
          fine,
          [
            [0, 0.152, 0.066],
            [0.0, 0.5, 0.016],
            [0, 0.86, 0.006],
            [0.004, 0.6, 0.075],
            [0.006, 0.44, 0.1],
          ],
          0.0009,
          12,
        ),
      ),
    ),
    /* What it caught. */
    matte(
      T.walnut,
      set(
        cut(
          [
            [-0.026, 0],
            [-0.008, 0],
            [-0.006, 0.03],
            [0.03, 0.028],
            [0.034, 0.012],
            [0.05, 0.014],
            [0.046, -0.012],
            [-0.024, -0.012],
          ],
          0.024,
          0.007,
          fine,
        ),
        [0.016, 0.42, 0.036],
        [0, 0.2, -0.75],
      ),
    ),
    matte(T.oak, box(fine, [0.13, 0.03, 0.1], 0.006, [0, 0.015, 0])),
  ];
};

const binoculars: GoodsMaker = (fine, [body = T.forest, metal = T.black]) => {
  const barrel = (side: number): Piece[] => {
    const place: Place = (shape) => shape.translate(side * 0.038, 0, 0);
    return [
      matte(
        body,
        place(
          turned(
            fine,
            [
              [0, 0],
              [0.032, 0, 0.003],
              [0.032, 0.05, 0.006],
              [0.022, 0.07, 0.006],
              [0.021, 0.12, 0.004],
              [0, 0.12],
            ],
            { near: 18, far: 6 },
          ),
        ),
      ),
      gloss(
        metal,
        place(
          turned(
            fine,
            [
              [0.024, 0.116],
              [0.024, 0.14, 0.003],
              [0.017, 0.142],
            ],
            { near: 16, far: 6 },
          ),
        ),
      ),
      gloss(
        T.sky,
        place(
          turned(
            fine,
            [
              [0.017, 0.14],
              [0, 0.144],
            ],
            { near: 14, far: 6, ease: 0 },
          ),
        ),
      ),
      ...(fine ? [gloss(metal, place(hoop(0.0325, 0.0028, 0.012, 18, 4)))] : []),
    ];
  };
  return [
    ...barrel(-1),
    ...barrel(1),
    gloss(metal, box(fine, [0.034, 0.04, 0.02], 0.005, [0, 0.07, 0])),
    gloss(T.brass, drum(fine, 0.012, 0.022, 0.003, { near: 14, far: 6 }).translate(0, 0.1, 0)),
    matte(
      T.walnut,
      wire(
        fine,
        [
          [-0.062, 0.1, 0],
          [-0.11, 0.06, 0.02],
          [-0.09, 0.008, 0.06],
          [0, 0.007, 0.08],
          [0.1, 0.008, 0.05],
          [0.105, 0.06, 0.014],
          [0.062, 0.1, 0],
        ],
        0.0045,
        24,
      ),
    ),
  ];
};

const telescope: GoodsMaker = (fine, [tube = T.cobalt, metal = T.brass]) => {
  const aim: Place = (shape) => set(shape, [0, 0.42, 0], [0.98, 0.5, 0]);
  return [
    ...[0, 1, 2].flatMap((i) => {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      return [
        gloss(
          T.oak,
          bar(
            fine,
            [Math.sin(a) * 0.17, 0.008, Math.cos(a) * 0.17],
            [Math.sin(a) * 0.012, 0.37, Math.cos(a) * 0.012],
            0.0105,
            7,
          ),
        ),
        gloss(
          T.black,
          bar(
            fine,
            [Math.sin(a) * 0.172, 0, Math.cos(a) * 0.172],
            [Math.sin(a) * 0.162, 0.024, Math.cos(a) * 0.162],
            0.0125,
            7,
          ),
        ),
      ];
    }),
    gloss(
      metal,
      turned(
        fine,
        [
          [0, 0.35],
          [0.024, 0.352, 0.004],
          [0.024, 0.38, 0.004],
          [0.01, 0.395],
          [0, 0.4],
        ],
        { near: 18, far: 7 },
      ),
    ),
    gloss(
      tube,
      aim(
        turned(
          fine,
          [
            [0, -0.16],
            [0.034, -0.16, 0.003],
            [0.034, 0.2, 0.003],
            [0, 0.2],
          ],
          { near: 22, far: 7 },
        ),
      ),
    ),
    gloss(
      metal,
      aim(
        turned(
          fine,
          [
            [0.036, 0.17],
            [0.041, 0.176],
            [0.041, 0.23, 0.002],
            [0.036, 0.23],
            [0.034, 0.21],
            [0, 0.21],
          ],
          { near: 22, far: 6 },
        ),
      ),
    ),
    gloss(
      metal,
      aim(
        turned(
          fine,
          [
            [0.016, -0.16],
            [0.016, -0.2, 0.002],
            [0.022, -0.206],
            [0.02, -0.226, 0.002],
            [0, -0.226],
          ],
          { near: 16, far: 5 },
        ),
      ),
    ),
    ...(fine ? [gloss(metal, aim(hoop(0.0355, 0.0032, 0, 22, 4)))] : []),
    gloss(T.black, aim(bar(fine, [0, -0.09, -0.048], [0, 0.02, -0.048], 0.0085, 8))),
  ];
};

const tent: GoodsMaker = (fine, [cloth = T.mustard, door = T.brick]) => {
  const [w, h, d] = [0.24, 0.27, 0.28];
  const side = (s: number): Piece[] => {
    const wall = (flip: boolean): BufferGeometry =>
      sheet(fine ? 8 : 3, fine ? 6 : 2, (u, v) => {
        const k = flip ? 1 - u : u;
        const sag = Math.sin(v * Math.PI) * 0.016 * (0.5 + Math.sin(k * Math.PI) * 0.5);
        return [s * (w * (1 - v) - sag), 0.004 + v * h, (k - 0.5) * 2 * d * (1 - 0.06 * v)];
      });
    return [matte(cloth, wall(s > 0)), matte(cloth, wall(s < 0))];
  };
  const gable = (z: number): Piece[] =>
    [1, -1].map((face) =>
      matte(
        z > 0 ? cloth : door,
        cut(
          [
            [-w, 0.004],
            [w, 0.004],
            [0, h],
          ],
          0.003,
          0,
          false,
          z > 0
            ? [
                [
                  [-0.1, 0.006],
                  [0, 0.19],
                  [0.1, 0.006],
                ],
              ]
            : [],
        )
          .rotateY(face > 0 ? 0 : Math.PI)
          .translate(0, 0, z * d * 0.98),
      ),
    );
  const flap = (s: number): Piece =>
    matte(
      door,
      cut(
        [
          [0, 0.006],
          [s * 0.1, 0.006],
          [s * 0.06, 0.09],
          [0, 0.19],
        ],
        0.004,
        0,
        false,
      )
        .translate(-s * 0.1, 0, 0)
        .rotateY(s * 1.9)
        .translate(s * 0.1, 0, d * 0.985),
    );
  return [
    ...side(1),
    ...side(-1),
    ...gable(1).slice(0, 1),
    ...gable(-1).slice(0, 1),
    flap(1),
    flap(-1),
    matte(T.ink, box(false, [w * 1.9, 0.004, d * 1.94], 0, [0, 0.003, 0])),
    gloss(T.steel, bar(fine, [0, h, d * 1.06], [0, h, -d * 1.06], 0.005, 6)),
    /* An A of poles at the front, so the way in is clear, and one upright at the back. */
    ...[-1, 1].map((x) =>
      gloss(T.steel, bar(fine, [x * w, 0, d * 1.01], [-x * 0.022, h + 0.026, d * 1.01], 0.0055, 6)),
    ),
    ...(fine
      ? [gloss(T.steel, bar(true, [0, 0, -d * 1.0], [0, h + 0.026, -d * 1.0], 0.005, 6))]
      : []),
    ...[1, -1].flatMap((s) =>
      [1, -1].flatMap((z) => [
        matte(
          T.white,
          bar(
            false,
            [s * w * 0.5, h * 0.5, z * d * 0.96],
            [s * (w + 0.09), 0.012, z * d * 1.04],
            0.0018,
            3,
          ),
        ),
        gloss(
          T.tomato,
          bar(
            false,
            [s * (w + 0.086), 0.034, z * d * 1.04],
            [s * (w + 0.1), 0, z * d * 1.04],
            0.0045,
            5,
          ),
        ),
      ]),
    ),
    ...sleeper(fine),
  ];
};

/** A corner of a sleeping bag and a lantern, seen through the door. */
const sleeper = (fine: boolean): Piece[] => [
  matte(T.cobalt, box(fine, [0.13, 0.04, 0.34], 0.018, [-0.03, 0.024, 0.02])),
  glow(T.bulb, drum(fine, 0.016, 0.04, 0.004, { near: 12, far: 4 }).translate(0.07, 0.01, 0.15)),
  gloss(T.black, drum(fine, 0.018, 0.01, 0.002, { near: 12, far: 4 }).translate(0.07, 0.048, 0.15)),
];

const sleepingBag: GoodsMaker = (fine, [cloth = T.tomato, inside = T.mustard]) => {
  const long = 0.26;
  const r = 0.09;
  const puffs = fine ? 5 : 3;
  return [
    ...Array.from({ length: puffs }, (_, i) => {
      const w = long / puffs;
      return matte(
        cloth,
        turned(
          fine,
          [
            [0, 0],
            [r * 0.95, 0, 0.014],
            [r, w * 0.5, 0.012],
            [r * 0.95, w, 0.014],
            [0, w],
          ],
          { near: 16, far: 8, ease: 1 },
        )
          .rotateZ(-Math.PI / 2)
          .translate(-long / 2 + w * i, r, 0),
      );
    }),
    ...[-1, 1].flatMap((side) =>
      (fine ? [0.07, 0.05, 0.03, 0.012] : [0.07]).map((k, i) =>
        matte(
          i % 2 === 0 ? inside : cloth,
          bar(
            fine,
            [side * (long / 2 - 0.002), r, 0],
            [side * (long / 2 + 0.001 + i * 0.0009), r, 0],
            k,
            18,
          ),
        ),
      ),
    ),
    ...[-0.07, 0.07].map((x) =>
      matte(T.black, bar(fine, [x - 0.008, r, 0], [x + 0.008, r, 0], r + 0.001, 22)),
    ),
    ...[-0.07, 0.07].map((x) =>
      gloss(T.black, box(fine, [0.026, 0.03, 0.01], 0.003, [x, r, r + 0.002])),
    ),
    stuck('notIt', 0.07, 0.034, [0, r, r + 0.001], T.paper),
  ];
};

const picnicBlanket: GoodsMaker = (fine, [cloth = T.tomato, strap = T.walnut]) => [
  ...[0, 0.036, 0.072].flatMap((lift, i) =>
    folded(fine, [0.28, 0.038, 0.2], [0, lift, 0], (i - 1) * 0.015).map((shape) =>
      matte(i === 1 ? T.white : cloth, shape),
    ),
  ),
  patch('gingham', 0.26, 0.185, [0, 0.1115, -0.004], cloth, 0.015),
  ...[-0.07, 0.07].flatMap((x) => [
    matte(strap, box(fine, [0.018, 0.114, 0.208], 0.006, [x, 0.056, 0])),
    gloss(T.brass, box(fine, [0.026, 0.02, 0.006], 0.002, [x, 0.06, 0.105])),
  ]),
  matte(
    strap,
    wire(
      fine,
      [
        [-0.07, 0.113, 0],
        [-0.055, 0.155, 0],
        [0.055, 0.155, 0],
        [0.07, 0.113, 0],
      ],
      0.0075,
      14,
    ),
  ),
];

export const PASTIMES = {
  'acoustic-guitar': guitar,
  'keyboard-music': synth,
  'hand-drum': handDrum,
  'paint-set': paintSet,
  'sketch-pad': sketchPad,
  'pencil-set': pencils,
  'chess-set': chess,
  'playing-cards': cards,
  'board-game': boardGame,
  'jigsaw-puzzle': jigsaw,
  'paperback-novel': novel,
  'cookery-book': cookbook,
  'notebook-good': goodNotebook,
  'yoga-mat': yogaMat,
  'dumbbell-pair': dumbbells,
  'skipping-rope': skippingRope,
  'resistance-bands': bands,
  'football-ball': football,
  basketball,
  'tennis-racket': racket,
  'swim-goggles': goggles,
  'bicycle-basic': bicycle,
  'bike-lock': bikeLock,
  'bike-lights': bikeLights,
  skateboard,
  'fishing-rod': fishingRod,
  binoculars,
  'telescope-small': telescope,
  'camping-tent': tent,
  'sleeping-bag': sleepingBag,
  'picnic-blanket': picnicBlanket,
} as const;
