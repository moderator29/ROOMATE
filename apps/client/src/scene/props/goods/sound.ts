/**
 * Is a good put together properly? Two faults an eye finds at once and a
 * triangle count never does: a piece hanging in the air beside the thing it
 * belongs to, and a label shut away under what it is stuck on. Used by the tests, never by the game.
 */

import { type BufferGeometry, Ray, Vector3 } from 'three';
import type { Piece } from './piece.ts';

/** Every triangle's three corners, flat, shared corners and all. */
export function corners(shape: BufferGeometry): Vector3[] {
  const spots = shape.getAttribute('position');
  const index = shape.getIndex();
  const count = index?.count ?? spots.count;
  return Array.from({ length: count }, (_, i) =>
    new Vector3().fromBufferAttribute(spots, index?.getX(i) ?? i),
  );
}

/** Finds who belongs with whom. */
class Groups {
  private readonly parent: number[] = [];
  add(): number {
    return this.parent.push(this.parent.length) - 1;
  }
  of(i: number): number {
    let at = i;
    for (let up = this.parent[at]; up !== undefined && up !== at; up = this.parent[at]) at = up;
    this.parent[i] = at;
    return at;
  }
  join(a: number, b: number): void {
    this.parent[this.of(a)] = this.of(b);
  }
}

const REACH = 512;
/** One number for a little cube of space. */
const cube = (x: number, y: number, z: number): number =>
  (x + REACH) * 4 * REACH * REACH + (y + REACH) * 2 * REACH + (z + REACH);

/**
 * The pieces that touch neither the floor nor anything that does, as the
 * middle of each. Things closer than `gap` count as touching.
 */
export function floating(pieces: readonly Piece[], gap: number): Vector3[] {
  const groups = new Groups();
  const floor = groups.add();
  const filled = new Map<number, number>();
  const middles: { group: number; at: Vector3 }[] = [];
  const spot = new Vector3();
  const leg = new Vector3();
  for (const { shape } of pieces) {
    const points = corners(shape);
    /* One maker's shape can hold several loose ones: each run of joined faces is its own. */
    const own = new Map<string, number>();
    const named = points.map((p) => {
      const key = `${p.x.toFixed(5)} ${p.y.toFixed(5)} ${p.z.toFixed(5)}`;
      const known = own.get(key) ?? groups.add();
      own.set(key, known);
      return known;
    });
    for (let i = 0; i + 2 < named.length; i += 3) {
      const [a, b, c] = [named[i], named[i + 1], named[i + 2]];
      if (a === undefined || b === undefined || c === undefined) continue;
      groups.join(b, a);
      groups.join(c, a);
    }
    for (let i = 0; i + 2 < points.length; i += 3) {
      const [a, b, c, name] = [points[i], points[i + 1], points[i + 2], named[i]];
      if (a === undefined || b === undefined || c === undefined || name === undefined) continue;
      const group = groups.of(name);
      middles.push({ group, at: a.clone().add(b).add(c).divideScalar(3) });
      /* Row by row across the long side, so a sliver costs no more than its area. */
      const sides = [
        [a, b, c],
        [b, c, a],
        [c, a, b],
      ] as const;
      const [from, to, tip] = sides.reduce((best, side) =>
        side[0].distanceTo(side[1]) > best[0].distanceTo(best[1]) ? side : best,
      );
      const long = from.distanceTo(to);
      const tall =
        long === 0 ? 0 : leg.subVectors(to, from).cross(spot.subVectors(tip, from)).length() / long;
      const rows = Math.max(1, Math.ceil(tall / (gap * 0.8)));
      for (let row = 0; row <= rows; row += 1) {
        const m = row / rows;
        const steps = Math.max(1, Math.ceil((long * (1 - m)) / (gap * 0.8)));
        for (let step = 0; step <= steps; step += 1) {
          const l = (1 - m) * (step / steps);
          const k = 1 - m - l;
          spot.set(
            from.x * k + to.x * l + tip.x * m,
            from.y * k + to.y * l + tip.y * m,
            from.z * k + to.z * l + tip.z * m,
          );
          const [x, y, z] = [
            Math.floor(spot.x / gap),
            Math.floor(spot.y / gap),
            Math.floor(spot.z / gap),
          ];
          const here = cube(x, y, z);
          if (filled.get(here) === group) continue;
          filled.set(here, group);
          if (y < 1) groups.join(group, floor);
          for (let n = 0; n < 27; n += 1) {
            const near = filled.get(
              cube(x + (n % 3) - 1, y + (Math.floor(n / 3) % 3) - 1, z + Math.floor(n / 9) - 1),
            );
            if (near !== undefined && near !== group) groups.join(near, group);
          }
        }
      }
    }
  }
  const loose = new Map<number, { at: Vector3; count: number }>();
  const ground = groups.of(floor);
  for (const { group, at } of middles) {
    const root = groups.of(group);
    if (root === ground) continue;
    const sum = loose.get(root) ?? { at: new Vector3(), count: 0 };
    sum.at.add(at);
    sum.count += 1;
    loose.set(root, sum);
  }
  return [...loose.values()].map(({ at, count }) => at.divideScalar(count));
}

/** Points all over the drawn surface, no further apart than `gap`. */
export function strewn(pieces: readonly Piece[], gap: number): Vector3[] {
  const out: Vector3[] = [];
  for (const { shape } of pieces) {
    const points = corners(shape);
    for (let i = 0; i + 2 < points.length; i += 3) {
      const [a, b, c] = [points[i], points[i + 1], points[i + 2]];
      if (a === undefined || b === undefined || c === undefined) continue;
      const across = Math.max(1, Math.ceil(a.distanceTo(b) / gap));
      const down = Math.max(1, Math.ceil(Math.max(a.distanceTo(c), b.distanceTo(c)) / gap));
      for (let v = 0; v <= down; v += 1) {
        const t = v / down;
        const wide = Math.max(1, Math.ceil(across * (1 - t)));
        for (let u = 0; u <= wide; u += 1)
          out.push(
            a
              .clone()
              .lerp(b, u / wide)
              .lerp(c, t),
          );
      }
    }
  }
  return out;
}

/** How much of a label a paw in front of it could read: 1 is all of it. */
export function uncovered(label: Piece, pieces: readonly Piece[]): number {
  const own = corners(label.shape);
  const others = pieces
    .filter((piece) => piece !== label && piece.surface !== 'glass')
    .map(({ shape }) => corners(shape));
  const ray = new Ray();
  const normal = new Vector3();
  const hit = new Vector3();
  let [seen, all] = [0, 0];
  for (let i = 0; i + 2 < own.length; i += 3) {
    const [a, b, c] = [own[i], own[i + 1], own[i + 2]];
    if (a === undefined || b === undefined || c === undefined) continue;
    normal.subVectors(b, a).cross(hit.subVectors(c, a));
    const area = normal.length() / 2;
    if (area < 1e-9) continue;
    normal.normalize();
    for (const [u, v] of [
      [0.33, 0.33],
      [0.1, 0.1],
      [0.8, 0.1],
      [0.1, 0.8],
    ] as const) {
      ray.origin
        .copy(a)
        .multiplyScalar(1 - u - v)
        .addScaledVector(b, u)
        .addScaledVector(c, v)
        .addScaledVector(normal, 0.0002);
      ray.direction.copy(normal);
      const covered = others.some((points) => {
        for (let k = 0; k + 2 < points.length; k += 3) {
          const [p, q, r] = [points[k], points[k + 1], points[k + 2]];
          if (p === undefined || q === undefined || r === undefined) continue;
          if (ray.intersectTriangle(p, q, r, false, hit) !== null) return true;
        }
        return false;
      });
      all += area;
      if (!covered) seen += area;
    }
  }
  return all === 0 ? 1 : seen / all;
}
