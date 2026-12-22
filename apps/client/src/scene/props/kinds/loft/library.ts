/**
 * The library: a wall of joinery with a cupboard under every bay, a brass
 * rail and a ladder. Read from the south end (the end the resting camera
 * sees) each bay is somebody: Bill-Payer's files with every label straight,
 * the Boss's cups, then the novels everybody shares.
 */

import type { InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, lathe, tube, type Part } from '../../shapes.tsx';
import { C, GLOSS, leaf, stock, TIMBER } from './kit.ts';

const SHELF = { board: 0.032, base: 0.56, bays: 5, rail: 2.3 } as const;
const NOVELS = [
  C.rust,
  C.velvet,
  C.ochre,
  C.cream,
  C.plum,
  C.back,
  '#8a6a4a',
  '#31445c',
  '#a9553c',
  '#c9b48c',
];

/** Books standing from `x0` until `x1`, some leaning, one in three with a gilt band. */
function books(next: () => number, x0: number, x1: number, y: number, tall: number): Part[] {
  const parts: Part[] = [];
  let x = x0;
  while (x < x1) {
    const wide = 0.02 + next() * 0.032;
    if (x + wide > x1) break;
    const h = tall * (0.62 + next() * 0.34);
    const deep = 0.17 + next() * 0.06;
    const lean = next() > 0.93 ? 0.16 : 0;
    const face = 0.13 - next() * 0.02;
    parts.push(
      box(
        NOVELS[Math.floor(next() * NOVELS.length)] ?? C.rust,
        [x + wide / 2 + lean * 0.12, y + h / 2, face - deep / 2],
        [wide, h, deep],
        { turn: [0, 0, -lean] },
      ),
    );
    if (lean === 0 && next() > 0.66) {
      parts.push(
        box(C.gilt, [x + wide / 2, y + h * 0.78, face + 0.001], [wide * 0.96, 0.012, 0.002]),
      );
    }
    x += wide + 0.002 + lean * 0.3;
  }
  return parts;
}

function trophy(x: number, y: number, s: number): Part[] {
  const profile = (
    [
      [0.03, 0],
      [0.012, 0.02],
      [0.012, 0.07],
      [0.05, 0.11],
      [0.062, 0.19],
      [0.056, 0.19],
      [0.02, 0.11],
    ] as const
  ).map(([r, h]) => [r * s, h * s] as const);
  return [
    box(C.walnutDark, [x, y + 0.02 * s, 0.02], [0.1 * s, 0.04 * s, 0.1 * s]),
    lathe(C.gilt, [x, y + 0.04 * s, 0.02], profile, { ...GLOSS, sides: 14 }),
    ...[-1, 1].map((side) =>
      tube(
        C.gilt,
        [x, y + 0.04 * s, 0.02],
        [
          [side * 0.055 * s, 0.17 * s, 0],
          [side * 0.095 * s, 0.15 * s, 0],
          [side * 0.045 * s, 0.1 * s, 0],
        ],
        0.006 * s,
        GLOSS,
      ),
    ),
  ];
}

export function vase(colour: string, x: number, y: number, s: number, z = 0.02): Part {
  const profile = (
    [
      [0.001, 0],
      [0.04, 0.002],
      [0.062, 0.07],
      [0.05, 0.14],
      [0.022, 0.18],
      [0.03, 0.22],
      [0.02, 0.215],
    ] as const
  ).map(([r, h]) => [r * s, h * s] as const);
  return lathe(colour, [x, y, z], profile, { ...GLOSS, sides: 16 });
}

/** A trailing plant: stems that fall over the shelf's edge, a leaf at every joint. */
function trailing(x: number, y: number, seed: number): Part[] {
  const next = stock(seed);
  const parts: Part[] = [
    lathe(
      C.cream,
      [x, y, 0.04],
      [
        [0.001, 0],
        [0.05, 0.002],
        [0.066, 0.1],
        [0.056, 0.1],
      ],
      { sides: 14 },
    ),
  ];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 1.2 - 0.3;
    const fall = 0.12 + next() * 0.34;
    for (let k = 0; k < 6; k += 1) {
      const t = k / 5;
      const out = 0.05 + 0.1 * t;
      parts.push(
        leaf(
          next() > 0.5 ? C.leaf : C.leafDark,
          [
            x + Math.cos(a) * out,
            y + 0.13 + 0.05 * Math.sin(t * 2.4) - fall * t * t,
            0.05 + Math.abs(Math.sin(a)) * out,
          ],
          0.075,
          [0.5 + t, a + next(), 0.4 * next()],
        ),
      );
    }
  }
  return parts;
}

/** Bill-Payer: box files in a row, every label at one height. */
function boxFiles(left: number, right: number, y: number): Part[] {
  const parts: Part[] = [];
  for (let k = 0, x = left + 0.055; x < right - 0.05; k += 1, x += 0.098) {
    parts.push(
      box(k % 4 === 3 ? C.back : C.file, [x, y + 0.15, 0.02], [0.09, 0.3, 0.23]),
      box(C.paper, [x, y + 0.18, 0.137], [0.056, 0.1, 0.003]),
    );
  }
  return parts;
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
      ball(C.brass, [mid + s * 0.035, 0.36, front + 0.018], 0.014, GLOSS),
    ];
  });
}

/** What stands on one shelf of one bay. */
function shelfful(bay: number, level: number, left: number, right: number, y: number): Part[] {
  const mid = (left + right) / 2;
  const next = stock(bay * 17 + level * 5 + 3);
  if (bay === 2 && level > 0) return boxFiles(left, right, y);
  if (bay === 3 && (level === 2 || level === 3)) {
    return [
      ...trophy(left + 0.13, y, 1),
      ...trophy(mid, y, level === 2 ? 1.6 : 1.35),
      ...trophy(right - 0.13, y, 1.1),
    ];
  }
  if ((bay + level) % 5 === 3) {
    return [
      ...trailing(left + 0.16, y, bay * 9 + level),
      ...books(next, mid, right - 0.02, y, 0.37),
    ];
  }
  if ((bay * 2 + level) % 7 === 5) {
    return [
      vase(C.glaze, left + 0.14, y, 1.2),
      vase(C.rust, left + 0.32, y, 0.85),
      ...books(next, mid + 0.05, right, y, 0.37),
    ];
  }
  const end = left + (right - left) * (0.62 + next() * 0.38);
  const parts = books(next, left + 0.01, end, y, 0.39);
  if (right - end > 0.2) {
    /* A few lying flat where the row runs out. */
    for (let k = 0; k < 3; k += 1) {
      parts.push(
        box(
          NOVELS[(bay + k * 3 + level) % NOVELS.length] ?? C.rust,
          [end + 0.12, y + 0.018 + k * 0.034, 0.01],
          [0.17 - k * 0.02, 0.032, 0.22],
        ),
      );
    }
  }
  return parts;
}

export function library(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const { board: b, base, bays, rail } = SHELF;
  const bay = w / bays;
  const levels = [base + 0.024, 1.03, 1.47, 1.91, 2.35];
  const parts: Part[] = [
    box(C.back, [0, h / 2, -d / 2 + 0.01], [w, h, 0.02]),
    box(C.walnutDark, [0, 0.04, -0.02], [w - 0.02, 0.08, d - 0.05], TIMBER),
    box(C.walnut, [0, base, 0.02], [w + 0.03, 0.045, d + 0.05], TIMBER),
    box(C.walnut, [0, h - 0.05, 0.015], [w + 0.05, 0.1, d + 0.04], TIMBER),
  ];
  for (let i = 0; i <= bays; i += 1) {
    const x = Math.max(-w / 2 + b / 2, Math.min(w / 2 - b / 2, -w / 2 + i * bay));
    parts.push(box(C.walnut, [x, h / 2, 0], [b, h, d], TIMBER));
  }
  for (const y of levels.slice(1)) {
    parts.push(box(C.walnut, [0, y - b / 2, -0.01], [w - b, b, d - 0.03], TIMBER));
  }
  for (let i = 0; i < bays; i += 1) {
    const left = -w / 2 + i * bay + b;
    const right = left + bay - b * 2;
    parts.push(...cupboard(left, right, d / 2));
    levels.forEach((y, level) => parts.push(...shelfful(i, level, left, right, y)));
  }
  parts.push(
    cylinder(C.brass, [0, rail, d / 2 + 0.06], [0.012, 0.012, w], {
      ...GLOSS,
      turn: [0, 0, Math.PI / 2],
    }),
    ...ladder(-w / 2 + 1.38, d / 2 + 0.06, rail),
  );
  return parts;
}

/** A timber ladder leaning on the rail, its feet a stride out from the shelves. */
function ladder(x: number, z: number, rail: number): Part[] {
  const lean = 0.15;
  const tall = rail + 0.1;
  const middle = z + (tall / 2) * lean;
  return [
    ...[-1, 1].map((s) =>
      box(C.oak, [x + s * 0.19, tall / 2, middle], [0.032, tall, 0.06], {
        ...TIMBER,
        turn: [-lean, 0, 0],
      }),
    ),
    ...Array.from({ length: 7 }, (_, k) => {
      const y = (k + 1) * 0.3;
      return box(C.oak, [x, y, middle - (y - tall / 2) * lean], [0.36, 0.026, 0.085], TIMBER);
    }),
  ];
}
