/**
 * Bed things and things to sit on the floor with: stuffed, folded, rolled
 * and tied. Metres, standing on zero, front to +z.
 */

import { type BufferGeometry, Vector3 } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import {
  type At,
  type Corner,
  cut,
  eased,
  flat,
  pillow,
  pushed,
  rod,
  seam,
  set,
  sheet,
  spun,
} from './form.ts';
import { bar, board, box, folded, patch, stuck, turned, wire } from './kit.ts';
import type { LabelId } from './labelArt.ts';
import { gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

/** A pillow lying flat at `lift`, sagging at its corners. */
function lying(
  fine: boolean,
  w: number,
  d: number,
  plump: number,
  tone: string,
  piping: string,
  at: At,
  turn: number,
  /** How far its edges hang down over what it lies on. */
  drape = 0,
): Piece[] {
  const lie = (shape: BufferGeometry): BufferGeometry =>
    set(
      drape === 0
        ? shape.rotateX(-Math.PI / 2)
        : pushed(shape.rotateX(-Math.PI / 2), (p) => {
            const [a, b] = [Math.min(1, ((2 * p.x) / w) ** 2), Math.min(1, ((2 * p.z) / d) ** 2)];
            p.y -= drape * (1 - ((1 - a) * (1 - b)) ** 0.55);
          }),
      [at[0], at[1] + plump * 0.42, at[2]],
      [0, turn, 0],
    );
  /* Its own weight flattens the underside. */
  const settle = (shape: BufferGeometry): BufferGeometry =>
    pushed(shape, (p) => {
      if (p.z < 0) p.z *= 0.84;
    });
  return [
    ...pillow(w, d, plump, fine).map((skin) => matte(tone, lie(settle(skin)))),
    ...(fine ? [matte(piping, lie(rod(seam(w, d, 6), 0.0036, 40, 4, true)))] : []),
  ];
}

/** A duvet folded and tied: fat puffs of filling between lines of stitching. */
function puffed(
  fine: boolean,
  w: number,
  h: number,
  d: number,
  tone: string,
  at: At,
  puffs: number,
): Piece[] {
  const wide = w / puffs;
  return Array.from({ length: puffs }, (_, i) =>
    matte(
      tone,
      box(fine, [wide * 1.06, h, d], h * 0.42, [
        at[0] - w / 2 + wide * (i + 0.5),
        at[1] + h / 2,
        at[2],
      ]),
    ),
  );
}

/** The two loops of a tied bow, on top of what it ties. */
const bow = (fine: boolean, tone: string, h: number, d: number, x: number): Piece[] => [
  ...(fine
    ? [-1, 1].map((side) =>
        matte(
          tone,
          set(
            turned(
              true,
              [
                [0, 0],
                [0.016, 0.02, 0.012],
                [0.008, 0.042, 0.01],
                [0, 0.044],
              ],
              { deep: 0.45, near: 10 },
            ),
            [x, h + 0.004, d * 0.2],
            [0, 0, side * 1.25],
          ),
        ),
      )
    : []),
];

const ribbon = (fine: boolean, tone: string, h: number, d: number, x: number): Piece[] => [
  matte(tone, box(fine, [0.026, h + 0.005, d + 0.006], 0.012, [x, h / 2, 0])),
  ...bow(fine, tone, h, d, x),
];

const singleDuvet: GoodsMaker = (fine, [cloth = T.white, tie = T.cobalt]) => [
  ...[0, 0.076].flatMap((lift) =>
    puffed(fine, 0.36 - lift * 0.1, 0.088, 0.24, cloth, [0, lift, 0], fine ? 4 : 3),
  ),
  ...ribbon(fine, tie, 0.162, 0.246, 0),
  stuck('helpful', 0.05, 0.05, [0.1, 0.08, 0.121], tie),
];

const doubleDuvet: GoodsMaker = (fine, [cloth = T.cream, tie = T.brick]) => [
  ...[0, 0.074, 0.148].flatMap((lift, i) =>
    puffed(fine, 0.42 - i * 0.014, 0.086, 0.27, cloth, [0, lift, 0], fine ? 4 : 3),
  ),
  ...ribbon(fine, tie, 0.234, 0.276, -0.075),
  ...(fine
    ? ribbon(fine, tie, 0.234, 0.276, 0.075)
    : [matte(tie, box(false, [0.026, 0.239, 0.282], 0, [0.075, 0.117, 0]))]),
];

/** A set of bed linen, folded square with a paper band round it. */
function linen(
  fine: boolean,
  cloth: string,
  second: string,
  label: LabelId | null,
  layers: number,
  band: string,
): Piece[] {
  const [w, d, h] = [0.28, 0.22, 0.03];
  const tones = [cloth, second, cloth, second];
  return [
    ...Array.from({ length: layers }, (_, i) =>
      folded(fine, [w - (i % 2) * 0.008, h * 1.06, d], [0, i * h, 0], ((i % 3) - 1) * 0.018).map(
        (shape) => matte(tones[i % 4] ?? cloth, shape),
      ),
    ).flat(),
    ...(label === null
      ? []
      : [patch(label, w - 0.02, d - 0.03, [0, layers * h + 0.0032, -0.008], cloth)]),
    matte(
      band,
      box(fine, [0.07, layers * h + 0.006, d + 0.004], 0.005, [0, (layers * h) / 2 + 0.002, 0]),
    ),
  ];
}

const duvetCover: GoodsMaker = (fine, [cloth = T.cobalt, second = T.white, band = T.paper]) =>
  linen(fine, cloth, second, 'stripes', 3, band);
const spareBedding: GoodsMaker = (fine, [cloth = T.forest, second = T.oat, tie = T.oak]) => [
  ...linen(fine, cloth, second, null, 4, tie),
  ...lying(fine, 0.27, 0.19, 0.09, T.white, second, [0, 0.128, 0], 0.03),
];

const fittedSheet: GoodsMaker = (fine, [cloth = T.sage, elastic = T.white]) => {
  /* Never folded. Balled: one lump of cloth and its elastic. */
  const profile: readonly Corner[] = [
    [0, 0],
    [0.1, 0.006, 0.03],
    [0.13, 0.07, 0.05],
    [0.09, 0.14, 0.05],
    [0, 0.156],
  ];
  const crumple = (p: Vector3): void => {
    const a = Math.atan2(p.x, p.z);
    const k = 1 + 0.08 * Math.sin(a * 5 + p.y * 38) + 0.05 * Math.sin(a * 9 - p.y * 61);
    p.x *= k;
    p.z *= k * 0.84;
    p.y *= 1 + 0.05 * Math.sin(a * 4);
  };
  const lump = pushed(turned(fine, profile, { near: 30, far: 11, ease: 5 }), crumple);
  /* A place on the lump itself: how far round, how high. */
  const outline = eased(profile, 5);
  const on = (a: number, y: number, proud: number): Vector3 => {
    let r = 0;
    outline.forEach(([r1, y1], i) => {
      const [r0, y0] = outline[i - 1] ?? [r1, y1];
      if (y1 > y0 && y >= y0 && y <= y1) r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    });
    const p = new Vector3(Math.sin(a) * (r + proud), y, Math.cos(a) * (r + proud));
    crumple(p);
    return p;
  };
  const steps = fine ? 20 : 10;
  const hem = rod(
    Array.from({ length: steps }, (_, i): At => {
      const a = (i / steps) * Math.PI * 2;
      const { x, y, z } = on(a, 0.09 + 0.034 * Math.sin(a + 0.9), 0.0005);
      return [x, y, z];
    }),
    0.0046,
    fine ? 40 : 10,
    fine ? 5 : 3,
    true,
  );
  const front = Math.max(...[-0.4, -0.2, 0, 0.2].map((a) => on(a, 0.05, 0).z));
  return [
    matte(cloth, lump),
    matte(elastic, hem),
    matte(
      cloth,
      set(
        turned(
          fine,
          [
            [0, 0],
            [0.05, 0.01, 0.02],
            [0.03, 0.05, 0.02],
            [0, 0.06],
          ],
          { near: 12, deep: 0.6 },
        ),
        [0.09, 0.02, 0.07],
        [0.7, 0.6, -0.7],
      ),
    ),
    stuck('dontAsk', 0.056, 0.028, [-0.012, 0.052, front], T.paper),
  ];
};

const pillows: GoodsMaker = (fine, [cloth = T.white, piping = T.cobalt]) => [
  ...lying(fine, 0.42, 0.27, 0.17, cloth, piping, [0, 0, 0], 0),
  /* One too thick, and one too flat on top of it. */
  ...lying(fine, 0.4, 0.26, 0.08, cloth, piping, [0.01, 0.142, 0], 0.06, 0.062),
];

const goodPillow: GoodsMaker = (fine, [cloth = T.white, piping = T.brass]) => {
  const [w, d, plump] = [0.42, 0.28, 0.2];
  return [
    ...lying(fine, w, d, plump, cloth, piping, [0, 0, 0], 0),
    /* A ribbon over the top of it, seam to seam, lying where the pillow does. */
    matte(
      piping,
      sheet(1, fine ? 14 : 6, (u, v) => {
        const b = 1 - v * 2;
        const draw = 1 - 0.035 * b * b;
        const lift = (Math.max(0, 1 - b * b) ** 0.55 * plump) / 2;
        return [
          (u - 0.5) * 0.03,
          plump * 0.42 + lift + (fine ? 0.003 : 0.006),
          ((b * d) / 2) * draw,
        ];
      }),
    ),
    ...bow(fine, piping, plump * 0.92, 0, 0),
  ];
};

const pillowcases: GoodsMaker = (fine, [cloth = T.brick, second = T.blush, band = T.white]) =>
  linen(fine, cloth, second, 'dots', 2, band);

const woolBlanket: GoodsMaker = (fine, [cloth = T.forest, stripe = T.mustard]) => {
  /* Rolled, strapped, and shown end on. */
  const long = 0.32;
  const r = 0.072;
  const ends = [-1, 1].flatMap((side) =>
    (fine ? [r * 0.94, r * 0.7, r * 0.46, r * 0.22] : [r * 0.94]).map((k, i) =>
      matte(
        i % 2 === 0 ? stripe : cloth,
        set(
          turned(
            fine,
            [
              [0, 0],
              [k, 0],
              [k, 0.0016],
              [0, 0.0016],
            ],
            { near: 22, far: 8, ease: 0 },
          ),
          [side * (long / 2 + i * 0.0011) - (side < 0 ? -0.0004 : 0.001), r, 0],
          [0, 0, -side * (Math.PI / 2)],
        ),
      ),
    ),
  );
  return [
    matte(cloth, bar(fine, [-long / 2, r, 0], [long / 2, r, 0], r, 26)),
    ...ends,
    ...[-0.125, 0.125].flatMap((x) => [
      matte(stripe, bar(fine, [x - 0.012, r, 0], [x + 0.012, r, 0], r + 0.0014, 24)),
    ]),
    ...[-0.06, 0.06].flatMap((x) => [
      gloss(T.walnut, bar(fine, [x - 0.008, r, 0], [x + 0.008, r, 0], r + 0.004, 22)),
      gloss(T.brass, box(fine, [0.022, 0.022, 0.006], 0.002, [x, r, r + 0.003])),
    ]),
    gloss(
      T.walnut,
      wire(
        fine,
        [
          [-0.06, r * 2, 0],
          [-0.045, r * 2 + 0.03, 0],
          [0.045, r * 2 + 0.03, 0],
          [0.06, r * 2, 0],
        ],
        0.0065,
        12,
      ),
    ),
  ];
};

const mattressTopper: GoodsMaker = (fine, [cloth = T.white, tie = T.teal]) => {
  const long = 0.36;
  const rolls = [0.1, 0.066, 0.034];
  return [
    matte(cloth, bar(fine, [-long / 2, 0.1, 0], [long / 2, 0.1, 0], 0.1, 28)),
    ...[-1, 1].flatMap((side) =>
      rolls.map((k, i) =>
        matte(
          i % 2 === 0 ? T.lemon : cloth,
          set(
            turned(
              fine,
              [
                [0, 0],
                [k * 0.95, 0],
                [k * 0.95, 0.0016],
                [0, 0.0016],
              ],
              { near: 24, far: 8, ease: 0 },
            ),
            [side * (long / 2 + i * 0.0012), 0.1, 0],
            [0, 0, -side * (Math.PI / 2)],
          ),
        ),
      ),
    ),
    ...[-0.1, 0.1].map((x) =>
      matte(tie, bar(fine, [x - 0.013, 0.1, 0], [x + 0.013, 0.1, 0], 0.1022, 26)),
    ),
    ...(fine
      ? [-0.05, 0.05].map((x) =>
          matte(T.stone, bar(true, [x - 0.0015, 0.1, 0], [x + 0.0015, 0.1, 0], 0.1008, 26)),
        )
      : []),
  ];
};

/** A mask for sleeping in, propped on its card. */
export const mask =
  (label: LabelId): GoodsMaker =>
  (fine, [cloth = T.plum, trim = T.blush]) => {
    const outline: [number, number][] = [
      [-0.1, 0.012],
      [-0.09, 0.036],
      [-0.04, 0.044],
      [0, 0.034],
      [0.04, 0.044],
      [0.09, 0.036],
      [0.1, 0.012],
      [0.088, -0.03],
      [0.05, -0.044],
      [0.018, -0.028],
      [0, -0.012],
      [-0.018, -0.028],
      [-0.05, -0.044],
      [-0.088, -0.03],
    ];
    const lean = (shape: BufferGeometry): BufferGeometry =>
      set(shape, [0, 0.074, -0.0064], [-0.16, 0, 0]);
    return [
      matte(
        T.paper,
        set(
          board(fine, [0.18, 0.172, 0.005], 0.008, 0.001, [0, 0.086, 0]),
          [0, 0, 0],
          [-0.16, 0, 0],
        ),
      ),
      matte(cloth, lean(cut(outline, 0.016, 0.007, fine).translate(0, 0, 0.004))),
      matte(
        trim,
        lean(
          cut(
            outline.map(([x, y]): [number, number] => [x * 1.05, y * 1.1]),
            0.006,
            0.002,
            fine,
          ),
        ),
      ),
      ...[-0.046, 0.046].map((x) =>
        matte(
          trim,
          lean(
            wire(
              fine,
              [
                [x - 0.022, 0.004, 0.013],
                [x, -0.012, 0.0135],
                [x + 0.022, 0.004, 0.013],
              ],
              0.0022,
              8,
            ),
          ),
        ),
      ),
      ...(fine
        ? [-0.046, 0.046].flatMap((x) =>
            [-0.014, 0, 0.014].map((dx) =>
              matte(
                trim,
                lean(
                  bar(
                    true,
                    [x + dx, -0.008 + Math.abs(dx) * 0.4, 0.013],
                    [x + dx * 1.4, -0.021 + Math.abs(dx) * 0.4, 0.0135],
                    0.0015,
                    4,
                  ),
                ),
              ),
            ),
          )
        : []),
      print(label, set(flat(0.09, 0.045, [0, 0.145, 0.0034]), [0, 0, 0], [-0.16, 0, 0]), T.paper),
      matte(
        cloth,
        wire(
          fine,
          [
            [-0.1, 0.09, -0.018],
            [-0.115, 0.1, -0.034],
            [0, 0.11, -0.05],
            [0.115, 0.1, -0.034],
            [0.1, 0.09, -0.018],
          ],
          0.004,
          16,
        ),
      ),
    ];
  };

const hotBottle: GoodsMaker = (fine, [knit = T.brick, rubber = T.cream]) => {
  const lean = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [-0.12, 0, 0]);
  const skins = pillow(0.17, 0.21, 0.07, fine);
  return [
    ...skins.map((skin) => matte(knit, lean(skin.translate(0, 0.106, 0)))),
    ...(fine
      ? [-2, -1, 0, 1, 2].map((i) =>
          matte(
            rubber,
            lean(
              wire(
                true,
                [
                  [i * 0.028, 0.03, 0.022],
                  [i * 0.03, 0.105, 0.0372 - Math.abs(i) * 0.0035],
                  [i * 0.028, 0.18, 0.02],
                ],
                0.0022,
                6,
              ),
            ),
          ),
        )
      : []),
    matte(
      knit,
      lean(
        turned(
          fine,
          [
            [0.03, 0.196],
            [0.022, 0.212, 0.008],
            [0.03, 0.236],
            [0.026, 0.24],
          ],
          { deep: 0.7, near: 18, far: 7 },
        ),
      ),
    ),
    gloss(
      rubber,
      lean(
        turned(
          fine,
          [
            [0.014, 0.2],
            [0.016, 0.24],
            [0.022, 0.25],
            [0.018, 0.256],
            [0, 0.256],
          ],
          { near: 16, far: 6 },
        ),
      ),
    ),
    print(
      'warm',
      /* Sewn across the ribs. */
      lean(flat(0.074, 0.037, [0, 0.104, 0.0402])),
      T.paper,
    ),
  ];
};

const beanBag: GoodsMaker = (fine, [cloth = T.mustard, seams = T.ink]) => {
  const sag = (shape: BufferGeometry): BufferGeometry =>
    pushed(shape, (p) => {
      /* Somebody has just got up: a dent, low at the front. */
      const dent = Math.exp(-((p.x / 0.17) ** 2) - ((p.z - 0.05) / 0.17) ** 2);
      if (p.y > 0.14) p.y -= dent * 0.1 * Math.min(1, (p.y - 0.14) / 0.1);
      p.y += p.y > 0.12 ? Math.max(0, -p.z) * 0.36 : 0;
    });
  const outline: readonly Corner[] = [
    [0, 0],
    [0.24, 0, 0.04],
    [0.33, 0.1, 0.12],
    [0.22, 0.3, 0.12],
    [0.06, 0.36, 0.06],
    [0, 0.36],
  ];
  const around = fine ? 30 : 12;
  const body = spun(eased(outline, fine ? 3 : 1), around);
  /* Six seams, each laid along a column of the cloth's own points so it never dips under. */
  const lines = Array.from({ length: 6 }, (_, i): BufferGeometry => {
    const a = (i / 6 + 1 / 12) * Math.PI * 2;
    const run = eased(outline, 3)
      .slice(2)
      .filter(([r]) => r > 0.02)
      .map(([r, y]): At => [Math.sin(a) * r, y, Math.cos(a) * r]);
    return rod(run, 0.0042, run.length, 3);
  });
  /* Across the shop the seams are thinner than a pixel, and would only flicker. */
  return [matte(cloth, sag(body)), ...(fine ? lines.map((line) => matte(seams, sag(line))) : [])];
};

const floorCushion: GoodsMaker = (fine, [cloth = T.brick, piping = T.cream]) => [
  ...lying(fine, 0.52, 0.52, 0.24, cloth, piping, [0, 0, 0], 0),
  gloss(
    piping,
    turned(
      fine,
      [
        [0.022, 0],
        [0.02, 0.008, 0.004],
        [0, 0.011],
      ],
      { near: 14, far: 6 },
    ).translate(0, 0.212, 0),
  ),
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) =>
      matte(
        piping,
        turned(
          fine,
          [
            [0, 0],
            [0.012, 0.01, 0.006],
            [0.02, 0.05],
            [0, 0.05],
          ],
          { near: 8, far: 4 },
        )
          /* Hung from the corner of the seam, out and a little down. */
          .rotateX(1.85)
          .rotateY(Math.atan2(sx, sz))
          .translate(sx * 0.214, 0.1, sz * 0.214),
      ),
    ),
  ),
];

export const BEDDING = {
  'single-duvet': singleDuvet,
  'double-duvet': doubleDuvet,
  'duvet-cover': duvetCover,
  'fitted-sheet': fittedSheet,
  'pillow-pair': pillows,
  'pillow-good': goodPillow,
  'pillow-cases': pillowcases,
  'wool-blanket': woolBlanket,
  'mattress-topper': mattressTopper,
  'spare-bedding': spareBedding,
  'sleep-mask': mask('fiveMore'),
  'hot-bottle': hotBottle,
  'bean-bag': beanBag,
  'floor-cushion-big': floorCushion,
} as const;
