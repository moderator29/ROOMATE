/**
 * The fire: a brick breast with an iron grate and burning logs, an old beam
 * for a mantel with the household's clutter on it, and the Boss's portrait,
 * hung by the Boss, not quite level.
 */

import type { InteriorObjectDef } from '@roomate/content';
import {
  ball,
  box,
  cylinder,
  lathe,
  soft,
  tube,
  type Part,
  type PartExtra,
  type Vec3,
} from '../../shapes.tsx';
import { C, GLOSS, stock, TIMBER } from './kit.ts';
import { vase } from './library.ts';

/** The portrait inside its frame: middle height, width, height, and how far off level. */
export const PORTRAIT = { y: 1.86, width: 0.62, height: 0.775, tilt: -0.045 } as const;

const OPEN = { w: 0.86, h: 0.66 } as const;
const MANTEL = 1.02;
const FLAMES = ['#ff6a14', '#ffa02e', '#ffe08a'] as const;

const flame = (x: number, z: number, s: number, colour: string): Part =>
  lathe(
    colour,
    [x, 0.17, z],
    [
      [0.001, 0],
      [0.036 * s, 0.05 * s],
      [0.031 * s, 0.11 * s],
      [0.012 * s, 0.2 * s],
      [0.001, 0.28 * s],
    ],
    { sides: 7, scale: [1, 1, 0.45], surface: 'flame' },
  );

/** Logs on an iron grate, and three depths of flame. */
function burning(front: number): Part[] {
  const parts: Part[] = [];
  for (let i = 0; i < 6; i += 1) {
    parts.push(box(C.iron, [-0.25 + i * 0.1, 0.13, front - 0.13], [0.016, 0.02, 0.24]));
  }
  for (const [x, y, z, turn] of [
    [-0.1, 0.17, -0.09, 0.2],
    [0.12, 0.175, -0.13, -0.25],
    [0.01, 0.24, -0.11, 0.06],
  ] as const) {
    parts.push(
      cylinder('#5a4030', [x, y, front + z], [0.04, 0.045, 0.42], {
        ...TIMBER,
        turn: [0, turn, Math.PI / 2],
      }),
    );
  }
  /* The embers under them. */
  for (let i = 0; i < 7; i += 1) {
    parts.push(
      ball('#ff5a10', [-0.24 + i * 0.08, 0.1, front - 0.12 + (i % 2) * 0.05], 0.026, {
        surface: 'flame',
        scale: [1, 0.6, 1],
      }),
    );
  }
  for (const [x, s, depth] of [
    [-0.18, 0.9, 0],
    [-0.09, 1.35, 0],
    [0, 1.6, 0],
    [0.1, 1.25, 0],
    [0.2, 0.8, 0],
    [-0.06, 1, 1],
    [0.04, 1.2, 1],
    [0.12, 0.75, 1],
    [0, 0.7, 2],
  ] as const) {
    parts.push(flame(x, front - 0.13 + depth * 0.022, s, FLAMES[depth]));
  }
  return parts;
}

/** Candles burnt to three heights, a clock, dried stems, and the post nobody opens. */
function clutter(front: number): Part[] {
  const top = MANTEL + 0.065;
  const parts: Part[] = [];
  for (const [x, tall] of [
    [-0.78, 0.2],
    [-0.68, 0.13],
    [-0.6, 0.17],
  ] as const) {
    parts.push(
      cylinder(C.brass, [x, top + 0.008, front + 0.06], [0.034, 0.038, 0.016], GLOSS),
      cylinder(C.cream, [x, top + 0.016 + tall / 2, front + 0.06], [0.02, 0.022, tall]),
      lathe(
        FLAMES[2],
        [x, top + 0.02 + tall, front + 0.06],
        [
          [0.001, 0],
          [0.007, 0.012],
          [0.001, 0.04],
        ],
        { sides: 5, surface: 'flame' },
      ),
    );
  }
  parts.push(
    soft(C.walnutDark, [0.56, top + 0.08, front + 0.04], [0.2, 0.16, 0.08], 0.03, TIMBER),
    cylinder(C.paper, [0.56, top + 0.085, front + 0.083], [0.055, 0.055, 0.004], {
      turn: [Math.PI / 2, 0, 0],
    }),
    box(C.iron, [0.56, top + 0.1, front + 0.087], [0.005, 0.035, 0.003]),
    box(C.iron, [0.572, top + 0.085, front + 0.087], [0.026, 0.005, 0.003]),
    vase(C.glaze, 0.82, top, 1.1, front + 0.04),
    /* The rent, and the rent again in red. */
    box(C.paper, [-0.42, top + 0.055, front + 0.02], [0.17, 0.11, 0.003], {
      turn: [-0.2, 0.1, 0.02],
    }),
    box('#d05a43', [-0.36, top + 0.055, front + 0.036], [0.17, 0.11, 0.003], {
      turn: [-0.24, -0.06, -0.05],
    }),
  );
  const next = stock(7);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const rise = 0.24 + next() * 0.12;
    const wide = 0.06 + next() * 0.09;
    const tip: Vec3 = [Math.cos(a) * wide, rise, Math.sin(a) * 0.05];
    parts.push(
      tube(
        C.linen,
        [0.82, top + 0.2, front + 0.04],
        [[0, 0, 0], [tip[0] * 0.35, rise * 0.55, tip[2] * 0.4], tip],
        0.004,
      ),
      ball(C.ochre, [0.82 + tip[0], top + 0.2 + rise, front + 0.04 + tip[2]], 0.02),
    );
  }
  return parts;
}

/** The gilt frame round the portrait, turned with it, and a brass picture light over it. */
function portraitFrame(front: number): Part[] {
  const { y, width, height, tilt } = PORTRAIT;
  const extra: PartExtra = { ...GLOSS, turn: [0, 0, tilt] };
  const rim = 0.075;
  const parts: Part[] = [];
  for (const s of [-1, 1]) {
    const off = (s * (width + rim)) / 2;
    const rise = (s * (height + rim)) / 2;
    parts.push(
      soft(
        C.gilt,
        [off * Math.cos(tilt), y + off * Math.sin(tilt), front + 0.025],
        [rim, height + rim * 2, 0.05],
        0.018,
        extra,
      ),
      soft(
        C.gilt,
        [-rise * Math.sin(tilt), y + rise * Math.cos(tilt), front + 0.025],
        [width + rim * 2, rim, 0.05],
        0.018,
        extra,
      ),
    );
  }
  const over = y + height / 2 + 0.13;
  parts.push(
    tube(
      C.brass,
      [0, over, front],
      [
        [0, 0, 0],
        [0, 0.05, 0.1],
        [0, 0.03, 0.16],
      ],
      0.008,
      GLOSS,
    ),
    cylinder(C.brass, [0, over + 0.025, front + 0.17], [0.022, 0.022, 0.34], {
      ...GLOSS,
      turn: [0, 0, Math.PI / 2],
    }),
  );
  return parts;
}

export function hearth(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const brick: PartExtra = { surface: 'old-brick' };
  const tint = '#dccfba';
  const pier = (w - OPEN.w) / 2;
  const front = d / 2;
  return [
    ...[-1, 1].map((s) =>
      box(tint, [s * (OPEN.w / 2 + pier / 2), OPEN.h / 2, 0], [pier, OPEN.h, d], brick),
    ),
    box(tint, [0, (OPEN.h + h) / 2, 0], [w, h - OPEN.h, d], brick),
    box(C.soot, [0, OPEN.h / 2, -front + 0.03], [OPEN.w, OPEN.h, 0.02]),
    box('#2a2420', [0, 0.05, 0], [OPEN.w, 0.02, d - 0.06]),
    soft(C.slate, [0, 0.03, front + 0.2], [w + 0.1, 0.06, 0.5], 0.012),
    ...[-1, 1].map((s) =>
      box(
        C.iron,
        [s * (OPEN.w / 2 - 0.025), OPEN.h / 2, front + 0.006],
        [0.05, OPEN.h, 0.03],
        GLOSS,
      ),
    ),
    box(C.iron, [0, OPEN.h - 0.03, front + 0.006], [OPEN.w, 0.06, 0.03], GLOSS),
    soft(C.walnut, [0, MANTEL, front + 0.05], [w + 0.22, 0.13, 0.3], 0.014, TIMBER),
    ...burning(front),
    ...clutter(front),
    ...portraitFrame(front),
  ];
}
