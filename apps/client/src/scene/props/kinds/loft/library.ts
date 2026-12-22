/**
 * The library: a wall of joinery, floor to gallery and again from the
 * gallery up, and the gallery itself.
 *
 * No two shelves are stocked alike. A shelf is a short list of what is on
 * it, left to right: a run of books of one temper or another, files, or one
 * of the household's odd things (`odds.ts`), with gaps where something has
 * been taken down and not put back.
 */

import type { InteriorObjectDef } from '@roomate/content';
import { box, cylinder, tube, type Part } from '../../shapes.tsx';
import { book, C, GLOSS, stock, TIMBER, bead } from './kit.ts';
import {
  cup,
  duck,
  globe,
  hourglass,
  mirrorBall,
  pail,
  photo,
  piggyBank,
  radio,
  trafficCone,
  trailing,
  vase,
  type Odd,
} from './odds.ts';

const SHELF = { board: 0.034, base: 0.56, rise: 0.44, bays: 5 } as const;
/** Bindings: mostly quiet cloth, with a bold one every so often. */
const QUIET = [
  '#7c5a44',
  '#5d6b62',
  '#8f7a58',
  '#4b4a52',
  '#a08a68',
  '#5b4038',
  '#6d7a80',
  '#c8b893',
];
const BOLD = [C.rust, C.velvet, C.ochre, C.plum];

interface Run {
  /** Metres of shelf. */
  readonly wide: number;
  /** Tallest book, as a share of the gap to the next board. */
  readonly tall: number;
  readonly kind: 'novels' | 'files' | 'flat' | 'gap';
}
type Stand = Run | { readonly odd: Odd; readonly wide: number };

const novels = (wide: number, tall = 0.86): Run => ({ kind: 'novels', wide, tall });
const files = (wide: number): Run => ({ kind: 'files', wide, tall: 0.8 });
const flat = (wide: number): Run => ({ kind: 'flat', wide, tall: 0 });
const gap = (wide: number): Run => ({ kind: 'gap', wide, tall: 0 });
const one = (odd: Odd, wide: number): Stand => ({ odd, wide });
const plant =
  (seed: number, fall: number): Odd =>
  (x, y) =>
    trailing([x, y, 0.05], seed, { pot: 0.06, fall, round: false });
const urns: Odd = (x, y) => [
  vase(C.glaze, x - 0.06, y, 1.25),
  vase('#c9b48c', x + 0.1, y, 0.8, 0.05),
];

/** What is where: `[bay][shelf]`, the south bay first, the bottom shelf first. */
const LOWER: readonly (readonly (readonly Stand[])[])[] = [
  [
    [novels(0.8)],
    [novels(0.4, 0.7), flat(0.2), one(radio, 0.3)],
    [one(urns, 0.32), novels(0.5)],
    [novels(0.62, 0.78), gap(0.1)],
  ],
  [
    [novels(0.5), flat(0.24)],
    [one(plant(3, 0.36), 0.2), novels(0.5, 0.92)],
    [novels(0.36, 0.66), one(duck, 0.2), novels(0.3)],
    [one(photo('#8a6a4a', false), 0.26), novels(0.56, 0.74)],
  ],
  [
    [novels(0.3), one(piggyBank, 0.26), novels(0.3, 0.7)],
    [files(0.56), gap(0.1), one(hourglass, 0.14)],
    [files(0.3), novels(0.5, 0.72)],
    [novels(0.86, 0.9)],
  ],
  [
    [novels(0.86, 0.78)],
    [one(cup(1.55), 0.3), one(photo('#6d5a80', true), 0.2), one(cup(0.85), 0.16)],
    [novels(0.34), one(trafficCone, 0.28), flat(0.22)],
    [one(plant(8, 0.4), 0.22), novels(0.58, 0.8)],
  ],
  [
    [flat(0.22), novels(0.6)],
    [novels(0.62, 0.68), one(pail, 0.18)],
    [one(globe, 0.24), novels(0.58, 0.88)],
    [novels(0.4), one(mirrorBall, 0.26), novels(0.16, 0.7)],
  ],
];

const UPPER: readonly (readonly (readonly Stand[])[])[] = [
  [[novels(0.84)], [novels(0.5), one(urns, 0.32)], [flat(0.24), novels(0.5, 0.7)], [novels(0.7)]],
  [
    [novels(0.4), one(cup(1.2), 0.24)],
    [novels(0.86, 0.75)],
    [one(globe, 0.26), novels(0.5)],
    [novels(0.86, 0.6)],
  ],
  [
    [one(plant(14, 0.3), 0.22), novels(0.6)],
    [novels(0.42, 0.9), flat(0.22)],
    [novels(0.86, 0.7)],
    [gap(0.2), novels(0.5)],
  ],
  [
    [novels(0.86, 0.82)],
    [one(photo('#4f6b62', true), 0.2), novels(0.56)],
    [novels(0.4), one(radio, 0.32)],
    [novels(0.8, 0.7)],
  ],
  [
    [novels(0.3), one(duck, 0.18), novels(0.3)],
    [novels(0.84, 0.86)],
    [novels(0.5, 0.7), one(cup(1), 0.2)],
    [flat(0.24), novels(0.46)],
  ],
];

function novelsIn(
  next: () => number,
  x0: number,
  x1: number,
  y: number,
  tall: number,
  thick: number,
): Part[] {
  const parts: Part[] = [];
  /* A run keeps to a couple of bindings, the way sets and habits do. */
  const cloths = [0, 1, 2].map(() => QUIET[Math.floor(next() * QUIET.length)] ?? C.oak);
  let x = x0;
  let volume = 0;
  while (x < x1 - 0.02) {
    /* A set of two to four in one binding and one height, then something else. */
    if (volume <= 0) volume = next() > 0.6 ? 2 + Math.floor(next() * 3) : 1;
    volume -= 1;
    const wide = (0.022 + next() * 0.034) * thick;
    if (x + wide > x1) break;
    const h = tall * (0.58 + next() * 0.42);
    const deep = 0.16 + next() * 0.07;
    const last = x + wide + 0.09 > x1;
    const lean = last || next() > 0.9 ? 0.1 + next() * 0.16 : 0;
    const colour =
      next() > 0.82
        ? (BOLD[Math.floor(next() * BOLD.length)] ?? C.rust)
        : (cloths[volume % 3] ?? C.oak);
    const face = 0.13 - next() * 0.035;
    parts.push(
      book(
        colour,
        [x + wide / 2 + (lean * h) / 2, y + h / 2, face - deep / 2],
        [wide, h, deep],
        -lean,
      ),
    );
    if (lean === 0 && next() > 0.72) {
      parts.push(box(C.gilt, [x + wide / 2, y + h * 0.8, face], [wide * 0.9, 0.01, 0.003]));
    }
    x += wide + 0.0025 + lean * h * 0.9;
  }
  return parts;
}

/** Bill-Payer's files: two heights, three greys, and one pulled out to be read again. */
function filesIn(next: () => number, x0: number, x1: number, y: number): Part[] {
  const parts: Part[] = [];
  let x = x0;
  let k = 0;
  while (x + 0.07 < x1) {
    const wide = 0.055 + next() * 0.045;
    const h = next() > 0.35 ? 0.31 : 0.26;
    const out = k === 3 ? 0.05 : 0;
    const colour = [C.file, '#4d5a63', '#74807f'][Math.floor(next() * 3)] ?? C.file;
    parts.push(
      book(colour, [x + wide / 2, y + h / 2, 0.02 + out], [wide - 0.004, h, 0.22], 0),
      box(C.paper, [x + wide / 2, y + h * 0.62, 0.132 + out], [wide * 0.6, 0.075, 0.003]),
    );
    x += wide;
    k += 1;
  }
  return parts;
}

/** A few lying down, the top one crooked. */
function pileIn(next: () => number, x0: number, x1: number, y: number): Part[] {
  const mid = (x0 + x1) / 2;
  const parts: Part[] = [];
  let up = y;
  const count = 2 + Math.floor(next() * 3);
  for (let i = 0; i < count; i += 1) {
    const thick = 0.024 + next() * 0.026;
    const colour =
      i === count - 1
        ? (BOLD[Math.floor(next() * 4)] ?? C.rust)
        : (QUIET[Math.floor(next() * 8)] ?? C.oak);
    parts.push(
      box(colour, [mid, up + thick / 2, 0.02], [0.18 - i * 0.012, thick, 0.22], {
        turn: [0, (next() - 0.5) * 0.4, 0],
      }),
    );
    up += thick;
  }
  return parts;
}

function shelfful(
  stands: readonly Stand[],
  left: number,
  y: number,
  room: number,
  seed: number,
  far: boolean,
): Part[] {
  const next = stock(seed);
  let x = left + 0.008 + next() * 0.03;
  return stands.flatMap((stand) => {
    const from = x;
    x += stand.wide;
    if ('odd' in stand) return stand.odd(from + stand.wide / 2, y);
    if (stand.kind === 'novels')
      return novelsIn(next, from, x, y, room * stand.tall, far ? 1.5 : 1.1);
    if (stand.kind === 'files') return filesIn(next, from, x, y);
    if (stand.kind === 'flat') return pileIn(next, from, x, y);
    return [];
  });
}

/** Two framed doors under a bay, a brass knob on each. */
function cupboard(left: number, right: number, front: number): Part[] {
  const mid = (left + right) / 2;
  return [-1, 1].flatMap((s) => {
    const x = mid + (s * (right - left)) / 4;
    const wide = (right - left) / 2 - 0.008;
    return [
      box(C.walnut, [x, 0.31, front - 0.012], [wide, 0.42, 0.022], TIMBER),
      box(C.walnutDark, [x, 0.31, front + 0.001], [wide - 0.11, 0.31, 0.006], TIMBER),
      bead(C.brass, [mid + s * 0.035, 0.36, front + 0.018], 0.014, GLOSS),
    ];
  });
}

export function library(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const { board: b, rise, bays } = SHELF;
  const upper = (o.elevation ?? 0) > 1;
  const base = upper ? 0.05 : SHELF.base;
  const stocked = upper ? UPPER : LOWER;
  const bay = w / bays;
  const parts: Part[] = [
    box(C.back, [0, h / 2, -d / 2 + 0.01], [w, h, 0.02]),
    box(C.walnutDark, [0, base / 2, -0.02], [w - 0.02, base, d - 0.07], TIMBER),
    box(C.walnut, [0, base, 0.02], [w + 0.03, 0.045, d + 0.05], TIMBER),
    box(C.walnut, [0, h - 0.05, 0.015], [w + 0.05, 0.1, d + 0.04], TIMBER),
  ];
  for (let i = 0; i <= bays; i += 1) {
    const x = Math.max(-w / 2 + b / 2, Math.min(w / 2 - b / 2, -w / 2 + i * bay));
    parts.push(box(C.walnut, [x, h / 2, 0], [b, h, d], TIMBER));
  }
  const boards = Array.from({ length: 5 }, (_, i) => base + 0.024 + i * rise).filter(
    (y) => y < h - 0.3,
  );
  for (const y of boards.slice(1)) {
    parts.push(box(C.walnut, [0, y - b / 2, -0.01], [w - b, b, d - 0.03], TIMBER));
  }
  for (let i = 0; i < bays; i += 1) {
    const left = -w / 2 + i * bay + b;
    if (!upper) parts.push(...cupboard(left, left + bay - b * 2, d / 2));
    boards.forEach((y, level) => {
      parts.push(
        ...shelfful(
          stocked[i]?.[level] ?? [],
          left,
          y,
          rise - b,
          i * 31 + level * 7 + (upper ? 400 : 3),
          upper,
        ),
      );
    });
  }
  if (!upper) parts.push(...ladder(-w / 2 + 1.05, d / 2 + 0.04, h - 0.12));
  return parts;
}

/** The rung that is on order, counting from the floor. Its note is `loft/ladder-note`. */
const MISSING_RUNG = 4;

/** A timber ladder leaning on the shelves, its feet a stride out and one rung short. */
function ladder(x: number, z: number, tall: number): Part[] {
  const lean = 0.17;
  const middle = z + (tall / 2) * lean;
  return [
    ...[-1, 1].map((s) =>
      box(C.oak, [x + s * 0.19, tall / 2, middle], [0.032, tall, 0.06], {
        ...TIMBER,
        turn: [-lean, 0, 0],
      }),
    ),
    ...Array.from({ length: 7 }, (_, k) => k + 1).flatMap((rung) => {
      const y = rung * 0.3;
      if (rung === MISSING_RUNG) return [];
      return box(C.oak, [x, y, middle - (y - tall / 2) * lean], [0.36, 0.026, 0.085], TIMBER);
    }),
  ];
}

/**
 * The gallery: oak planks on timber joists, a steel edge, slim iron posts
 * and a rail a raccoon can lean on, with the long plants hung over it. Its
 * elevation is the walking surface. Seen, not yet walked: the home's plan
 * has one floor.
 */
export function gallery(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, elevation: deck = 0 } = o;
  const front = d / 2;
  const top = 0.86;
  const parts: Part[] = [
    box(C.oak, [0, -0.025, 0], [w, 0.05, d], TIMBER),
    box(C.iron, [0, -0.09, front - 0.03], [w, 0.18, 0.06]),
    box(C.iron, [w / 2 - 0.03, -0.09, 0], [0.06, 0.18, d]),
    box(C.iron, [-w / 2 + 0.03, -0.09, 0], [0.06, 0.18, d]),
    /* The rail, in timber where a paw goes, and a lower bar. */
    box(C.walnut, [0, top, front - 0.03], [w, 0.045, 0.075], TIMBER),
    box(C.iron, [0, 0.1, front - 0.03], [w, 0.018, 0.018]),
    box(C.walnut, [-w / 2 + 0.03, top, 0], [0.075, 0.045, d], TIMBER),
  ];
  const joists = Math.round(w / 0.6);
  for (let i = 1; i < joists; i += 1) {
    parts.push(
      box(C.walnutDark, [-w / 2 + (i * w) / joists, -0.11, 0], [0.07, 0.12, d - 0.08], TIMBER),
    );
  }
  const bars = Math.round(w / 0.13);
  for (let i = 0; i <= bars; i += 1) {
    const post = i % 11 === 0;
    const size = post ? 0.034 : 0.013;
    parts.push(
      box(
        C.iron,
        [-w / 2 + 0.02 + (i * (w - 0.04)) / bars, top / 2, front - 0.03],
        [size, top, size],
      ),
    );
  }
  for (const x of [-w / 2 + 0.06, -0.02, w / 2 - 0.06]) {
    parts.push(cylinder(C.iron, [x, -deck / 2 - 0.09, front - 0.09], [0.038, 0.038, deck - 0.18]));
  }
  for (const [x, seed, fall] of [
    [w / 2 - 1.05, 21, 0.75],
    [w / 2 - 2.9, 35, 0.95],
    [-w / 2 + 1.3, 48, 0.6],
  ] as const) {
    parts.push(...trailing([x, 0, front - 0.18], seed, { pot: 0.1, fall, round: false }));
  }
  /* A string of bulbs along the edge, sagging between its hooks. */
  const hooks = 5;
  for (let i = 0; i < hooks; i += 1) {
    const x0 = -w / 2 + (i * w) / hooks;
    const x1 = x0 + w / hooks;
    const sag = 0.13;
    const at = (t: number) =>
      [x0 + (x1 - x0) * t, -0.2 - sag * 4 * t * (1 - t), front + 0.012] as const;
    parts.push(
      tube(C.iron, [0, 0, 0], [at(0), at(0.25), at(0.5), at(0.75), at(1)], 0.004, { sides: 3 }),
    );
    for (const t of [0.12, 0.37, 0.62, 0.87]) {
      const [x, y, z] = at(t);
      parts.push(bead('#ffd48a', [x, y - 0.035, z], 0.022, { surface: 'glow' }));
    }
  }
  return parts;
}
