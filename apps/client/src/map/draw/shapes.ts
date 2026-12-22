/**
 * Small shapes the drawing is built from: smooth lines, ribbons, rounded
 * plots, and a seeded number so every device draws the same city.
 */

import type { CityPoint } from '@roomate/sim';

/** A smooth line through every point given, sampled `step` metres apart. */
export function smoothLine(points: readonly CityPoint[], step = 12): readonly CityPoint[] {
  if (points.length < 3) return points;
  const out: CityPoint[] = [];
  for (let i = 0; i + 1 < points.length; i += 1) {
    const b = points[i];
    const c = points[i + 1];
    if (b === undefined || c === undefined) continue;
    const a = points[i - 1] ?? b;
    const d = points[i + 2] ?? c;
    const count = Math.max(1, Math.ceil(Math.hypot(c.x - b.x, c.z - b.z) / step));
    for (let k = 0; k < count; k += 1) {
      const t = k / count;
      out.push({ x: spline(a.x, b.x, c.x, d.x, t), z: spline(a.z, b.z, c.z, d.z, t) });
    }
  }
  const last = points[points.length - 1];
  if (last !== undefined) out.push(last);
  return out;
}

/** One step of a cardinal spline; 0.4 keeps a sharp corner from swinging wide. */
function spline(a: number, b: number, c: number, d: number, t: number): number {
  const m0 = (c - a) * 0.4;
  const m1 = (d - b) * 0.4;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m1
  );
}

/** The outline of a band along a line, as wide at each point as it is told. */
export function ribbon(
  points: readonly CityPoint[],
  widthAt: (index: number) => number,
): readonly CityPoint[] {
  const left: CityPoint[] = [];
  const right: CityPoint[] = [];
  points.forEach((point, i) => {
    const before = points[i - 1] ?? point;
    const after = points[i + 1] ?? point;
    const dx = after.x - before.x;
    const dz = after.z - before.z;
    const length = Math.hypot(dx, dz) || 1;
    const half = widthAt(i) / 2;
    const nx = (-dz / length) * half;
    const nz = (dx / length) * half;
    left.push({ x: point.x + nx, z: point.z + nz });
    right.push({ x: point.x - nx, z: point.z - nz });
  });
  return [...left, ...right.reverse()];
}

export interface Box {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** A box with round corners. */
export function roundedBox(box: Box, radius: number): readonly CityPoint[] {
  const r = Math.min(radius, (box.maxX - box.minX) / 2, (box.maxZ - box.minZ) / 2);
  const corner = (cx: number, cz: number, from: number): CityPoint[] =>
    [0, 1, 2, 3, 4].map((k) => {
      const angle = from + (k / 4) * (Math.PI / 2);
      return { x: cx + Math.cos(angle) * r, z: cz + Math.sin(angle) * r };
    });
  return [
    ...corner(box.maxX - r, box.maxZ - r, 0),
    ...corner(box.minX + r, box.maxZ - r, Math.PI / 2),
    ...corner(box.minX + r, box.minZ + r, Math.PI),
    ...corner(box.maxX - r, box.minZ + r, Math.PI * 1.5),
  ];
}

export const boxOf = (x: number, z: number, width: number, depth: number): Box => ({
  minX: x - width / 2,
  maxX: x + width / 2,
  minZ: z - depth / 2,
  maxZ: z + depth / 2,
});

/** An uneven round shape: a lake, a wood, a field's edge. */
export function blob(
  x: number,
  z: number,
  rx: number,
  rz: number,
  rough: number,
  roll: () => number,
): readonly CityPoint[] {
  const count = 9;
  const ring: CityPoint[] = [];
  for (let k = 0; k < count; k += 1) {
    const angle = (k / count) * Math.PI * 2;
    const far = 1 - rough / 2 + roll() * rough;
    ring.push({ x: x + Math.cos(angle) * rx * far, z: z + Math.sin(angle) * rz * far });
  }
  const first = ring[0];
  const second = ring[1];
  const last = ring[ring.length - 1];
  if (first === undefined || second === undefined || last === undefined) return ring;
  /* Smoothed round the join as well: one lap more, with the ends cut off. */
  const lap = smoothLine([last, ...ring, first, second], 10);
  const start = lap.findIndex((p) => p.x === first.x && p.z === first.z);
  const end = lap.findIndex((p, i) => i > start && p.x === first.x && p.z === first.z);
  return lap.slice(start, end > start ? end : undefined);
}

const boxes = new WeakMap<readonly CityPoint[], Box>();

/** The box round a line or a ring, worked out once: most questions about it end there. */
function boxRound(points: readonly CityPoint[]): Box {
  const held = boxes.get(points);
  if (held !== undefined) return held;
  const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const { x, z } of points) {
    box.minX = Math.min(box.minX, x);
    box.maxX = Math.max(box.maxX, x);
    box.minZ = Math.min(box.minZ, z);
    box.maxZ = Math.max(box.maxZ, z);
  }
  boxes.set(points, box);
  return box;
}

const beyond = (box: Box, x: number, z: number, by: number): boolean =>
  x < box.minX - by || x > box.maxX + by || z < box.minZ - by || z > box.maxZ + by;

export function inRing(ring: readonly CityPoint[], x: number, z: number): boolean {
  if (beyond(boxRound(ring), x, z, 0)) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i];
    const b = ring[j];
    if (a === undefined || b === undefined) continue;
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

/** Metres from a point to the nearest part of a line. */
export function lineGap(points: readonly CityPoint[], x: number, z: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 1 < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a === undefined || b === undefined) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = dx * dx + dz * dz;
    const t =
      length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length));
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}

/** Whether a point stands more than this many metres off a line. */
export const clearOf = (
  points: readonly CityPoint[],
  x: number,
  z: number,
  metres: number,
): boolean => beyond(boxRound(points), x, z, metres) || lineGap(points, x, z) > metres;

/** Repeatable numbers from a name: the same city on every device. */
export function rollFrom(seed: string): () => number {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One of a list by a 0-to-1 roll. */
export function pickFrom<T>(items: readonly T[], roll: number, otherwise: T): T {
  return items[Math.min(items.length - 1, Math.floor(roll * items.length))] ?? otherwise;
}
