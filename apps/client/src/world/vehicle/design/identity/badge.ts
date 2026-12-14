/**
 * A maker's badge: the brand bible's mark (`content/brands/makers.ts`, the
 * same shapes the mark pipeline draws on signs and key fobs), cut as a thin
 * solid, centred on the origin, facing +Z with +Y up, `sizeM` across.
 *
 * A mark is drawn back to front in several colours. On a badge the first
 * shape's colour is the metal (chrome, dark chrome or a lit insert, by the
 * maker's `badge` finish, read by `badgeSlot`), and every shape in another
 * colour is an enamel inlay standing just proud of it.
 */

import { type BufferGeometry, ExtrudeGeometry, Path, Shape, ShapeGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BadgeFinish, BrandMark, MarkShape, VehicleMaker } from '@roomate/content';
import type { Slot } from '../materials.ts';

/** The mark's 100-unit box, origin top left and y down, to metres about the middle, y up. */
const at = (x: number, y: number, size: number): Vector2 =>
  new Vector2((x / 100 - 0.5) * size, (0.5 - y / 100) * size);

function circlePath(path: Path, cx: number, cy: number, r: number, size: number): Path {
  const c = at(cx, cy, size);
  path.absarc(c.x, c.y, (r / 100) * size, 0, Math.PI * 2, false);
  return path;
}

function toShape(mark: MarkShape, size: number): Shape {
  switch (mark.shape) {
    case 'circle':
      return circlePath(new Shape(), mark.cx, mark.cy, mark.r, size) as Shape;
    case 'ring': {
      const outer = circlePath(
        new Shape(),
        mark.cx,
        mark.cy,
        mark.r + mark.width / 2,
        size,
      ) as Shape;
      outer.holes.push(
        circlePath(new Path(), mark.cx, mark.cy, Math.max(0.1, mark.r - mark.width / 2), size),
      );
      return outer;
    }
    case 'rect': {
      const cx = mark.x + mark.w / 2;
      const cy = mark.y + mark.h / 2;
      const r = Math.min(mark.rx ?? 0, mark.w / 2, mark.h / 2);
      const turn = ((mark.rotate ?? 0) * Math.PI) / 180;
      const corners: [number, number, number][] = [
        [mark.w / 2 - r, mark.h / 2 - r, 0],
        [-mark.w / 2 + r, mark.h / 2 - r, Math.PI / 2],
        [-mark.w / 2 + r, -mark.h / 2 + r, Math.PI],
        [mark.w / 2 - r, -mark.h / 2 + r, (Math.PI * 3) / 2],
      ];
      const points: Vector2[] = [];
      for (const [x, y, from] of corners) {
        const steps = r > 0 ? 3 : 0;
        for (let k = 0; k <= steps; k += 1) {
          const a = from + (Math.PI / 2) * (steps === 0 ? 0 : k / steps);
          const px = x + Math.cos(a) * r;
          const py = y + Math.sin(a) * r;
          // Rotate in the drawing's own (y-down) box, then move to metres.
          const rx = px * Math.cos(turn) - py * Math.sin(turn);
          const ry = px * Math.sin(turn) + py * Math.cos(turn);
          points.push(at(cx + rx, cy + ry, size));
        }
      }
      return new Shape(points);
    }
    case 'polygon':
      return new Shape(mark.points.map(([x, y]) => at(x, y, size)));
  }
}

export interface BadgeGeometry {
  /** The metal. */
  readonly base: BufferGeometry;
  /** The enamel, in the mark's second colour, or null for a one-colour mark. */
  readonly inlay: BufferGeometry | null;
  /** The inlay's colour slot in the maker's palette. */
  readonly inlayFill: MarkShape['fill'] | null;
}

export function badgeGeometry(mark: BrandMark, sizeM: number, solid: boolean): BadgeGeometry {
  const metal = mark.shapes[0]?.fill;
  const depth = Math.max(0.002, sizeM * 0.05);
  const build = (shapes: readonly MarkShape[], z: number, d: number): BufferGeometry | null => {
    if (shapes.length === 0) return null;
    const parts = shapes.map((s) => {
      const shape = toShape(s, sizeM);
      const g = solid
        ? new ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 12 })
        : new ShapeGeometry(shape, 12);
      return (g.index === null ? g : g.toNonIndexed()).translate(0, 0, solid ? z : z + d);
    });
    return mergeGeometries(parts, false);
  };
  const inlayShapes = mark.shapes.filter((s) => s.fill !== metal);
  const base = build(
    mark.shapes.filter((s) => s.fill === metal),
    0,
    depth,
  );
  if (base === null) throw new Error('A mark with no shapes');
  return {
    base,
    inlay: build(inlayShapes, depth, depth * 0.3),
    inlayFill: inlayShapes[0]?.fill ?? null,
  };
}

const FINISH_SLOT: Readonly<Record<BadgeFinish, Slot>> = {
  chrome: 'chrome',
  dark: 'pillar',
  lit: 'badgeLit',
};

export function badgeSlot(finish: BadgeFinish): Slot {
  return FINISH_SLOT[finish];
}

/** The enamel's colour: the maker's palette colour for the mark's second fill. */
export function inlayColour(maker: VehicleMaker): string {
  const metal = maker.badge.shapes[0]?.fill;
  const fill = maker.badge.shapes.find((s) => s.fill !== metal)?.fill ?? 'accent';
  return maker.palette[fill];
}
