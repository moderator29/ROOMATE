/**
 * The car's two faces: grille, intake, number plates and the exhaust tips.
 *
 * The grille is the maker's (`MakerLook.grille`), never a real maker's:
 * a wide low lattice, a bar stack, a slot, a honeycomb, or no grille at all
 * above a wide intake. No car wears an emblem, not even a made-up maker's
 * mark (decided 15 December): the grille is plain mesh and bars.
 */

import { Vector2 } from 'three';
import type { GrilleStyle, MakerLook } from '@roomate/content';
import type { BodyShape } from './body.ts';
import { FRONT_FRAME, REAR_FRAME } from './lamps.ts';
import { addPiece, type Pieces } from './loft.ts';
import type { Detail } from './materials.ts';
import { type Frame, type Outline, projectPatch, rect, roundedRect } from './patches.ts';
import type { Surface } from './surface.ts';

const EDGE_M: Readonly<Record<Detail, number>> = { near: 0.14, mid: 0.3, far: 0.6 };

/** A grille's outline: a little wider at the foot, corners rounded. */
function grilleOutline(halfWidth: number, bottom: number, top: number): Vector2[] {
  const h = top - bottom;
  const r = Math.min(0.05, h * 0.3);
  const out = roundedRect(0, bottom + h / 2, halfWidth * 2, h, r, 3);
  // Splay the foot outwards by a few per cent.
  return out.map((p) => new Vector2(p.x * (1 + 0.06 * (1 - (p.y - bottom) / h)), p.y));
}

function inset(outline: readonly Vector2[], by: number): Vector2[] {
  let cx = 0;
  let cy = 0;
  for (const p of outline) {
    cx += p.x;
    cy += p.y;
  }
  cx /= outline.length;
  cy /= outline.length;
  return outline.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy) || 1;
    return new Vector2(p.x - (dx / d) * by, p.y - (dy / d) * by);
  });
}

function patch(
  pieces: Pieces,
  surface: Surface,
  frame: Frame,
  outline: Outline,
  slot: Parameters<typeof addPiece>[1],
  lift: number,
  edge: number,
  uv: 'box' | number = 1,
  flipU = false,
): void {
  const geometry = projectPatch(surface, frame, outline, { lift, maxEdge: edge, uv, flipU });
  if (geometry !== null) addPiece(pieces, slot, geometry);
}

function grille(
  pieces: Pieces,
  surface: Surface,
  frame: Frame,
  style: GrilleStyle,
  g: { readonly halfWidthM: number; readonly bottomY: number; readonly topY: number },
  detail: Detail,
): void {
  const edge = EDGE_M[detail];
  if (style === 'intake') {
    // No grille: a slim dark slot under the bonnet's leading edge.
    const y = g.topY - 0.03;
    patch(
      pieces,
      surface,
      frame,
      { contour: roundedRect(0, y, g.halfWidthM * 2, 0.028, 0.012) },
      'grilleBack',
      0.003,
      edge,
    );
    return;
  }
  if (style === 'slot') {
    const y = (g.topY + g.bottomY) / 2;
    const h = Math.min(0.06, g.topY - g.bottomY);
    patch(
      pieces,
      surface,
      frame,
      { contour: roundedRect(0, y, g.halfWidthM * 2, h, h / 2) },
      'grilleBack',
      0.003,
      edge,
    );
    patch(
      pieces,
      surface,
      frame,
      { contour: rect(-g.halfWidthM * 0.9, y - 0.004, g.halfWidthM * 0.9, y + 0.004) },
      'chrome',
      0.006,
      edge,
    );
    return;
  }
  if (detail === 'far') {
    patch(
      pieces,
      surface,
      frame,
      { contour: rect(-g.halfWidthM, g.bottomY, g.halfWidthM, g.topY) },
      'grilleBack',
      0.003,
      edge,
    );
    return;
  }
  const outer = grilleOutline(g.halfWidthM, g.bottomY, g.topY);
  const inner = inset(outer, 0.014);
  patch(pieces, surface, frame, { contour: outer }, 'grilleBack', 0.003, edge);
  {
    if (style === 'lattice') {
      patch(pieces, surface, frame, { contour: inner }, 'grilleLattice', 0.007, edge, 0.05);
    } else if (style === 'honeycomb') {
      patch(pieces, surface, frame, { contour: inner }, 'intakeMesh', 0.007, edge, 0.06);
    } else {
      const h = g.topY - g.bottomY;
      for (let k = 1; k <= 3; k += 1) {
        const y = g.bottomY + (h * k) / 4;
        patch(
          pieces,
          surface,
          frame,
          { contour: rect(-g.halfWidthM * 0.92, y - h * 0.06, g.halfWidthM * 0.92, y + h * 0.06) },
          'chrome',
          0.008,
          edge,
        );
      }
    }
    patch(pieces, surface, frame, { contour: outer, holes: [inner] }, 'chrome', 0.009, edge);
  }
}

/** Grille, intake, plates and exhaust tips. */
export function buildFaces(
  pieces: Pieces,
  surface: Surface,
  shape: BodyShape,
  maker: MakerLook,
  detail: Detail,
): void {
  const { lamps, dims } = shape.design;
  const nose = dims.lengthM / 2;
  const front = FRONT_FRAME(nose);
  const rear = REAR_FRAME(nose);
  const edge = EDGE_M[detail];

  grille(pieces, surface, front, maker.grille, lamps.grille, detail);
  const intake = lamps.intake;
  if (intake !== null) {
    const h = intake.topY - intake.bottomY;
    const outline = roundedRect(
      0,
      intake.bottomY + h / 2,
      intake.halfWidthM * 2,
      h,
      Math.min(0.03, h / 3),
    );
    if (detail !== 'far')
      patch(pieces, surface, front, { contour: outline }, 'grilleBack', 0.003, edge);
    if (detail === 'near')
      patch(
        pieces,
        surface,
        front,
        { contour: inset(outline, 0.01) },
        'intakeMesh',
        0.006,
        edge,
        0.035,
      );
  }

  const plateW = 0.52;
  const plateH = 0.115;
  const plate = (y: number): Vector2[] =>
    detail === 'near'
      ? roundedRect(0, y, plateW, plateH, 0.012)
      : rect(-plateW / 2, y - plateH / 2, plateW / 2, y + plateH / 2);
  patch(pieces, surface, front, { contour: plate(lamps.plateFrontY) }, 'plate', 0.008, edge, 'box');
  patch(
    pieces,
    surface,
    rear,
    { contour: plate(lamps.plateRearY) },
    'plate',
    0.008,
    edge,
    'box',
    true,
  );
  if (detail === 'near') {
    // A dark recess round the rear plate, as on a pressed boot lid.
    patch(
      pieces,
      surface,
      rear,
      { contour: roundedRect(0, lamps.plateRearY, plateW + 0.05, plateH + 0.04, 0.02) },
      'trim',
      0.004,
      edge,
    );
  }

  if (detail !== 'far') {
    // Twin tailpipe finishers set into the rear valance.
    const y = shape.floorAt(-nose) + 0.07;
    for (const side of [1, -1]) {
      const x = side * dims.widthM * 0.29;
      const outer = roundedRect(x, y, 0.17, 0.06, 0.03, 4);
      const inner = roundedRect(x, y, 0.15, 0.042, 0.021, 4);
      patch(pieces, surface, rear, { contour: outer, holes: [inner] }, 'chrome', 0.006, edge);
      patch(pieces, surface, rear, { contour: inner }, 'under', 0.004, edge);
    }
  }
}
