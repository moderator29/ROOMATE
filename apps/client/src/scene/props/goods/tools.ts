/**
 * The tool aisle: heads and handles, tins, tapes and the safety shelf.
 * Hand tools lean on a card or stand where a shop would stand them. Metres,
 * standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, cut, dice, flat, hoop, rod, roundel, seated, set, sheet } from './form.ts';
import {
  around,
  bar,
  board,
  box,
  drum,
  facing,
  folded,
  laid,
  stuck,
  token,
  turned,
  wire,
} from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { glass, glow, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** Pieces drawn upright, tipped back against a card that stands by itself. */
function onCard(
  fine: boolean,
  card: string,
  w: number,
  h: number,
  thing: readonly Piece[],
  label?: readonly [LabelId, number, number],
): Piece[] {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.13, 0, 0]);
  return [
    matte(card, lean(board(fine, [w, h, 0.005], 0.008, 0.001, [0, h / 2, 0]))),
    matte(card, box(fine, [w, 0.007, 0.05], 0.002, [0, 0.0035, -0.004])),
    ...thing.map((piece) => ({ ...piece, shape: lean(piece.shape.translate(0, 0, 0.014)) })),
    ...(label === undefined
      ? []
      : [
          print(
            label[0],
            lean(flat(label[1], label[2], [0, h - label[2] / 2 - 0.008, 0.0036])),
            T.paper,
          ),
        ]),
  ];
}

const toolBox: GoodsMaker = (fine, [body = T.tomato, trim = T.black]) => [
  gloss(body, seated(block([0.32, 0.11, 0.17], 0.01, [0, 0.055, 0], fine), 0.11, 0.12)),
  gloss(
    body,
    cut(
      [
        [-0.085, 0],
        [0.085, 0],
        [0.085, 0.018],
        [0.05, 0.046],
        [-0.05, 0.046],
        [-0.085, 0.018],
      ],
      0.32,
      0.007,
      fine,
    )
      .rotateY(Math.PI / 2)
      .translate(0, 0.114, 0),
  ),
  gloss(
    trim,
    wire(
      fine,
      [
        [-0.09, 0.158, 0],
        [-0.084, 0.196, 0],
        [0.084, 0.196, 0],
        [0.09, 0.158, 0],
      ],
      0.0105,
      12,
    ),
  ),
  ...[-0.1, 0.1].flatMap((x) => [
    gloss(T.steel, box(fine, [0.028, 0.044, 0.008], 0.002, [x, 0.112, 0.087])),
    gloss(trim, box(fine, [0.02, 0.014, 0.012], 0.003, [x, 0.098, 0.09])),
  ]),
  ...[-0.155, 0.155].map((x) =>
    matte(trim, box(fine, [0.018, 0.112, 0.176], 0.005, [x, 0.056, 0])),
  ),
  stuck('important', 0.09, 0.045, [0, 0.055, 0.085], T.paper),
];

/** A screwdriver pointing down from its handle's top at `at`. */
function driver(fine: boolean, tone: string, at: At, long: number, r: number): Piece[] {
  return [
    gloss(
      tone,
      turned(
        fine,
        [
          [0, -long * 0.42],
          [r * 0.7, -long * 0.42, 0.003],
          [r * 0.8, -long * 0.34],
          [r, -long * 0.2, 0.012],
          [r * 0.9, 0, 0.006],
          [0, 0.001],
        ],
        { near: 12, far: 5 },
      ).translate(...at),
    ),
    ...(fine
      ? [
          gloss(
            T.black,
            drum(true, r * 0.92, 0.008, 0.001, { near: 12 }).translate(
              at[0],
              at[1] - long * 0.1,
              at[2],
            ),
          ),
        ]
      : []),
    gloss(
      T.steel,
      bar(fine, [at[0], at[1] - long, at[2]], [at[0], at[1] - long * 0.4, at[2]], r * 0.28, 7),
    ),
  ];
}

const screwdrivers: GoodsMaker = (fine, [tone = T.mustard, card = T.ink]) =>
  onCard(fine, card, 0.22, 0.24, [
    ...[-0.078, -0.028, 0.026, 0.078].flatMap((x, i) =>
      driver(
        fine,
        i % 2 === 0 ? tone : T.tomato,
        [x, 0.196 - i * 0.006, 0.004],
        0.17 - i * 0.03,
        0.0165 - i * 0.0018,
      ),
    ),
    matte(T.black, box(fine, [0.2, 0.016, 0.03], 0.004, [0, 0.114, 0.0])),
  ]);

const hammer: GoodsMaker = (fine, [grip = T.tomato, metal = T.graphite]) =>
  onCard(fine, T.oak, 0.15, 0.3, [
    gloss(
      T.oak,
      turned(
        fine,
        [
          [0, 0.02],
          [0.013, 0.02, 0.005],
          [0.015, 0.1, 0.03],
          [0.0095, 0.17],
          [0.0115, 0.25],
          [0, 0.25],
        ],
        { deep: 0.7, near: 14, far: 6 },
      ),
    ),
    matte(
      grip,
      turned(
        fine,
        [
          [0, 0.018],
          [0.0145, 0.018, 0.005],
          [0.0165, 0.09, 0.03],
          [0.014, 0.13],
          [0, 0.13],
        ],
        { deep: 0.74, near: 14, far: 6 },
      ),
    ),
    gloss(
      metal,
      cut(
        [
          [-0.026, 0.238],
          [0.012, 0.238],
          [0.018, 0.232],
          [0.034, 0.232],
          [0.034, 0.276],
          [0.018, 0.276],
          [0.012, 0.268],
          [-0.02, 0.27],
          [-0.046, 0.258],
          [-0.066, 0.226],
          [-0.044, 0.24],
        ],
        0.026,
        0.006,
        fine,
      ),
    ),
    gloss(T.steel, bar(fine, [0.03, 0.254, 0], [0.05, 0.254, 0], 0.0215, 14)),
  ]);

const spanner: GoodsMaker = (fine, [metal = T.steel, card = T.cobalt]) =>
  onCard(fine, card, 0.13, 0.27, [
    gloss(
      metal,
      cut(
        [
          [-0.011, 0.03],
          [0.011, 0.03],
          [0.014, 0.17],
          [0.034, 0.2],
          [0.032, 0.236],
          [0.014, 0.246],
          [0.012, 0.214],
          [-0.006, 0.206],
          [-0.012, 0.218],
          [-0.012, 0.25],
          [-0.036, 0.238],
          [-0.034, 0.2],
          [-0.013, 0.17],
        ],
        0.014,
        0.0035,
        fine,
      ),
    ),
    gloss(
      metal,
      cut(
        [
          [-0.002, 0.212],
          [0.014, 0.216],
          [0.014, 0.246],
          [0.002, 0.244],
        ],
        0.017,
        0.003,
        fine,
      ),
    ),
    gloss(T.brass, bar(fine, [0.006, 0.194, 0.0], [0.03, 0.197, 0.0], 0.0092, 10)),
    matte(T.tomato, board(fine, [0.028, 0.1, 0.018], 0.011, 0.005, [0, 0.082, 0])),
  ]);

const pliers: GoodsMaker = (fine, [grip = T.tomato, card = T.mustard]) =>
  onCard(fine, card, 0.13, 0.25, [
    ...[-1, 1].flatMap((side): Piece[] => [
      gloss(
        T.graphite,
        cut(
          (
            [
              [0.001, 0.13],
              [0.016, 0.138],
              [0.017, 0.168],
              [0.006, 0.21],
              [0.001, 0.21],
            ] as const
          ).map(([x, y]): [number, number] => [x * side, y]),
          0.015,
          0.003,
          fine,
        ),
      ),
      gloss(
        grip,
        wire(
          fine,
          [
            [side * -0.004, 0.148, 0],
            [side * 0.012, 0.12, 0],
            [side * 0.031, 0.08, 0],
            [side * 0.026, 0.028, 0],
          ],
          0.009,
          12,
        ),
      ),
    ]),
    gloss(T.steel, facing(drum(fine, 0.0105, 0.012, 0.002, { near: 14, far: 6 }), [0, 0.146, 0])),
  ]);

const tapeMeasure: GoodsMaker = (fine, [body = T.mustard, trim = T.black]) => [
  gloss(
    body,
    cut(
      [
        [-0.05, 0],
        [0.05, 0],
        [0.05, 0.05],
        [0.034, 0.088],
        [0, 0.1],
        [-0.034, 0.092],
        [-0.05, 0.06],
      ],
      0.046,
      0.009,
      fine,
    ),
  ),
  gloss(
    trim,
    facing(drum(fine, 0.031, 0.004, 0.0015, { near: 22, far: 9 }), [-0.002, 0.05, 0.022]),
  ),
  gloss(body, facing(drum(fine, 0.014, 0.003, 0.001, { near: 14, far: 6 }), [-0.002, 0.05, 0.026])),
  matte(trim, box(fine, [0.024, 0.014, 0.02], 0.004, [0.03, 0.094, 0]).rotateZ(-0.0)),
  print(
    'gauge',
    sheet(fine ? 8 : 2, 1, (u, v) => [
      0.05 + u * 0.13,
      0.012 - Math.sin(u * Math.PI) * -0.012,
      (0.5 - v) * 0.026,
    ]),
    T.white,
  ),
  print(
    'gauge',
    sheet(fine ? 8 : 2, 1, (u, v) => [
      0.05 + (1 - u) * 0.13,
      0.0115 + Math.sin((1 - u) * Math.PI) * 0.012,
      (0.5 - v) * 0.026,
    ]),
    T.white,
  ),
  gloss(T.steel, box(false, [0.003, 0.02, 0.026], 0, [0.181, 0.008, 0])),
];

const spiritLevel: GoodsMaker = (fine, [body = T.tomato, trim = T.black]) => {
  const tilt = (shape: BufferGeometry): BufferGeometry =>
    shape.rotateZ(0.035).translate(0, 0.006, 0);
  return [
    gloss(body, tilt(block([0.38, 0.056, 0.026], 0.004, [0, 0.03, 0], fine))),
    ...[-0.186, 0.186].map((x) =>
      matte(trim, tilt(box(fine, [0.016, 0.06, 0.03], 0.004, [x, 0.03, 0]))),
    ),
    matte(trim, tilt(board(fine, [0.066, 0.032, 0.03], 0.008, 0.002, [0, 0.037, 0]))),
    glow('#c9e04a', tilt(bar(fine, [-0.024, 0.038, 0.01], [0.024, 0.038, 0.01], 0.0088, 12))),
    /* The bubble, not in the middle. */
    gloss(T.white, tilt(bar(fine, [0.006, 0.0405, 0.015], [0.018, 0.0405, 0.015], 0.0055, 8))),
    ...[-0.012, 0.012].map((x) =>
      matte(
        T.black,
        tilt(bar(fine, [x - 0.0007, 0.038, 0.01], [x + 0.0007, 0.038, 0.01], 0.0092, 12)),
      ),
    ),
    ...[-0.13, 0.13].flatMap((x) => [
      gloss(
        trim,
        tilt(facing(drum(fine, 0.017, 0.003, 0.001, { near: 18, far: 8 }), [x, 0.03, 0.012])),
      ),
      glow('#c9e04a', tilt(bar(fine, [x, 0.019, 0.0155], [x, 0.041, 0.0155], 0.0052, 8))),
    ]),
    matte(T.card, box(false, [0.03, 0.01, 0.05], 0, [0.16, 0.005, 0])),
  ];
};

const utilityKnife: GoodsMaker = (fine, [body = T.mustard, trim = T.black]) =>
  onCard(fine, trim, 0.1, 0.24, [
    gloss(body, board(fine, [0.034, 0.15, 0.018], 0.009, 0.004, [0, 0.092, 0])),
    matte(trim, box(fine, [0.012, 0.09, 0.02], 0.003, [0, 0.1, 0])),
    gloss(body, box(fine, [0.018, 0.02, 0.026], 0.005, [0, 0.118, 0])),
    gloss(
      T.chrome,
      cut(
        [
          [-0.0105, 0.16],
          [0.0105, 0.16],
          [0.0105, 0.19],
          [-0.0105, 0.214],
        ],
        0.003,
        0.0006,
        fine,
      ),
    ),
    ...(fine
      ? [0.176, 0.19].map((y) =>
          matte(T.graphite, box(false, [0.021, 0.0012, 0.0036], 0, [0, y, 0])),
        )
      : []),
  ]);

const saw: GoodsMaker = (fine, [grip = T.tomato]) => {
  const n = fine ? 22 : 8;
  const teeth = Array.from({ length: n }, (_, i): [number, number][] => {
    const x = 0.17 - (i * 0.31) / n;
    return [
      [x, 0],
      [x - 0.31 / n / 2, 0.0075],
    ];
  }).flat();
  const stand = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0.03, 0], [-0.1, 0, 0]);
  return [
    gloss(
      T.chrome,
      stand(cut([[-0.14, 0], [-0.14, 0.11], [0.17, 0.048], ...teeth], 0.003, 0, false)),
    ),
    matte(
      grip,
      stand(
        cut(
          [
            [-0.11, 0.006],
            [-0.11, 0.108],
            [-0.14, 0.128],
            [-0.2, 0.124],
            [-0.224, 0.1],
            [-0.206, 0.054],
            [-0.222, 0.012],
            [-0.2, -0.008],
            [-0.15, -0.006],
          ],
          0.024,
          0.006,
          fine,
          [
            [
              [-0.142, 0.03],
              [-0.142, 0.092],
              [-0.176, 0.098],
              [-0.184, 0.086],
              [-0.174, 0.052],
              [-0.184, 0.024],
              [-0.168, 0.018],
            ],
          ],
        ),
      ),
    ),
    ...[0.03, 0.09].map((y) =>
      gloss(
        T.brass,
        stand(facing(drum(fine, 0.006, 0.003, 0.001, { near: 10, far: 5 }), [-0.123, y, 0.0115])),
      ),
    ),
    matte(T.oak, box(fine, [0.34, 0.034, 0.05], 0.005, [-0.02, 0.017, 0])),
  ];
};

const powerDrill: GoodsMaker = (fine, [body = T.teal, trim = T.black]) => [
  gloss(trim, block([0.105, 0.05, 0.07], 0.01, [-0.02, 0.025, 0], fine)),
  gloss(body, box(fine, [0.085, 0.012, 0.062], 0.004, [-0.02, 0.054, 0])),
  matte(
    trim,
    cut(
      [
        [-0.045, 0.05],
        [0.006, 0.05],
        [0.016, 0.14],
        [-0.034, 0.15],
      ],
      0.036,
      0.011,
      fine,
    ),
  ),
  gloss(body, bar(fine, [-0.085, 0.176, 0], [0.05, 0.176, 0], 0.037, 18)),
  gloss(trim, bar(fine, [-0.096, 0.176, 0], [-0.084, 0.176, 0], 0.03, 16)),
  gloss(T.mustard, bar(fine, [0.05, 0.176, 0], [0.066, 0.176, 0], 0.032, 18)),
  gloss(trim, bar(fine, [0.066, 0.176, 0], [0.108, 0.176, 0], 0.024, 14, 0.013)),
  gloss(T.steel, bar(fine, [0.108, 0.176, 0], [0.172, 0.176, 0], 0.0042, 6)),
  gloss(T.tomato, box(fine, [0.016, 0.032, 0.018], 0.005, [0.018, 0.12, 0])),
  stuck('helpful', 0.034, 0.034, [-0.03, 0.176, 0.037], T.lemon),
];

const drillBits: GoodsMaker = (fine, [shell = T.black, inside = T.tomato]) => {
  const lid = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.018, -0.044], [-0.36, 0, 0]);
  return [
    gloss(shell, box(fine, [0.17, 0.024, 0.09], 0.006, [0, 0.012, 0])),
    matte(inside, box(false, [0.156, 0.004, 0.076], 0, [0, 0.024, 0])),
    gloss(shell, lid(board(fine, [0.17, 0.12, 0.012], 0.008, 0.003, [0, 0.06, 0]))),
    matte(inside, lid(flat(0.154, 0.104, [0, 0.06, 0.0066]))),
    ...Array.from({ length: fine ? 8 : 5 }, (_, i) => {
      const x = -0.064 + (i * 0.128) / (fine ? 7 : 4);
      const long = 0.056 + i * 0.006;
      return gloss(
        i % 3 === 0 ? T.brass : T.steel,
        bar(fine, [x, 0.022, 0.006], [x, 0.022 + long, -0.002], 0.0026 + i * 0.0006, 6),
      );
    }),
    ...[-0.02, 0.0].map((z) =>
      matte(shell, box(false, [0.15, 0.01, 0.012], 0, [0, 0.03, z + 0.014])),
    ),
  ];
};

/** A lidded tub of small parts, some of them out. */
const plugs: GoodsMaker = (fine, [tone = T.tomato, second = T.stone]) => {
  const roll = dice(61);
  const plug = (at: At, turn: At): Piece =>
    gloss(
      roll() > 0.4 ? tone : second,
      set(
        turned(
          fine,
          [
            [0, 0],
            [0.005, 0],
            [0.0062, 0.026],
            [0.009, 0.028],
            [0.009, 0.032],
            [0, 0.032],
          ],
          { near: 7, far: 4, ease: 0 },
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
          [0.056, 0, 0.005],
          [0.056, 0.1],
          [0, 0.1],
        ],
        { near: 24 },
      ),
    ),
    matte(
      tone,
      turned(
        fine,
        [
          [0, 0.004],
          [0.052, 0.004],
          [0.052, 0.076],
          [0.02, 0.084],
          [0, 0.082],
        ],
        { near: 20, ease: 0 },
      ),
    ),
    ...Array.from({ length: fine ? 14 : 3 }, () =>
      plug(
        [(roll() - 0.5) * 0.07, 0.07 + roll() * 0.01, (roll() - 0.5) * 0.07],
        [roll() * 2, roll() * 3, 0.6 + roll() * 1.6],
      ),
    ),
    gloss(T.white, drum(fine, 0.059, 0.016, 0.004, { near: 26 }).translate(0, 0.098, 0)),
    around(fine, 'plugs', 0.0562, 0.012, 0.09, 1.35, T.paper),
    plug([0.074, 0.007, 0.03], [0, 0.6, Math.PI / 2]),
    plug([0.07, 0.007, 0.056], [0, -0.4, Math.PI / 2]),
  ];
};

/** An open carton of fixings. */
const fixings =
  (label: LabelId, nail: boolean): GoodsMaker =>
  (fine, [card = T.cobalt, metal = T.steel]) => {
    const roll = dice(nail ? 71 : 67);
    const [w, h, d] = [0.12, 0.066, 0.1];
    const one = (at: At, turn: At): Piece[] => {
      const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, turn);
      return [
        gloss(metal, place(bar(false, [0, -0.02, 0], [0, 0.018, 0], nail ? 0.0018 : 0.0028, 4))),
        gloss(
          metal,
          place(
            turned(
              fine,
              nail
                ? [
                    [0, 0.018],
                    [0.0052, 0.018],
                    [0.0052, 0.0205],
                    [0, 0.0205],
                  ]
                : [
                    [0.002, 0.014],
                    [0.0064, 0.02],
                    [0, 0.0215],
                  ],
              { near: 7, far: 4, ease: 0 },
            ),
          ),
        ),
      ];
    };
    return [
      matte(card, box(fine, [w, h, 0.004], 0.001, [0, h / 2, d / 2 - 0.002])),
      matte(card, box(fine, [w, h, 0.004], 0.001, [0, h / 2, -d / 2 + 0.002])),
      ...[-1, 1].map((side) =>
        matte(card, box(fine, [0.004, h, d], 0.001, [side * (w / 2 - 0.002), h / 2, 0])),
      ),
      matte(
        card,
        set(
          box(fine, [w, 0.07, 0.003], 0.001, [0, 0.035, 0]),
          [0, h - 0.002, -d / 2 + 0.002],
          [-0.5, 0, 0],
        ),
      ),
      gloss(metal, box(false, [w - 0.01, h - 0.014, d - 0.01], 0, [0, h / 2 - 0.006, 0])),
      ...Array.from({ length: fine ? 20 : 5 }, () =>
        one(
          [(roll() - 0.5) * 0.09, h - 0.006 + roll() * 0.008, (roll() - 0.5) * 0.07],
          [1.2 + roll() * 0.7, roll() * 6, roll()],
        ),
      ).flat(),
      stuck(label, 0.108, 0.052, [0, h / 2, d / 2], card),
    ];
  };

const ductTape: GoodsMaker = (fine, [tape = T.steel, core = T.card]) => {
  const roll = (y: number, tone: string): Piece[] => [
    gloss(
      tone,
      turned(
        fine,
        [
          [0.04, y],
          [0.068, y, 0.002],
          [0.068, y + 0.048, 0.002],
          [0.04, y + 0.048],
        ],
        { near: 30, far: 11, ease: 1 },
      ),
    ),
    matte(
      core,
      turned(
        fine,
        [
          [0.04, y + 0.048],
          [0.037, y + 0.048],
          [0.037, y],
          [0.04, y],
        ],
        { near: 26, far: 8, ease: 0 },
      ),
    ),
  ];
  return [
    ...roll(0, tape),
    ...roll(0.05, T.black),
    gloss(
      T.black,
      set(
        box(false, [0.034, 0.047, 0.0016], 0, [0, 0, 0]),
        [0.0575, 0.074, 0.041],
        [0, Math.atan2(-0.932, -0.362), 0],
      ),
    ),
    print('glue', set(flat(0.06, 0.03, [0, 0, 0]), [0, 0.024, 0.0686], [0, 0, 0]), T.mustard),
  ];
};

const glue: GoodsMaker = (fine, [body = T.mustard, cap = T.tomato]) => [
  matte(cap, board(fine, [0.1, 0.16, 0.005], 0.007, 0.001, [0, 0.08, -0.018])),
  matte(cap, box(fine, [0.1, 0.01, 0.05], 0.003, [0, 0.005, 0])),
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0.01],
        [0.022, 0.01, 0.005],
        [0.022, 0.066, 0.01],
        [0.009, 0.082],
        [0, 0.082],
      ],
      { near: 18, far: 8 },
    ),
  ),
  gloss(
    T.black,
    turned(
      fine,
      [
        [0.011, 0.08],
        [0.01, 0.094],
        [0.0035, 0.122],
        [0, 0.123],
      ],
      { near: 12, far: 5 },
    ),
  ),
  around(fine, 'glue', 0.022, 0.02, 0.05, 1.9, T.paper),
  stuck('glue', 0.08, 0.034, [0, 0.138, -0.0155], body),
];

const sandpaper: GoodsMaker = (fine, [grit = T.copper, second = T.walnut, third = T.graphite]) => {
  const lean = (shape: BufferGeometry, k: number): BufferGeometry =>
    set(shape, [k * 0.012, 0, -k * 0.012], [-0.16 - k * 0.02, 0, 0]);
  return [
    ...[third, second, grit].flatMap((tone, i) => {
      const k = 2 - i;
      return [
        matte(tone, lean(board(false, [0.15, 0.2, 0.003], 0.002, 0, [0, 0.1 + k * 0.012, 0]), k)),
        matte(
          T.card,
          lean(board(false, [0.15, 0.2, 0.001], 0.002, 0, [0, 0.1 + k * 0.012, -0.003]), k),
        ),
      ];
    }),
    print('grit', lean(flat(0.07, 0.07, [0, 0.1, 0.0026]), 0), T.paper),
    matte(T.paper, lean(box(fine, [0.158, 0.03, 0.03], 0.003, [0, 0.03, -0.01]), 0)),
    matte(T.oak, box(fine, [0.12, 0.012, 0.07], 0.004, [0, 0.006, -0.03])),
  ];
};

const paintTin: GoodsMaker = (fine, [paint = T.teal, metal = T.steel]) => [
  gloss(
    metal,
    seated(
      turned(
        fine,
        [
          [0, 0],
          [0.076, 0, 0.002],
          [0.078, 0.004],
          [0.076, 0.008],
          [0.076, 0.148],
          [0.079, 0.152, 0.002],
          [0.077, 0.158, 0.002],
          [0.066, 0.156],
        ],
        { near: 30, far: 11 },
      ),
      0.15,
      0.12,
    ),
  ),
  gloss(
    paint,
    turned(
      fine,
      [
        [0.066, 0.156],
        [0.063, 0.15],
        [0, 0.15],
      ],
      { near: 26, ease: 0 },
    ),
  ),
  around(fine, 'paint', 0.0762, 0.024, 0.13, 1.95, paint),
  /* One long drip down the front. */
  gloss(
    paint,
    wire(
      fine,
      [
        [0.034, 0.156, 0.067],
        [0.036, 0.152, 0.073],
        [0.036, 0.11, 0.0705],
        [0.036, 0.084, 0.0705],
      ],
      0.0052,
      8,
    ),
  ),
  gloss(
    paint,
    turned(
      fine,
      [
        [0, 0],
        [0.007, 0.006, 0.005],
        [0, 0.018],
      ],
      { near: 10, far: 5 },
    ).translate(0.036, 0.072, 0.0705),
  ),
  gloss(
    T.graphite,
    wire(
      fine,
      [
        [-0.079, 0.136, 0],
        [-0.088, 0.146, 0.05],
        [0, 0.152, 0.1],
        [0.088, 0.146, 0.05],
        [0.079, 0.136, 0],
      ],
      0.0026,
      16,
    ),
  ),
];

/** A paint brush, bristles up, from zero. */
function brush(
  fine: boolean,
  w: number,
  wood: string,
  wet: string,
  place: (shape: BufferGeometry) => BufferGeometry,
): Piece[] {
  return [
    gloss(
      wood,
      place(
        cut(
          [
            [-0.007, 0],
            [0.007, 0],
            [0.011, 0.04],
            [0.009, 0.08],
            [w * 0.42, 0.116],
            [-w * 0.42, 0.116],
            [-0.009, 0.08],
            [-0.011, 0.04],
          ],
          0.013,
          0.004,
          fine,
        ),
      ),
    ),
    gloss(T.brass, place(box(fine, [w, 0.03, 0.017], 0.003, [0, 0.13, 0]))),
    matte(T.oat, place(box(fine, [w * 0.94, 0.036, 0.014], 0.003, [0, 0.16, 0]))),
    gloss(
      wet,
      place(
        cut(
          [
            [-w * 0.47, 0],
            [w * 0.47, 0],
            [w * 0.4, 0.026],
            [-w * 0.42, 0.024],
          ],
          0.0145,
          0.004,
          fine,
        ).translate(0, 0.17, 0),
      ),
    ),
  ];
}

const paintBrushes: GoodsMaker = (fine, [wet = T.tomato, second = T.cobalt]) => [
  ...onCard(fine, T.card, 0.21, 0.24, [
    ...brush(fine, 0.066, T.oak, wet, (s) => s.translate(-0.058, 0.016, 0)),
    ...brush(fine, 0.048, T.walnut, second, (s) => s.translate(0.02, 0.016, 0)),
    ...brush(fine, 0.03, T.oak, T.mustard, (s) => s.translate(0.074, 0.016, 0)),
  ]),
];

const paintRoller: GoodsMaker = (fine, [wet = T.mustard, grip = T.black]) => {
  const lie = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0.01, 0.0425, -0.01], [0, 0.32, 0]);
  return [
    gloss(
      T.graphite,
      laid(
        cut(
          [
            [-0.12, -0.14],
            [0.12, -0.14],
            [0.12, 0.12],
            [-0.12, 0.12],
          ],
          0.012,
          0.003,
          fine,
        ),
        0.006,
      ),
    ),
    ...[-0.12, 0.12].map((x) =>
      gloss(T.graphite, box(fine, [0.007, 0.036, 0.262], 0.002, [x, 0.02, 0.01])),
    ),
    ...[-0.118, 0.138].map((z) =>
      gloss(T.graphite, box(fine, [0.244, 0.036, 0.007], 0.002, [0, 0.02, z])),
    ),
    gloss(wet, box(fine, [0.228, 0.01, 0.12], 0.004, [0, 0.014, 0.07])),
    matte(wet, lie(bar(fine, [-0.09, 0, -0.03], [0.09, 0, -0.03], 0.03, 20))),
    ...[-1, 1].map((side) =>
      matte(T.white, lie(bar(fine, [side * 0.09, 0, -0.03], [side * 0.0906, 0, -0.03], 0.02, 14))),
    ),
    gloss(
      T.steel,
      lie(
        wire(
          fine,
          [
            [0.09, 0, -0.03],
            [0.112, 0.002, -0.028],
            [0.112, 0.004, 0.02],
            [0.03, 0.01, 0.05],
            [0, 0.016, 0.1],
          ],
          0.0042,
          16,
        ),
      ),
    ),
    gloss(grip, lie(bar(fine, [0, 0.016, 0.096], [-0.002, 0.03, 0.2], 0.0125, 12))),
  ];
};

const dustSheet: GoodsMaker = (fine, [cloth = T.oat, drip = T.teal]) => [
  ...[0, 0.034, 0.068].flatMap((lift, i) =>
    folded(fine, [0.28, 0.036, 0.2], [0, lift, 0], (i - 1) * 0.03).map((shape) =>
      matte(cloth, shape),
    ),
  ),
  ...(
    [
      [-0.09, 0.02, 0.018],
      [-0.05, -0.04, 0.012],
      [0.07, 0.03, 0.022],
      [0.1, -0.05, 0.01],
      [0.02, 0.06, 0.012],
    ] as const
  ).map(([x, z, r], i) =>
    gloss(
      i % 2 === 0 ? drip : T.tomato,
      laid(token(fine, r, r * 0.8, 0.002, 0.0006, 12), 0.1048).translate(x, 0, z),
    ),
  ),
  matte(T.brick, box(fine, [0.022, 0.107, 0.206], 0.008, [-0.02, 0.052, 0])),
];

const stepLadder: GoodsMaker = (fine, [frame = T.steel, tread = T.black]) => {
  const rail = (x: number): Piece[] => [
    gloss(frame, bar(fine, [x, 0.01, 0.16], [x * 0.84, 0.52, -0.02], 0.0125, 8)),
    gloss(frame, bar(fine, [x, 0.01, -0.18], [x * 0.84, 0.5, -0.03], 0.0095, 8)),
    ...[0.16, -0.18].map((z) =>
      matte(tread, bar(fine, [x, 0, z * 1.01], [x * 0.995, 0.03, z * 0.94], 0.0155, 8)),
    ),
  ];
  return [
    ...rail(-0.17),
    ...rail(0.17),
    ...(
      [
        [0.18, 0.1, 0.31],
        [0.35, 0.04, 0.29],
      ] as const
    ).flatMap(([y, z, w]) => [
      gloss(frame, box(fine, [w, 0.018, 0.075], 0.005, [0, y, z])),
      matte(tread, box(false, [w - 0.03, 0.004, 0.062], 0, [0, y + 0.0105, z])),
    ]),
    gloss(T.tomato, box(fine, [0.29, 0.03, 0.13], 0.01, [0, 0.522, -0.03])),
    gloss(frame, bar(fine, [-0.16, 0.12, -0.146], [0.16, 0.12, -0.146], 0.007, 7)),
    ...[-0.155, 0.155].map((x) =>
      gloss(tread, bar(fine, [x, 0.3, 0.055], [x, 0.29, -0.09], 0.0045, 5)),
    ),
  ];
};

const workLight: GoodsMaker = (fine, [body = T.mustard, trim = T.black]) => {
  const tip = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0.15, 0], [-0.22, 0, 0]);
  return [
    gloss(body, tip(block([0.2, 0.14, 0.04], 0.014, [0, 0, 0], fine))),
    gloss(trim, tip(board(fine, [0.176, 0.116, 0.008], 0.01, 0.002, [0, 0, 0.02]))),
    glow(T.bulb, tip(board(fine, [0.158, 0.098, 0.004], 0.006, 0.001, [0, 0, 0.0245]))),
    ...(fine
      ? [-0.05, 0, 0.05].map((x) =>
          gloss(trim, tip(box(false, [0.004, 0.1, 0.004], 0, [x, 0, 0.0275]))),
        )
      : []),
    ...(fine
      ? [-0.06, -0.03, 0, 0.03, 0.06].map((x) =>
          gloss(trim, tip(box(false, [0.006, 0.11, 0.018], 0, [x, 0, -0.026]))),
        )
      : []),
    gloss(
      trim,
      wire(
        fine,
        [
          [-0.11, 0.15, 0],
          [-0.115, 0.05, 0],
          [-0.11, 0.009, 0.03],
          [0.11, 0.009, 0.03],
          [0.115, 0.05, 0],
          [0.11, 0.15, 0],
        ],
        0.009,
        22,
      ),
    ),
    gloss(
      trim,
      wire(
        fine,
        [
          [-0.11, 0.009, 0.026],
          [-0.1, 0.009, -0.08],
          [0.1, 0.009, -0.08],
          [0.11, 0.009, 0.026],
        ],
        0.009,
        14,
      ),
    ),
    gloss(
      trim,
      tip(
        wire(
          fine,
          [
            [-0.04, 0.07, 0],
            [-0.034, 0.1, 0],
            [0.034, 0.1, 0],
            [0.04, 0.07, 0],
          ],
          0.0085,
          10,
        ),
      ),
    ),
  ];
};

const toolBelt: GoodsMaker = (fine, [leather = T.walnut, second = T.oak]) => {
  const pouch = (x: number, w: number, h: number): Piece[] => [
    matte(second, block([w, h, 0.05], 0.012, [x, 0.17 - h / 2, 0.05], fine, 1)),
    matte(leather, box(fine, [w + 0.006, 0.036, 0.056], 0.008, [x, 0.158, 0.05])),
    ...(fine
      ? [gloss(T.brass, facing(drum(true, 0.006, 0.003, 0.001, { near: 10 }), [x, 0.15, 0.078]))]
      : []),
  ];
  return [
    matte(
      leather,
      turned(
        fine,
        [
          [0.14, 0.15],
          [0.142, 0.15],
          [0.142, 0.19],
          [0.138, 0.19],
          [0.138, 0.15],
          [0.14, 0.15],
        ],
        { deep: 0.42, near: 34, far: 8, ease: 0 },
      ),
    ),
    ...pouch(-0.066, 0.09, 0.12),
    ...pouch(0.05, 0.07, 0.09),
    ...driver(fine, T.tomato, [-0.084, 0.225, 0.044], 0.12, 0.0105),
    ...driver(fine, T.cobalt, [-0.05, 0.215, 0.044], 0.12, 0.0105),
    gloss(
      T.steel,
      wire(
        fine,
        [
          [0.105, 0.17, 0.05],
          [0.13, 0.13, 0.045],
          [0.105, 0.1, 0.05],
          [0.09, 0.14, 0.054],
        ],
        0.0036,
        14,
        true,
      ),
    ),
    gloss(T.brass, box(fine, [0.046, 0.05, 0.008], 0.004, [0.0, 0.17, 0.0605])),
    /* The card it hangs on in the shop, and the two pegs through it. */
    ...(fine ? [-0.08, 0.08] : [0]).map((x) =>
      gloss(T.steel, bar(fine, [x, 0.158, 0], [x, 0.158, 0.054], 0.004, 6)),
    ),
    matte(T.card, box(false, [0.2, 0.17, 0.02], 0, [0, 0.085, 0])),
  ];
};

const bikePump: GoodsMaker = (fine, [body = T.cobalt, trim = T.black]) => [
  gloss(trim, laid(board(fine, [0.17, 0.05, 0.012], 0.02, 0.004), 0.006)),
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0.01],
        [0.023, 0.01, 0.004],
        [0.023, 0.33, 0.004],
        [0.012, 0.34],
        [0, 0.34],
      ],
      { near: 18, far: 7 },
    ),
  ),
  gloss(T.steel, bar(fine, [0, 0.33, 0], [0, 0.41, 0], 0.0065, 8)),
  gloss(trim, bar(fine, [-0.085, 0.416, 0], [0.085, 0.416, 0], 0.013, 12)),
  gloss(
    T.steel,
    facing(
      turned(
        fine,
        [
          [0, 0],
          [0.03, 0, 0.003],
          [0.03, 0.014, 0.003],
          [0.026, 0.014],
        ],
        { near: 20, far: 8 },
      ),
      [0, 0.056, 0.02],
    ),
  ),
  gloss(T.white, roundel(0.0265, fine ? 18 : 8, [0, 0.056, 0.0335])),
  gloss(
    T.tomato,
    set(box(false, [0.003, 0.02, 0.001], 0, [0, 0.009, 0]), [0, 0.056, 0.0345], [0, 0, -0.7]),
  ),
  matte(
    trim,
    wire(
      fine,
      [
        [0.02, 0.03, 0],
        [0.09, 0.03, 0.02],
        [0.1, 0.14, 0.02],
        [0.05, 0.28, 0.024],
        [0.026, 0.25, 0.026],
      ],
      0.0055,
      20,
    ),
  ),
  gloss(T.tomato, bar(fine, [0.03, 0.262, 0.026], [0.022, 0.226, 0.027], 0.0095, 8)),
];

const punctureKit: GoodsMaker = (fine, [tin = T.tomato, rubber = T.black]) => {
  const lid = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.026, -0.036], [-0.7, 0, 0]);
  return [
    gloss(
      tin,
      laid(
        cut(
          [
            [-0.066, -0.032],
            [-0.06, -0.038],
            [0.06, -0.038],
            [0.066, -0.032],
            [0.066, 0.032],
            [0.06, 0.038],
            [-0.06, 0.038],
            [-0.066, 0.032],
          ],
          0.028,
          0.0015,
          fine,
          [
            [
              [-0.06, -0.032],
              [0.06, -0.032],
              [0.06, 0.032],
              [-0.06, 0.032],
            ],
          ],
        ),
        0.014,
      ),
    ),
    matte(T.cream, box(false, [0.122, 0.006, 0.066], 0, [0, 0.012, 0])),
    gloss(tin, lid(board(fine, [0.132, 0.076, 0.008], 0.006, 0.002, [0, 0.038, 0]))),
    print('puncture', lid(flat(0.1, 0.05, [0, 0.038, 0.0046])), T.paper),
    ...(
      [
        [-0.036, 0.0],
        [-0.02, 0.014],
        [-0.03, -0.014],
      ] as const
    ).map(([x, z]) =>
      matte(
        rubber,
        laid(token(fine, 0.0135, 0.0135, 0.004, 0.001, 14), 0.014 + x * 0.05 + 0.002).translate(
          x,
          0,
          z,
        ),
      ),
    ),
    gloss(T.mustard, bar(fine, [0.002, 0.018, 0.016], [0.048, 0.018, 0.016], 0.0075, 10)),
    gloss(rubber, bar(fine, [-0.008, 0.018, 0.016], [0.002, 0.018, 0.016], 0.0045, 7)),
    ...[-0.008, -0.02].map((z) =>
      gloss(T.sky, box(fine, [0.056, 0.006, 0.008], 0.002, [0.026, 0.015, z])),
    ),
  ];
};

const padlock: GoodsMaker = (fine, [body = T.brass, shackle = T.steel]) => [
  gloss(body, block([0.09, 0.078, 0.036], 0.01, [0, 0.039, 0], fine)),
  gloss(
    shackle,
    wire(
      fine,
      [
        [-0.028, 0.07, 0],
        [-0.028, 0.105, 0],
        [-0.016, 0.13, 0],
        [0.016, 0.13, 0],
        [0.028, 0.105, 0],
        [0.028, 0.07, 0],
      ],
      0.0085,
      18,
    ),
  ),
  gloss(T.black, facing(drum(fine, 0.013, 0.003, 0.001, { near: 16, far: 7 }), [0, 0.036, 0.0175])),
  gloss(body, box(false, [0.003, 0.014, 0.001], 0, [0, 0.036, 0.0212])),
  ...key(fine, T.steel, [0.09, 0, 0.02], 0.4, 0.75),
  ...(fine
    ? [0.012, 0.066].map((y) => gloss(shackle, box(false, [0.0905, 0.004, 0.0365], 0, [0, y, 0])))
    : []),
];

/** A key lying flat, its bow towards +z. */
export function key(fine: boolean, metal: string, at: At, turn: number, k = 1): Piece[] {
  const place = (shape: BufferGeometry): BufferGeometry => set(shape, at, [0, turn, 0], k);
  return [
    gloss(metal, place(hoop(0.017, 0.0052, 0.005, fine ? 18 : 8, 5))),
    gloss(metal, place(bar(fine, [0, 0.005, -0.014], [0, 0.005, -0.074], 0.0046, 8))),
    gloss(metal, place(box(fine, [0.018, 0.0045, 0.0085], 0.001, [0.01, 0.005, -0.068]))),
    gloss(metal, place(box(fine, [0.014, 0.0045, 0.007], 0.001, [0.008, 0.005, -0.054]))),
  ];
}

const doorChain: GoodsMaker = (fine, [metal = T.brass, card = T.forest]) => {
  const n = 9;
  return onCard(
    fine,
    card,
    0.2,
    0.15,
    [
      gloss(metal, board(fine, [0.03, 0.09, 0.008], 0.006, 0.002, [-0.066, 0.07, 0])),
      gloss(metal, board(fine, [0.03, 0.05, 0.008], 0.006, 0.002, [0.07, 0.076, 0])),
      matte(T.black, box(false, [0.007, 0.056, 0.002], 0, [-0.066, 0.068, 0.004])),
      ...(fine
        ? Array.from({ length: n }, (_, i) => {
            const t = i / (n - 1);
            return gloss(
              metal,
              set(
                hoop(0.0085, 0.002, 0, fine ? 10 : 6, 3).scale(1, 1, 1.45),
                [-0.058 + t * 0.122, 0.078 - Math.sin(t * Math.PI) * 0.042, 0.008],
                [i % 2 === 0 ? Math.PI / 2 : 0.2, 0, Math.PI / 2 + (t - 0.5) * 1.6],
              ),
            );
          })
        : [
            /* Across the shop the links run together. */
            gloss(
              metal,
              rod(
                Array.from({ length: 5 }, (_, i): At => {
                  const t = i / 4;
                  return [-0.058 + t * 0.122, 0.078 - Math.sin(t * Math.PI) * 0.042, 0.008];
                }),
                0.0055,
                6,
                4,
              ),
            ),
          ]),
      ...[-0.066, 0.07].map((x) =>
        gloss(
          T.steel,
          facing(drum(fine, 0.004, 0.002, 0.0005, { near: 8, far: 4 }), [x, 0.094, 0.004]),
        ),
      ),
    ],
    ['important', 0.08, 0.026],
  );
};

const smokeAlarm: GoodsMaker = (fine, [body = T.white, light = T.tomato]) => {
  const tip = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.062, 0], [Math.PI / 2 - 0.24, 0, 0]);
  return [
    gloss(
      body,
      tip(
        turned(
          fine,
          [
            [0, -0.018],
            [0.06, -0.018, 0.004],
            [0.062, 0.002, 0.012],
            [0.044, 0.018, 0.008],
            [0, 0.02],
          ],
          { near: 30, far: 12 },
        ),
      ),
    ),
    ...Array.from({ length: fine ? 16 : 6 }, (_, i) => {
      const a = (i / (fine ? 16 : 6)) * Math.PI * 2;
      return matte(
        T.black,
        tip(box(false, [0.0035, 0.004, 0.013], 0, [0, 0.0145, 0.046]).rotateY(a)),
      );
    }),
    gloss(
      T.stone,
      tip(
        turned(
          fine,
          [
            [0.017, 0.019],
            [0.016, 0.024, 0.002],
            [0, 0.0245],
          ],
          { near: 18, far: 8 },
        ),
      ),
    ),
    glow(
      light,
      tip(drum(fine, 0.0032, 0.003, 0.001, { near: 8, far: 5 }).translate(0.03, 0.018, 0.008)),
    ),
    matte(T.oak, box(fine, [0.1, 0.014, 0.06], 0.004, [0, 0.007, -0.006])),
  ];
};

const fireBlanket: GoodsMaker = (fine, [body = T.tomato, tab = T.white]) => [
  gloss(body, block([0.17, 0.22, 0.045], 0.01, [0, 0.125, 0], fine)),
  gloss(T.black, box(fine, [0.176, 0.02, 0.05], 0.005, [0, 0.022, 0])),
  stuck('fire', 0.12, 0.12, [0, 0.146, 0.0225], T.paper),
  ...[-0.034, 0.034].map((x) =>
    matte(tab, box(fine, [0.022, 0.05, 0.005], 0.002, [x, 0.025, 0.026])),
  ),
];

const firstAid: GoodsMaker = (fine, [body = T.forest, trim = T.white]) => [
  gloss(body, block([0.26, 0.17, 0.09], 0.016, [0, 0.09, 0], fine)),
  stuck('aid', 0.186, 0.124, [0, 0.086, 0.045], T.white),
  matte(trim, box(fine, [0.264, 0.007, 0.094], 0.002, [0, 0.148, 0])),
  gloss(
    trim,
    wire(
      fine,
      [
        [-0.05, 0.17, 0],
        [-0.045, 0.2, 0],
        [0.045, 0.2, 0],
        [0.05, 0.17, 0],
      ],
      0.0085,
      12,
    ),
  ),
  ...[-0.09, 0.09].map((x) =>
    gloss(T.steel, box(fine, [0.022, 0.03, 0.006], 0.002, [x, 0.15, 0.047])),
  ),
  ...[-0.09, 0.09].map((x) => matte(T.black, box(false, [0.034, 0.008, 0.07], 0, [x, 0.004, 0]))),
];

const fridgeLock: GoodsMaker = (fine, [body = T.steel, strap = T.tomato]) => [
  matte(
    strap,
    wire(
      fine,
      [
        [-0.1, 0.024, 0],
        [-0.06, 0.05, 0],
        [0, 0.06, 0],
        [0.06, 0.05, 0],
        [0.1, 0.024, 0],
      ],
      0.006,
      12,
    ).scale(1, 1, 3),
  ),
  ...[-0.1, 0.1].map((x) =>
    gloss(T.white, block([0.056, 0.018, 0.056], 0.008, [x, 0.012, 0], fine, 1)),
  ),
  /* The note, stood on the pad where the thief will put a paw. */
  matte(
    T.paper,
    set(board(fine, [0.062, 0.034, 0.002], 0.002, 0), [0.1, 0.038, 0.024], [-0.2, 0, 0]),
  ),
  gloss(body, block([0.05, 0.062, 0.03], 0.009, [0, 0.036, 0.024], fine)),
  ...[-1, 0, 1].map((i) =>
    gloss(
      T.black,
      bar(fine, [-0.012, 0.036 + i * 0.016, 0.034], [0.012, 0.036 + i * 0.016, 0.034], 0.0076, 12),
    ),
  ),
  ...(fine
    ? [-1, 0, 1].map((i) =>
        gloss(T.white, box(false, [0.006, 0.006, 0.001], 0, [0, 0.036 + i * 0.016, 0.0418])),
      )
    : []),
  gloss(
    body,
    wire(
      fine,
      [
        [-0.017, 0.064, 0.024],
        [-0.016, 0.086, 0.02],
        [0.016, 0.086, 0.02],
        [0.017, 0.064, 0.024],
      ],
      0.0056,
      12,
    ),
  ),
  print(
    'notYours',
    set(flat(0.058, 0.029, [0, 0, 0.0019]), [0.1, 0.038, 0.024], [-0.2, 0, 0]),
    T.paper,
  ),
];

export const TOOLS = {
  'tool-box-basic': toolBox,
  'screwdriver-set': screwdrivers,
  'claw-hammer': hammer,
  'adjustable-spanner': spanner,
  'pliers-pair': pliers,
  'tape-measure': tapeMeasure,
  'spirit-level': spiritLevel,
  'utility-knife': utilityKnife,
  'hand-saw': saw,
  'power-drill': powerDrill,
  'drill-bits': drillBits,
  'wall-plugs': plugs,
  'screws-box': fixings('screws', false),
  'nails-box': fixings('nails', true),
  'duct-tape': ductTape,
  'super-glue': glue,
  'sandpaper-pack': sandpaper,
  'paint-tin': paintTin,
  'paint-brushes': paintBrushes,
  'paint-roller': paintRoller,
  'dust-sheet': dustSheet,
  'step-ladder': stepLadder,
  'work-light': workLight,
  'tool-belt': toolBelt,
  'bike-pump': bikePump,
  'puncture-kit': punctureKit,
  'padlock-steel': padlock,
  'door-chain': doorChain,
  'smoke-alarm': smokeAlarm,
  'fire-blanket': fireBlanket,
  'first-aid-kit': firstAid,
  'fridge-lock': fridgeLock,
} as const;
