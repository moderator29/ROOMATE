/**
 * Lamp clusters laid on a procedural body: the maker's drawing
 * (`identity/signatures.ts`) shot onto the nose and the tail. Each part has
 * its own material, so the car can switch them one by one.
 */

import { Vector2, Vector3 } from 'three';
import { lampDrawing, type LampPart } from './identity/signatures.ts';
import type { LampBox, LightSignature } from '@roomate/content';
import type { BodyShape } from './body.ts';
import type { Pieces } from './loft.ts';
import { addPiece } from './loft.ts';
import type { Detail, Slot } from './materials.ts';
import { type Frame, projectPatch, rect } from './patches.ts';
import type { Surface } from './surface.ts';

/** The patch edge length per level of detail. */
const EDGE_M: Readonly<Record<Detail, number>> = { near: 0.06, mid: 0.2, far: 0.6 };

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
  parts: readonly LampPart[],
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
        {
          lift: part.lift,
          maxEdge: EDGE_M[detail],
          uv: 1,
          grazing: detail === 'far' ? 0.02 : 0.25,
        },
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
  const headParts = lampDrawing(signature, 'head', head.widthM, head.heightM);
  const tailParts = lampDrawing(signature, 'tail', tail.widthM, tail.heightM);
  // Far away a cluster is one glowing shape: the head lamp in front, the
  // tail lamp behind (which the lights brighten for braking).
  const whole = (parts: readonly LampPart[], slot: Slot): LampPart[] =>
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
