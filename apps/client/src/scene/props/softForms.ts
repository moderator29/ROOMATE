/**
 * Upholstery and cloth: stuffed cushions, hung and thrown cloth.
 *
 * A box with eased edges reads as a carton however round its corners are. A
 * cushion bulges between its seams and a cloth falls in folds, so these are
 * modelled as such: a fine grid pushed out from an eased box, and a strip of
 * cloth laid along a path with its folds in it. Each carries UVs in metres,
 * for the weave, and a shade down its own form in its vertices, so a cushion
 * is darker where it meets the next one without a light having to say so.
 */

import { BoxGeometry, BufferAttribute, BufferGeometry, Vector3 } from 'three';
import type { Vec3 } from './shapes.tsx';

const clamp = (v: number, limit: number): number => Math.max(-limit, Math.min(limit, v));

export interface CushionForm {
  /** How round its edges are, in metres. */
  readonly round?: number;
  /** How far its faces swell between the seams, in metres. */
  readonly puff?: number;
  /** Quads across its widest face. */
  readonly detail?: number;
  /** How dark its underside is, 0 to 1. */
  readonly shade?: number;
  /** How much paler use has rubbed the middle of its top, 0 to 1. */
  readonly worn?: number;
}

/** A stuffed cushion of the given size, middle at the origin. */
export function cushion(size: Vec3, form: CushionForm = {}): BufferGeometry {
  const [w, h, d] = size;
  const {
    round = Math.min(w, h, d) * 0.42,
    puff = 0.018,
    detail = 8,
    shade = 0.42,
    worn = 0,
  } = form;
  const r = Math.min(round, w / 2.02, h / 2.02, d / 2.02);
  const longest = Math.max(w, h, d);
  const across = (side: number): number => Math.max(4, Math.round((detail * side) / longest));
  const built = new BoxGeometry(w, h, d, across(w), across(h), across(d));
  const position = built.getAttribute('position');
  const normal = built.getAttribute('normal');
  const uv = built.getAttribute('uv');
  const colour = new Float32Array(position.count * 3);
  const p = new Vector3();
  const core = new Vector3();
  const out = new Vector3();
  for (let i = 0; i < position.count; i += 1) {
    p.fromBufferAttribute(position, i);
    /* The face's own plane, in metres, before it is bent. */
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    uv.setXY(i, nx > 0.5 ? p.z : p.x, ny > 0.5 ? p.z : p.y);
    core.set(clamp(p.x, w / 2 - r), clamp(p.y, h / 2 - r), clamp(p.z, d / 2 - r));
    out.copy(p).sub(core);
    if (out.lengthSq() < 1e-9) out.set(0, 1, 0);
    out.normalize();
    /* Fullest in the middle of a face, nothing at its seams. */
    const u = (2 * p.x) / w;
    const v = (2 * p.y) / h;
    const t = (2 * p.z) / d;
    const swell =
      puff *
      ((1 - u * u) * (1 - v * v) * Math.abs(out.z) +
        (1 - u * u) * (1 - t * t) * Math.abs(out.y) +
        (1 - v * v) * (1 - t * t) * Math.abs(out.x));
    const up = Math.min(1, Math.max(0, p.y / h + 0.5));
    p.copy(core).addScaledVector(out, r + swell);
    position.setXYZ(i, p.x, p.y, p.z);
    normal.setXYZ(i, out.x, out.y, out.z);
    /* Rubbed pale where he sits, off centre as everybody's is, and never on its side. */
    const rubbed = worn * Math.max(0, out.y) * Math.max(0, 1 - (u - 0.12) ** 2 * 1.5 - t * t * 1.3);
    const lit = (1 - shade * (1 - up) ** 1.6) * (1 + rubbed);
    colour.set([lit, lit, lit], i * 3);
  }
  built.setAttribute('color', new BufferAttribute(colour, 3));
  return built;
}

/**
 * A scatter cushion: two square faces sewn edge to edge, full in the middle,
 * flat at the seam, its corners standing out in points as a cover's do.
 * Upright, facing +z, middle at the origin.
 */
export function scatterCushion([w, h, t]: Vec3, detail = 10): BufferGeometry {
  const built = new BoxGeometry(w, h, t, detail, detail, 1);
  const position = built.getAttribute('position');
  const uv = built.getAttribute('uv');
  const colour = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const u = (2 * position.getX(i)) / w;
    const v = (2 * position.getY(i)) / h;
    const inU = Math.max(0, 1 - u * u);
    const inV = Math.max(0, 1 - v * v);
    const x = (w / 2) * u * (1 - 0.09 * inV);
    const y = (h / 2) * v * (1 - 0.09 * inU);
    const full = 0.03 + 0.97 * (inU * inV) ** 0.42;
    position.setXYZ(i, x, y, Math.sign(position.getZ(i)) * (t / 2) * full);
    uv.setXY(i, x, y);
    const lit = 0.72 + 0.28 * Math.min(1, full * 1.15);
    colour.set([lit, lit, lit], i * 3);
  }
  built.setAttribute('color', new BufferAttribute(colour, 3));
  built.computeVertexNormals();
  return built;
}

export interface ClothForm {
  /** Folds across the width, and how deep each is, in metres. */
  readonly folds: number;
  readonly depth: number;
  /** How much wider it is at its last point than at its first. */
  readonly flare?: number;
  readonly steps?: number;
  /** Seen from its front only: a curtain against a wall. */
  readonly oneSided?: boolean;
}

/** A point `s` of the way (0 to 1) along a run of straight lengths, and which way it is going. */
function along(points: readonly Vector3[], s: number): { point: Vector3; tangent: Vector3 } {
  const lengths = points.map((q, i) => (i === 0 ? 0 : q.distanceTo(points[i - 1] ?? q)));
  let left = s * lengths.reduce((sum, l) => sum + l, 0);
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1] ?? new Vector3();
    const b = points[i] ?? a;
    const l = lengths[i] ?? 0;
    if (left <= l || i === points.length - 1) {
      const k = l === 0 ? 0 : Math.min(1, left / l);
      return { point: a.clone().lerp(b, k), tangent: b.clone().sub(a).normalize() };
    }
    left -= l;
  }
  return { point: points[0] ?? new Vector3(), tangent: new Vector3(0, -1, 0) };
}

/**
 * A strip of cloth laid along `path`, `width` metres wide across x, drawn on
 * both faces: a curtain hanging, a throw over an arm.
 */
export function cloth(path: readonly Vec3[], width: number, form: ClothForm): BufferGeometry {
  const { folds, depth, flare = 1, steps = 10, oneSided = false } = form;
  const columns = Math.max(4, folds * 4);
  const points = path.map(([x, y, z]) => new Vector3(x, y, z));
  const total = points.reduce(
    (sum, q, i) => sum + (i === 0 ? 0 : q.distanceTo(points[i - 1] ?? q)),
    0,
  );
  const stride = columns + 1;
  const back = (steps + 1) * stride;
  const positions = new Float32Array(back * 6);
  const uvs = new Float32Array(back * 4);
  const colours = new Float32Array(back * 6);
  const side = new Vector3();
  const across = new Vector3(1, 0, 0);
  for (let j = 0; j <= steps; j += 1) {
    const s = j / steps;
    const { point, tangent } = along(points, s);
    side.crossVectors(tangent, across).normalize();
    for (let i = 0; i <= columns; i += 1) {
      const u = i / columns;
      const wide = width * (1 + (flare - 1) * s);
      const wave = Math.cos(u * folds * Math.PI * 2 + Math.sin(s * 2.4) * 0.5);
      const bend = wave * depth * (0.75 + 0.4 * s);
      const at = j * stride + i;
      for (const [copy, offset] of [
        [at, 0.004],
        [at + back, -0.004],
      ] as const) {
        positions.set(
          [
            point.x + (u - 0.5) * wide,
            point.y + side.y * (bend + offset),
            point.z + side.z * (bend + offset),
          ],
          copy * 3,
        );
        uvs.set([u * wide * 1.5, s * total], copy * 2);
        /* The hollow of a fold is in its own shade. */
        const lit = 0.72 + 0.28 * (0.5 + 0.5 * wave * Math.sign(offset));
        colours.set([lit, lit, lit], copy * 3);
      }
    }
  }
  const index: number[] = [];
  for (let j = 0; j < steps; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const e = c + 1;
      /* The near face (`a` to `e`) is wound to be seen from the wall, the far one from the room. */
      if (!oneSided) index.push(a, b, c, b, e, c);
      index.push(a + back, c + back, b + back, b + back, c + back, e + back);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Turns a shape's own 0 to 1 UVs into metres, so its weave is the size it should be. */
export function inMetres(geometry: BufferGeometry, around: number, down: number): BufferGeometry {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * around, uv.getY(i) * down);
  return geometry;
}
