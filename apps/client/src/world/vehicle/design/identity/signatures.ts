/**
 * The makers' light signatures, as drawings (Lane 19's identity kit).
 *
 * A maker's light signature is the most recognisable thing about its cars
 * after dark (the founder's references are lit tail bars in the rain).
 * Each is drawn here as the parts of a real cluster — a dark housing, the
 * running-light graphic, the main beam, the indicator, and at the back the
 * tail, brake and reversing lights — in the lamp's own metres: x from its
 * inner edge outwards, y from its foot up. The procedural builder lays them
 * on its bodies; `dressVehicle` lays them on any model that meets the
 * vehicle contract; `signatureMask` rasterises them for a lens that already
 * has its own UVs.
 */

import type { Vector2 } from 'three';
import type { LightSignature } from '@roomate/content';
import type { Slot } from '../materials.ts';
import { circle, poly, rect, roundedRect } from '../patches.ts';

/** One part of a cluster, in the lamp's own metres: x from its inner edge out, y from its foot up. */
export interface LampPart {
  /** `indicator` becomes the left or right indicator as the cluster is placed. */
  readonly slot: Slot | 'indicator';
  readonly contour: readonly Vector2[];
  readonly holes?: readonly (readonly Vector2[])[];
  /** How far off the skin: parts further out cover parts behind. */
  readonly lift: number;
}

type Signature = (w: number, h: number) => LampPart[];

/** Scale a unit drawing (0 to 1 each way) to the lamp's box. */
const unit = (w: number, h: number, points: readonly (readonly [number, number])[]): Vector2[] =>
  poly(points.map(([u, v]) => [u * w, v * h] as const));

const HEAD: Readonly<Record<LightSignature, Signature>> = {
  blade: (w, h) => [
    {
      slot: 'housing',
      contour: unit(w, h, [
        [0, 0.2],
        [0.5, 0.04],
        [1, 0],
        [1, 1],
        [0.55, 0.98],
        [0, 0.76],
      ]),
      lift: 0.003,
    },
    {
      slot: 'drl',
      contour: unit(w, h, [
        [0.03, 0.66],
        [0.55, 0.84],
        [0.97, 0.86],
        [0.97, 0.94],
        [0.55, 0.92],
        [0.03, 0.73],
      ]),
      lift: 0.006,
    },
    {
      slot: 'drl',
      contour: unit(w, h, [
        [0.92, 0.22],
        [0.97, 0.22],
        [0.97, 0.86],
        [0.92, 0.86],
      ]),
      lift: 0.006,
    },
    {
      slot: 'head',
      contour: roundedRect(w * 0.42, h * 0.44, w * 0.15, h * 0.4, h * 0.08),
      lift: 0.006,
    },
    {
      slot: 'head',
      contour: roundedRect(w * 0.66, h * 0.44, w * 0.15, h * 0.4, h * 0.08),
      lift: 0.006,
    },
    {
      slot: 'indicator',
      contour: unit(w, h, [
        [0.5, 0.07],
        [0.88, 0.05],
        [0.88, 0.16],
        [0.5, 0.18],
      ]),
      lift: 0.006,
    },
  ],
  'split-slash': (w, h) => [
    {
      slot: 'housing',
      contour: unit(w, h, [
        [0, 0],
        [0.86, 0],
        [1, 1],
        [0.12, 1],
      ]),
      lift: 0.003,
    },
    {
      slot: 'drl',
      contour: unit(w, h, [
        [0.2, 0.12],
        [0.3, 0.12],
        [0.44, 0.9],
        [0.34, 0.9],
      ]),
      lift: 0.006,
    },
    {
      slot: 'drl',
      contour: unit(w, h, [
        [0.36, 0.12],
        [0.46, 0.12],
        [0.6, 0.9],
        [0.5, 0.9],
      ]),
      lift: 0.006,
    },
    {
      slot: 'head',
      contour: roundedRect(w * 0.76, h * 0.52, w * 0.16, h * 0.5, h * 0.1),
      lift: 0.006,
    },
    {
      slot: 'indicator',
      contour: unit(w, h, [
        [0.04, 0.08],
        [0.16, 0.08],
        [0.2, 0.3],
        [0.08, 0.3],
      ]),
      lift: 0.006,
    },
  ],
  'round-pair': (w, h) => {
    const r = Math.min(w * 0.22, h * 0.42);
    return [
      { slot: 'housing', contour: roundedRect(w / 2, h / 2, w, h, h * 0.45, 4), lift: 0.003 },
      {
        slot: 'drl',
        contour: circle(w * 0.66, h / 2, r, 20),
        holes: [circle(w * 0.66, h / 2, r * 0.72, 20)],
        lift: 0.006,
      },
      { slot: 'head', contour: circle(w * 0.66, h / 2, r * 0.5, 16), lift: 0.006 },
      { slot: 'head', contour: circle(w * 0.3, h / 2, r * 0.42, 14), lift: 0.006 },
      {
        slot: 'indicator',
        contour: roundedRect(w * 0.08, h / 2, w * 0.08, h * 0.5, w * 0.03),
        lift: 0.006,
      },
    ];
  },
  'square-bar': (w, h) => [
    { slot: 'housing', contour: roundedRect(w / 2, h / 2, w, h, h * 0.08), lift: 0.003 },
    { slot: 'drl', contour: rect(w * 0.05, h * 0.46, w * 0.95, h * 0.56), lift: 0.006 },
    { slot: 'drl', contour: rect(w * 0.88, h * 0.12, w * 0.95, h * 0.88), lift: 0.006 },
    {
      slot: 'head',
      contour: roundedRect(w * 0.32, h * 0.26, w * 0.24, h * 0.28, h * 0.04),
      lift: 0.006,
    },
    {
      slot: 'head',
      contour: roundedRect(w * 0.62, h * 0.26, w * 0.24, h * 0.28, h * 0.04),
      lift: 0.006,
    },
    { slot: 'indicator', contour: rect(w * 0.08, h * 0.66, w * 0.84, h * 0.82), lift: 0.006 },
  ],
  'tall-block': (w, h) => [
    { slot: 'housing', contour: roundedRect(w / 2, h / 2, w, h, w * 0.08), lift: 0.003 },
    {
      slot: 'head',
      contour: roundedRect(w * 0.5, h * 0.36, w * 0.7, h * 0.38, w * 0.08),
      lift: 0.006,
    },
    { slot: 'drl', contour: rect(w * 0.12, h * 0.62, w * 0.88, h * 0.68), lift: 0.006 },
    { slot: 'indicator', contour: rect(w * 0.12, h * 0.74, w * 0.88, h * 0.9), lift: 0.006 },
  ],
};

const TAIL: Readonly<Record<LightSignature, Signature>> = {
  blade: (w, h) => [
    {
      slot: 'housing',
      contour: unit(w, h, [
        [0, 0.2],
        [1, 0],
        [1, 1],
        [0, 0.9],
      ]),
      lift: 0.003,
    },
    {
      slot: 'brake',
      contour: unit(w, h, [
        [0.04, 0.3],
        [0.9, 0.14],
        [0.9, 0.62],
        [0.04, 0.66],
      ]),
      lift: 0.005,
    },
    {
      slot: 'tail',
      contour: unit(w, h, [
        [0.02, 0.72],
        [0.96, 0.7],
        [0.96, 0.88],
        [0.02, 0.84],
      ]),
      lift: 0.007,
    },
    {
      slot: 'tail',
      contour: unit(w, h, [
        [0.92, 0.12],
        [0.97, 0.12],
        [0.97, 0.88],
        [0.92, 0.88],
      ]),
      lift: 0.007,
    },
    {
      slot: 'indicator',
      contour: unit(w, h, [
        [0.5, 0.04],
        [0.88, 0.02],
        [0.88, 0.11],
        [0.5, 0.13],
      ]),
      lift: 0.007,
    },
    {
      slot: 'reverse',
      contour: unit(w, h, [
        [0.06, 0.34],
        [0.22, 0.31],
        [0.22, 0.6],
        [0.06, 0.62],
      ]),
      lift: 0.007,
    },
  ],
  'split-slash': (w, h) => [
    {
      slot: 'housing',
      contour: unit(w, h, [
        [0, 0],
        [1, 0],
        [0.9, 1],
        [0.1, 1],
      ]),
      lift: 0.003,
    },
    {
      slot: 'brake',
      contour: unit(w, h, [
        [0.06, 0.1],
        [0.94, 0.1],
        [0.86, 0.9],
        [0.14, 0.9],
      ]),
      lift: 0.005,
    },
    {
      slot: 'tail',
      contour: unit(w, h, [
        [0.36, 0.12],
        [0.46, 0.12],
        [0.6, 0.9],
        [0.5, 0.9],
      ]),
      lift: 0.007,
    },
    {
      slot: 'tail',
      contour: unit(w, h, [
        [0.56, 0.12],
        [0.66, 0.12],
        [0.8, 0.9],
        [0.7, 0.9],
      ]),
      lift: 0.007,
    },
    {
      slot: 'indicator',
      contour: unit(w, h, [
        [0.82, 0.12],
        [0.9, 0.12],
        [0.86, 0.5],
        [0.8, 0.5],
      ]),
      lift: 0.007,
    },
    {
      slot: 'reverse',
      contour: unit(w, h, [
        [0.12, 0.2],
        [0.26, 0.2],
        [0.3, 0.6],
        [0.16, 0.6],
      ]),
      lift: 0.007,
    },
  ],
  'round-pair': (w, h) => {
    const r = Math.min(w * 0.22, h * 0.42);
    return [
      { slot: 'housing', contour: roundedRect(w / 2, h / 2, w, h, h * 0.4, 4), lift: 0.003 },
      { slot: 'brake', contour: circle(w * 0.68, h / 2, r * 0.66, 16), lift: 0.005 },
      {
        slot: 'tail',
        contour: circle(w * 0.68, h / 2, r, 20),
        holes: [circle(w * 0.68, h / 2, r * 0.74, 20)],
        lift: 0.007,
      },
      {
        slot: 'indicator',
        contour: roundedRect(w * 0.3, h * 0.62, w * 0.2, h * 0.26, h * 0.06),
        lift: 0.007,
      },
      {
        slot: 'reverse',
        contour: roundedRect(w * 0.3, h * 0.3, w * 0.2, h * 0.24, h * 0.06),
        lift: 0.007,
      },
    ];
  },
  'square-bar': (w, h) => [
    { slot: 'housing', contour: roundedRect(w / 2, h / 2, w, h, h * 0.06), lift: 0.003 },
    { slot: 'brake', contour: rect(w * 0.06, h * 0.08, w * 0.94, h * 0.44), lift: 0.005 },
    { slot: 'tail', contour: rect(w * 0.06, h * 0.5, w * 0.94, h * 0.6), lift: 0.007 },
    { slot: 'indicator', contour: rect(w * 0.5, h * 0.66, w * 0.94, h * 0.9), lift: 0.007 },
    { slot: 'reverse', contour: rect(w * 0.06, h * 0.66, w * 0.44, h * 0.9), lift: 0.007 },
  ],
  'tall-block': (w, h) => [
    { slot: 'housing', contour: roundedRect(w / 2, h / 2, w, h, w * 0.06), lift: 0.003 },
    { slot: 'tail', contour: rect(w * 0.1, h * 0.68, w * 0.9, h * 0.94), lift: 0.006 },
    { slot: 'brake', contour: rect(w * 0.1, h * 0.38, w * 0.9, h * 0.64), lift: 0.006 },
    { slot: 'indicator', contour: rect(w * 0.1, h * 0.2, w * 0.9, h * 0.34), lift: 0.006 },
    { slot: 'reverse', contour: rect(w * 0.1, h * 0.04, w * 0.9, h * 0.16), lift: 0.006 },
  ],
};

/** A maker's head or tail cluster, drawn to a lamp of `w` by `h` metres. */
export function lampDrawing(
  signature: LightSignature,
  end: 'head' | 'tail',
  w: number,
  h: number,
): LampPart[] {
  return (end === 'head' ? HEAD : TAIL)[signature](w, h);
}
