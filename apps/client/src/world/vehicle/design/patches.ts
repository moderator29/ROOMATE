/**
 * Shapes laid on the skin: lamps, grilles, plates and badges' backgrounds.
 *
 * A 2D outline, drawn as the part looks from straight ahead (or behind, or
 * beside), is triangulated, divided until no edge is longer than the level
 * of detail allows, and every point is shot onto the body and lifted a few
 * millimetres off it. The patch bends with the bonnet and wraps round the
 * corner the way a real lamp cluster does.
 */

import {
  BufferGeometry,
  Float32BufferAttribute,
  ShapeUtils,
  Vector2,
  Vector3,
} from 'three';
import type { Surface } from './surface.ts';

/** How a patch's flat drawing maps onto the car. */
export interface Frame {
  /** World point for drawing coordinate (0, 0), before projection. */
  readonly origin: Vector3;
  /** World directions of the drawing's x and y. */
  readonly u: Vector3;
  readonly v: Vector3;
  /** The direction the drawing is shot along, towards the car (unit). */
  readonly dir: Vector3;
  /** For shots along the car: which end. */
  readonly end: 'front' | 'rear' | null;
}

export interface PatchOptions {
  /** How far off the skin, in metres. */
  readonly lift: number;
  /** The longest edge a patch keeps before it is divided. */
  readonly maxEdge: number;
  /**
   * Texture coordinates: `box` spans the outline's bounds 0 to 1 (a
   * plate); a number repeats a pattern every that many metres.
   */
  readonly uv: 'box' | number;
  /** Mirror the u texture coordinate, for a plate read from behind. */
  readonly flipU?: boolean;
  /** How square to the shot the skin must face to take the patch: 0 to 1. */
  readonly grazing?: number;
}

/** Outline points and holes in drawing coordinates (metres). */
export interface Outline {
  readonly contour: readonly Vector2[];
  readonly holes?: readonly (readonly Vector2[])[];
}

export function projectPatch(
  surface: Surface,
  frame: Frame,
  outline: Outline,
  options: PatchOptions,
): BufferGeometry | null {
  const holes = outline.holes ?? [];
  const flat: Vector2[] = [...outline.contour, ...holes.flat()];
  if (outline.contour.length < 3) return null;
  const faces = ShapeUtils.triangulateShape(
    outline.contour.map((p) => p.clone()),
    holes.map((h) => h.map((p) => p.clone())),
  );
  const points = flat.map((p) => p.clone());
  const tris: [number, number, number][] = faces.map((f) => [f[0] ?? 0, f[1] ?? 0, f[2] ?? 0]);
  divide(points, tris, options.maxEdge);

  const start = new Vector3();
  const positions: number[] = [];
  const uvs: number[] = [];
  const ok: boolean[] = [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  for (const p of points) {
    start
      .copy(frame.origin)
      .addScaledVector(frame.u, p.x)
      .addScaledVector(frame.v, p.y)
      .addScaledVector(frame.dir, -3);
    const hit = surface.cast(start, frame.dir, frame.end);
    // A hit at a grazing angle would smear the drawing down the flank.
    ok.push(hit !== null && hit.normal.dot(frame.dir) < -(options.grazing ?? 0.25));
    const at = hit === null ? start : hit.point.clone().addScaledVector(frame.dir, -options.lift);
    positions.push(at.x, at.y, at.z);
    if (options.uv === 'box') {
      const u = (p.x - minX) / Math.max(1e-6, maxX - minX);
      uvs.push(options.flipU === true ? 1 - u : u, (p.y - minY) / Math.max(1e-6, maxY - minY));
    } else {
      uvs.push(p.x / options.uv, p.y / options.uv);
    }
  }
  const index: number[] = [];
  const pa = new Vector3();
  const pb = new Vector3();
  const pc = new Vector3();
  for (const [a, b, c] of tris) {
    if (ok[a] !== true || ok[b] !== true || ok[c] !== true) continue;
    pa.fromArray(positions, a * 3);
    pb.fromArray(positions, b * 3);
    pc.fromArray(positions, c * 3);
    const n = pb.sub(pa).cross(pc.sub(pa));
    // Face the viewer, whichever way the outline was drawn.
    if (n.dot(frame.dir) > 0) index.push(a, c, b);
    else index.push(a, b, c);
  }
  if (index.length === 0) return null;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Split long edges at shared midpoints until none is longer than `max`. */
function divide(points: Vector2[], tris: [number, number, number][], max: number): void {
  const mids = new Map<string, number>();
  const mid = (a: number, b: number): number => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    const known = mids.get(key);
    if (known !== undefined) return known;
    const pa = points[a];
    const pb = points[b];
    if (pa === undefined || pb === undefined) return a;
    points.push(pa.clone().add(pb).multiplyScalar(0.5));
    mids.set(key, points.length - 1);
    return points.length - 1;
  };
  const len = (a: number, b: number): number => {
    const pa = points[a];
    const pb = points[b];
    return pa === undefined || pb === undefined ? 0 : pa.distanceTo(pb);
  };
  for (let guard = 0; guard < 20_000; guard += 1) {
    let changed = false;
    for (let i = 0; i < tris.length; i += 1) {
      const tri = tris[i];
      if (tri === undefined) continue;
      const [a, b, c] = tri;
      const ab = len(a, b);
      const bc = len(b, c);
      const ca = len(c, a);
      const longest = Math.max(ab, bc, ca);
      if (longest <= max) continue;
      changed = true;
      if (longest === ab) {
        const m = mid(a, b);
        tris[i] = [a, m, c];
        tris.push([m, b, c]);
      } else if (longest === bc) {
        const m = mid(b, c);
        tris[i] = [a, b, m];
        tris.push([a, m, c]);
      } else {
        const m = mid(c, a);
        tris[i] = [a, b, m];
        tris.push([m, b, c]);
      }
    }
    if (!changed) return;
  }
}

/** Outline helpers, in metres. */
export function rect(x0: number, y0: number, x1: number, y1: number): Vector2[] {
  return [new Vector2(x0, y0), new Vector2(x1, y0), new Vector2(x1, y1), new Vector2(x0, y1)];
}

export function roundedRect(
  cx: number,
  cy: number,
  w: number,
  h: number,
  r: number,
  steps = 3,
): Vector2[] {
  const rr = Math.min(r, w / 2, h / 2);
  const out: Vector2[] = [];
  const corners: [number, number, number][] = [
    [cx + w / 2 - rr, cy - h / 2 + rr, -Math.PI / 2],
    [cx + w / 2 - rr, cy + h / 2 - rr, 0],
    [cx - w / 2 + rr, cy + h / 2 - rr, Math.PI / 2],
    [cx - w / 2 + rr, cy - h / 2 + rr, Math.PI],
  ];
  for (const [x, y, from] of corners) {
    for (let k = 0; k <= steps; k += 1) {
      const a = from + (Math.PI / 2) * (k / steps);
      out.push(new Vector2(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
    }
  }
  return out;
}

export function circle(cx: number, cy: number, r: number, steps = 16): Vector2[] {
  const out: Vector2[] = [];
  for (let k = 0; k < steps; k += 1) {
    const a = (Math.PI * 2 * k) / steps;
    out.push(new Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  return out;
}

/** A polygon from flat pairs. */
export function poly(points: readonly (readonly [number, number])[]): Vector2[] {
  return points.map(([x, y]) => new Vector2(x, y));
}
