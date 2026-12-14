/**
 * The car's two faces: grille, intake, number plates, the maker's badge and
 * the exhaust tips.
 *
 * The grille is the maker's (`VehicleMaker.grille`), never a real maker's:
 * a wide low lattice, a bar stack, a slot, a honeycomb, or no grille at all
 * above a wide intake. The badge is the maker's own mark, cut from its
 * polygons as a thin chrome solid.
 */

import { ExtrudeGeometry, Matrix4, Shape, Vector2, Vector3 } from 'three';
import type { GrilleStyle, VehicleMaker } from '@roomate/content';
import type { BodyShape } from './body.ts';
import { FRONT_FRAME, REAR_FRAME } from './lamps.ts';
import { addPiece, type Pieces } from './loft.ts';
import type { Detail } from './materials.ts';
import { type Frame, type Outline, projectPatch, rect, roundedRect } from './patches.ts';
import type { Surface } from './surface.ts';

const EDGE_M: Readonly<Record<Detail, number>> = { near: 0.1, mid: 0.18, far: 0.6 };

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

/** Shoot one ray and return where and which way the skin faces there. */
function spot(
  surface: Surface,
  frame: Frame,
  x: number,
  y: number,
): { at: Vector3; normal: Vector3 } | null {
  const start = frame.origin
    .clone()
    .addScaledVector(frame.u, x)
    .addScaledVector(frame.v, y)
    .addScaledVector(frame.dir, -3);
  const hit = surface.cast(start, frame.dir, frame.end);
  return hit === null ? null : { at: hit.point, normal: hit.normal };
}

/** The maker's mark as a thin chrome solid, centred on a point of the skin. */
function badge(
  pieces: Pieces,
  surface: Surface,
  frame: Frame,
  maker: VehicleMaker,
  x: number,
  y: number,
  size: number,
  detail: Detail,
): void {
  if (detail !== 'near') return;
  const place = spot(surface, frame, x, y);
  if (place === null) return;
  const shapes = maker.mark.map((m) => {
    const shape = new Shape(
      m.outer.map(([u, v]) => new Vector2((u - 0.5) * size, (v - 0.5) * size)),
    );
    for (const hole of m.holes ?? []) {
      shape.holes.push(
        new Shape(hole.map(([u, v]) => new Vector2((u - 0.5) * size, (v - 0.5) * size))),
      );
    }
    return shape;
  });
  const solid = new ExtrudeGeometry(shapes, {
    depth: 0.004,
    bevelEnabled: false,
    curveSegments: 4,
  });
  // The drawing faces +Z with +Y up; stand it on the skin the same way, so
  // its right is the viewer's right from in front and from behind alike.
  const out = place.normal.clone();
  const up = new Vector3(0, 1, 0).addScaledVector(out, -out.y).normalize();
  const right = new Vector3().crossVectors(up, out);
  const at = place.at.clone().addScaledVector(out, 0.003);
  solid.applyMatrix4(new Matrix4().makeBasis(right, up, out).setPosition(at));
  addPiece(pieces, 'chrome', solid);
}

/** Grille, intake, plates, badges and exhaust tips. */
export function buildFaces(
  pieces: Pieces,
  surface: Surface,
  shape: BodyShape,
  maker: VehicleMaker,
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

  const g = lamps.grille;
  const badgeY =
    maker.grille === 'intake'
      ? g.topY + 0.02
      : (g.topY + g.bottomY) / 2 + (g.topY - g.bottomY) * 0.12;
  badge(pieces, surface, front, maker, 0, badgeY, 0.085, detail);
  badge(pieces, surface, rear, maker, 0, lamps.plateRearY + 0.13, 0.075, detail);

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
