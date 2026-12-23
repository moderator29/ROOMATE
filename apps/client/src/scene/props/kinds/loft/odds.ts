/**
 * The odd things on the shelves, each of them somebody's: Bill-Payer's piggy
 * bank and hourglass, Boss Lady's mirror ball, the Freeloader's traffic cone
 * and a noodle pail he will come back for, the Boss's cups. Every one stands
 * at `x` on a shelf whose board is at `y`.
 */

import { ball, box, cylinder, lathe, soft, tube, type Part, type Vec3 } from '../../shapes.tsx';
import { C, GLOSS, leaf, stock } from './kit.ts';

export type Odd = (x: number, y: number) => Part[];

const scaled = (
  profile: readonly (readonly [number, number])[],
  s: number,
): readonly (readonly [number, number])[] => profile.map(([r, h]) => [r * s, h * s] as const);

const CUP = [
  [0.03, 0],
  [0.012, 0.02],
  [0.012, 0.07],
  [0.05, 0.11],
  [0.062, 0.19],
  [0.056, 0.19],
  [0.02, 0.11],
] as const;

const URN = [
  [0.001, 0],
  [0.04, 0.002],
  [0.062, 0.07],
  [0.05, 0.14],
  [0.022, 0.18],
  [0.03, 0.22],
  [0.02, 0.215],
] as const;

export const vase = (colour: string, x: number, y: number, s: number, z = 0.02): Part =>
  lathe(colour, [x, y, z], scaled(URN, s), { ...GLOSS, sides: 14 });

/** A cup on a plinth. */
export const cup =
  (s: number): Odd =>
  (x, y) => [
    box(C.walnutDark, [x, y + 0.02 * s, 0.02], [0.1 * s, 0.04 * s, 0.1 * s]),
    lathe(C.gilt, [x, y + 0.04 * s, 0.02], scaled(CUP, s), { ...GLOSS, sides: 12 }),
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
        { ...GLOSS, sides: 4 },
      ),
    ),
  ];

export const globe: Odd = (x, y) => [
  cylinder(C.walnutDark, [x, y + 0.012, 0.02], [0.05, 0.06, 0.024]),
  cylinder(C.brass, [x, y + 0.05, 0.02], [0.008, 0.008, 0.06], GLOSS),
  lathe(
    '#3f6d84',
    [x, y + 0.075, 0.02],
    [
      [0.001, 0],
      [0.055, 0.022],
      [0.085, 0.085],
      [0.055, 0.148],
      [0.001, 0.17],
    ],
    { ...GLOSS, sides: 14 },
  ),
  soft('#a98f56', [x + 0.03, y + 0.18, 0.082], [0.06, 0.05, 0.02], 0.009, {
    turn: [-0.2, 0.3, 0.4],
  }),
  soft('#a98f56', [x - 0.035, y + 0.13, 0.085], [0.045, 0.06, 0.016], 0.007, {
    turn: [0.3, -0.35, 0],
  }),
];

export const piggyBank: Odd = (x, y) => [
  soft('#d98f8a', [x, y + 0.085, 0.02], [0.17, 0.11, 0.11], 0.05, { ...GLOSS, smooth: true }),
  cylinder('#c87a76', [x + 0.09, y + 0.085, 0.02], [0.022, 0.024, 0.03], {
    ...GLOSS,
    turn: [0, 0, Math.PI / 2],
  }),
  ...(
    [
      [-0.05, -0.03],
      [-0.05, 0.03],
      [0.05, -0.03],
      [0.05, 0.03],
    ] as const
  ).map(([dx, dz]) =>
    cylinder('#c87a76', [x + dx, y + 0.018, 0.02 + dz], [0.014, 0.014, 0.036], GLOSS),
  ),
  soft('#c87a76', [x + 0.05, y + 0.15, 0.055], [0.03, 0.035, 0.012], 0.005, {
    turn: [0.3, 0, -0.3],
  }),
];

/** Boss Lady's: it was in a club, and now it is not. */
export const mirrorBall: Odd = (x, y) => {
  const parts: Part[] = [cylinder(C.iron, [x, y + 0.01, 0.02], [0.05, 0.055, 0.02])];
  const next = stock(77);
  for (let j = 0; j < 7; j += 1) {
    const phi = ((j + 0.5) / 7) * Math.PI;
    const ring = Math.sin(phi) * 0.095;
    const count = Math.max(4, Math.round(ring * 90));
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      if (Math.sin(a) < -0.3) continue;
      const lit = next();
      parts.push(
        box(
          lit > 0.7 ? '#f4efe2' : lit > 0.35 ? '#a9b3b8' : '#5f6a72',
          [x + Math.cos(a) * ring, y + 0.115 + Math.cos(phi) * 0.095, 0.02 + Math.sin(a) * ring],
          [0.034, 0.034, 0.006],
          { ...GLOSS, turn: [phi - Math.PI / 2, Math.PI / 2 - a, 0] },
        ),
      );
    }
  }
  return parts;
};

/** The Freeloader's. Nobody asked. */
export const trafficCone: Odd = (x, y) => [
  soft('#d4531f', [x, y + 0.012, 0.02], [0.2, 0.024, 0.2], 0.01),
  lathe(
    '#e0602a',
    [x, y + 0.02, 0.02],
    [
      [0.078, 0],
      [0.052, 0.1],
      [0.034, 0.18],
      [0.018, 0.25],
      [0.001, 0.252],
    ],
    { sides: 14 },
  ),
  lathe(
    '#f3efe4',
    [x, y + 0.12, 0.02],
    [
      [0.056, 0],
      [0.043, 0.055],
    ],
    { sides: 14 },
  ),
];

export const duck: Odd = (x, y) => [
  soft('#e7b22f', [x, y + 0.045, 0.02], [0.12, 0.08, 0.09], 0.038, { ...GLOSS, smooth: true }),
  ball('#e7b22f', [x + 0.03, y + 0.115, 0.02], 0.042, GLOSS),
  soft('#d9702a', [x + 0.078, y + 0.108, 0.02], [0.035, 0.014, 0.034], 0.006, GLOSS),
  ball(C.soot, [x + 0.052, y + 0.128, 0.05], 0.007),
];

export const radio: Odd = (x, y) => [
  soft(C.walnut, [x, y + 0.085, 0.01], [0.27, 0.17, 0.11], 0.03, { smooth: true }),
  box('#c9b48c', [x - 0.045, y + 0.085, 0.067], [0.14, 0.12, 0.004]),
  cylinder(C.brass, [x + 0.085, y + 0.12, 0.07], [0.022, 0.022, 0.014], {
    ...GLOSS,
    turn: [Math.PI / 2, 0, 0],
  }),
  cylinder(C.brass, [x + 0.085, y + 0.06, 0.07], [0.014, 0.014, 0.014], {
    ...GLOSS,
    turn: [Math.PI / 2, 0, 0],
  }),
  tube(
    C.iron,
    [x + 0.11, y + 0.16, -0.02],
    [
      [0, 0, 0],
      [0.03, 0.09, 0],
      [0.07, 0.19, 0],
    ],
    0.003,
    { sides: 4 },
  ),
];

/** Sand for the length of a shower. Bill-Payer's rule, and nobody keeps it. */
export const hourglass: Odd = (x, y) => [
  ...[0.01, 0.2].map((h) => cylinder(C.brass, [x, y + h, 0.02], [0.045, 0.045, 0.016], GLOSS)),
  lathe(
    '#dcd3b8',
    [x, y + 0.018, 0.02],
    [
      [0.034, 0],
      [0.032, 0.05],
      [0.006, 0.09],
      [0.03, 0.13],
      [0.034, 0.175],
    ],
    { ...GLOSS, sides: 12 },
  ),
  ...[-1, 1].map((s) =>
    cylinder(C.brass, [x + s * 0.04, y + 0.105, 0.02], [0.004, 0.004, 0.18], GLOSS),
  ),
];

/** A photograph stood on its strut. */
export const photo =
  (colour: string, tall: boolean): Odd =>
  (x, y) => {
    const size: Vec3 = tall ? [0.14, 0.19, 0.014] : [0.21, 0.15, 0.014];
    const turn: Vec3 = [-0.16, tall ? 0.2 : -0.18, 0];
    const at: Vec3 = [x, y + size[1] / 2, 0.05];
    return [
      box(C.brass, at, size, { ...GLOSS, turn }),
      box(C.paper, [at[0], at[1], at[2] + 0.008], [size[0] - 0.024, size[1] - 0.024, 0.004], {
        turn,
      }),
      box(colour, [at[0], at[1] - 0.006, at[2] + 0.011], [size[0] - 0.06, size[1] - 0.062, 0.003], {
        turn,
      }),
    ];
  };

/** A noodle pail, empty, with the chopsticks still in it. */
export const pail: Odd = (x, y) => [
  lathe(
    C.paper,
    [x, y, 0.03],
    [
      [0.001, 0.002],
      [0.052, 0.002],
      [0.07, 0.12],
      [0.064, 0.12],
    ],
    { sides: 4, turn: [0, Math.PI / 4, 0] },
  ),
  box(C.rust, [x, y + 0.06, 0.085], [0.045, 0.045, 0.004], { turn: [0.14, 0, 0] }),
  ...[-1, 1].map((s) =>
    cylinder('#b98b55', [x + s * 0.012, y + 0.14, 0.03], [0.003, 0.003, 0.2], {
      turn: [0.2, 0, s * 0.25 + 0.2],
    }),
  ),
];

/** A plant that hangs from its pot: long stems, a leaf at every joint. `spread` is all round, or the front only. */
export function trailing(
  at: Vec3,
  seed: number,
  form: { readonly pot: number; readonly fall: number; readonly round: boolean },
): Part[] {
  const next = stock(seed);
  const { pot, fall, round } = form;
  const parts: Part[] = [
    lathe(
      C.cream,
      at,
      [
        [0.001, 0],
        [pot * 0.75, 0.002],
        [pot, pot * 1.5],
        [pot * 0.86, pot * 1.5],
      ],
      { sides: 14 },
    ),
  ];
  const stems = 8;
  for (let i = 0; i < stems; i += 1) {
    const a = round ? (i / stems) * Math.PI * 2 : (i / (stems - 1)) * Math.PI;
    const drop = fall * (0.4 + next() * 0.6);
    const reach = pot * (1.15 + next() * 0.7);
    const joints = Math.max(5, Math.round(drop / 0.05));
    for (let k = 0; k <= joints; k += 1) {
      const t = k / joints;
      const out = reach * Math.min(1, 0.35 + t * 2.4);
      parts.push(
        leaf(
          next() > 0.5 ? C.leaf : C.leafDark,
          [
            at[0] + Math.cos(a) * out + (next() - 0.5) * 0.02,
            at[1] + pot * 1.7 + 0.04 * Math.sin(Math.min(1, t * 3) * Math.PI) - drop * t ** 1.4,
            at[2] + Math.sin(a) * out,
          ],
          0.055 + next() * 0.03,
          [0.6 + t * 0.7, -a + (k % 2) * 1.5, 0.3 * next()],
        ),
      );
    }
  }
  return parts;
}
