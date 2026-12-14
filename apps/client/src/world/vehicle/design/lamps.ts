/**
 * Lamp clusters, drawn per maker and laid on the body.
 *
 * A maker's light signature is the most recognisable thing about its cars
 * after dark (the founder's references are lit tail bars in the rain), so
 * each signature is drawn here as the parts of a real cluster: a dark
 * housing, the running-light graphic, the main beam, the indicator, and at
 * the back the tail, brake and reversing lights. Each part has its own
 * material, so the car can switch them one by one.
 */

import { Vector2, Vector3 } from 'three';
import type { LampBox, LightSignature } from '@roomate/content';
import type { BodyShape } from './body.ts';
import type { Pieces } from './loft.ts';
import { addPiece } from './loft.ts';
import type { Detail, Slot } from './materials.ts';
import { circle, type Frame, poly, projectPatch, rect, roundedRect } from './patches.ts';
import type { Surface } from './surface.ts';

/** One part of a cluster, in the lamp's own metres: x from its inner edge out, y from its foot up. */
interface Part {
  /** `indicator` becomes the left or right indicator as the cluster is placed. */
  readonly slot: Slot | 'indicator';
  readonly contour: readonly Vector2[];
  readonly holes?: readonly (readonly Vector2[])[];
  /** How far off the skin: parts further out cover parts behind. */
  readonly lift: number;
}

type Signature = (w: number, h: number) => Part[];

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

/** The patch edge length per level of detail. */
const EDGE_M: Readonly<Record<Detail, number>> = { near: 0.06, mid: 0.12, far: 0.6 };

export const FRONT_FRAME = (noseZ: number): Frame => ({
  origin: new Vector3(0, 0, noseZ + 0.5),
  u: new Vector3(1, 0, 0),
  v: new Vector3(0, 1, 0),
  dir: new Vector3(0, 0, -1),
  end: 'front',
});

export const REAR_FRAME = (noseZ: number): Frame => ({
  origin: new Vector3(0, 0, -noseZ - 0.5),
  u: new Vector3(1, 0, 0),
  v: new Vector3(0, 1, 0),
  dir: new Vector3(0, 0, 1),
  end: 'rear',
});

function cluster(
  pieces: Pieces,
  surface: Surface,
  frame: Frame,
  box: LampBox,
  parts: readonly Part[],
  detail: Detail,
): void {
  for (const side of [1, -1] as const) {
    // Lamp metres to drawing metres: x outwards from the inner edge.
    const place = (p: Vector2): Vector2 =>
      new Vector2(side * (box.x - box.widthM + p.x), box.y - box.heightM / 2 + p.y);
    for (const part of parts) {
      const geometry = projectPatch(
        surface,
        frame,
        { contour: part.contour.map(place), holes: (part.holes ?? []).map((h) => h.map(place)) },
        { lift: part.lift, maxEdge: EDGE_M[detail], uv: 1 },
      );
      const slot =
        part.slot === 'indicator' ? (side === 1 ? 'indicatorLeft' : 'indicatorRight') : part.slot;
      if (geometry !== null) addPiece(pieces, slot, geometry);
    }
    if (detail === 'near') {
      // A clear lens over the whole cluster catches the sky.
      const outer = parts[0];
      if (outer !== undefined) {
        const lens = projectPatch(
          surface,
          frame,
          { contour: outer.contour.map(place) },
          { lift: 0.011, maxEdge: EDGE_M[detail], uv: 1 },
        );
        if (lens !== null) addPiece(pieces, 'lens', lens);
      }
    }
  }
}

/** Head lamps at the nose, tail lamps (and the bar between them) at the tail. */
export function buildLamps(
  pieces: Pieces,
  surface: Surface,
  shape: BodyShape,
  signature: LightSignature,
  detail: Detail,
): void {
  const { lamps, dims } = shape.design;
  const nose = dims.lengthM / 2;
  const head = lamps.head;
  const tail = lamps.tail;
  const headParts = HEAD[signature](head.widthM, head.heightM);
  const tailParts = TAIL[signature](tail.widthM, tail.heightM);
  // Far away a cluster is one glowing shape: the head lamp in front, the
  // tail lamp behind (which the lights brighten for braking).
  const whole = (parts: readonly Part[], slot: Slot): Part[] =>
    parts.slice(0, 1).map((part) => ({ ...part, slot }));
  cluster(
    pieces,
    surface,
    FRONT_FRAME(nose),
    head,
    detail === 'far' ? whole(headParts, 'head') : headParts,
    detail,
  );
  cluster(
    pieces,
    surface,
    REAR_FRAME(nose),
    tail,
    detail === 'far' ? whole(tailParts, 'tail') : tailParts,
    detail,
  );
  if (lamps.tailBar) {
    const inner = tail.x - tail.widthM + 0.01;
    const y = tail.y + tail.heightM * 0.3;
    const bar = projectPatch(
      surface,
      REAR_FRAME(nose),
      { contour: rect(-inner, y - 0.008, inner, y + 0.008) },
      { lift: 0.005, maxEdge: EDGE_M[detail] * 2, uv: 1 },
    );
    if (bar !== null) addPiece(pieces, 'tail', bar);
    if (detail !== 'far') {
      const trim = projectPatch(
        surface,
        REAR_FRAME(nose),
        { contour: rect(-inner, y - 0.02, inner, y + 0.02) },
        { lift: 0.003, maxEdge: EDGE_M[detail] * 2, uv: 1 },
      );
      if (trim !== null) addPiece(pieces, 'housing', trim);
    }
  }
}
