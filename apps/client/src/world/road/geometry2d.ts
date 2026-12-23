/**
 * Plane geometry for the road kit, in the district's x-z metres.
 *
 * Small and pure, so the layout above it can be tested without a renderer.
 * Headings are `atan2(z, x)`; a heading's `right` is the side a driver
 * facing along it has on their right hand (+z when facing +x, with y up).
 */

export interface P2 {
  readonly x: number;
  readonly z: number;
}

export const p2 = (x: number, z: number): P2 => ({ x, z });
export const add = (a: P2, b: P2): P2 => ({ x: a.x + b.x, z: a.z + b.z });
export const sub = (a: P2, b: P2): P2 => ({ x: a.x - b.x, z: a.z - b.z });
export const scale = (a: P2, k: number): P2 => ({ x: a.x * k, z: a.z * k });
export const dot = (a: P2, b: P2): number => a.x * b.x + a.z * b.z;
export const length = (a: P2): number => Math.hypot(a.x, a.z);
export const distance = (a: P2, b: P2): number => Math.hypot(a.x - b.x, a.z - b.z);

export function normalise(a: P2): P2 {
  const l = length(a);
  return l === 0 ? { x: 1, z: 0 } : { x: a.x / l, z: a.z / l };
}

/** The unit vector of a heading. */
export const along = (heading: number): P2 => ({ x: Math.cos(heading), z: Math.sin(heading) });

/** A driver's right hand, facing along a direction. */
export const rightOf = (d: P2): P2 => ({ x: -d.z, z: d.x });

/** Where two lines meet: `a + t*da` and `b + s*db`. `null` when parallel. */
export function intersect(
  a: P2,
  da: P2,
  b: P2,
  db: P2,
): { readonly t: number; readonly s: number } | null {
  const det = da.x * -db.z - da.z * -db.x;
  if (Math.abs(det) < 1e-9) return null;
  const rx = b.x - a.x;
  const rz = b.z - a.z;
  const t = (rx * -db.z - rz * -db.x) / det;
  const s = (da.x * rz - da.z * rx) / det;
  return { t, s };
}

/** Cumulative arc length of a polyline, starting at 0. */
export function cumulative(points: readonly P2[]): number[] {
  const out = [0];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    out.push((out[i - 1] ?? 0) + (a && b ? distance(a, b) : 0));
  }
  return out;
}

/** A point and its tangent at arc length `s` along a polyline. */
export function sampleAt(
  points: readonly P2[],
  cum: readonly number[],
  s: number,
): { readonly at: P2; readonly dir: P2 } {
  const last = points.length - 1;
  let i = 1;
  while (i < last && (cum[i] ?? 0) < s) i += 1;
  const a = points[i - 1] ?? p2(0, 0);
  const b = points[i] ?? a;
  const s0 = cum[i - 1] ?? 0;
  const s1 = cum[i] ?? s0;
  const f = s1 > s0 ? Math.min(1, Math.max(0, (s - s0) / (s1 - s0))) : 0;
  return { at: add(a, scale(sub(b, a), f)), dir: normalise(sub(b, a)) };
}

/** Resample a polyline from `s0` to `s1` every `step` metres, ends included. */
export function resample(
  points: readonly P2[],
  s0: number,
  s1: number,
  step: number,
): { readonly points: P2[]; readonly dirs: P2[] } {
  const cum = cumulative(points);
  const span = Math.max(0, s1 - s0);
  const count = Math.max(1, Math.ceil(span / step));
  const out: P2[] = [];
  const dirs: P2[] = [];
  for (let k = 0; k <= count; k += 1) {
    const sample = sampleAt(points, cum, s0 + (span * k) / count);
    out.push(sample.at);
    dirs.push(sample.dir);
  }
  /* Tangents from neighbours, so a curve's normals bend smoothly. */
  for (let k = 0; k < out.length; k += 1) {
    const before = out[Math.max(0, k - 1)];
    const after = out[Math.min(out.length - 1, k + 1)];
    if (before && after && distance(before, after) > 1e-6) dirs[k] = normalise(sub(after, before));
  }
  return { points: out, dirs };
}

/** How far a sample may sit off the straight and still be left out: a millimetre. */
const STRAIGHT_M = 0.001;
/** The longest piece a straight is drawn in, so a tile never owns the length of a street. */
const LONGEST_M = 24;

/**
 * The samples worth keeping of lines drawn side by side: the ends, and the
 * bends. Between two kept samples every line runs straight and evenly, so
 * dropping the rest moves nothing. The lines have one length and are sampled
 * together (a strip's two edges; one line on its own).
 */
export function bendsOf(...lines: readonly (readonly P2[])[]): number[] {
  const count = lines[0]?.length ?? 0;
  if (count === 0) return [];
  const straight = (from: number, to: number): boolean =>
    lines.every((line) => {
      const a = line[from];
      const b = line[to];
      if (!a || !b || distance(a, b) > LONGEST_M) return false;
      for (let k = from + 1; k < to; k += 1) {
        const p = line[k];
        const t = (k - from) / (to - from);
        if (!p || Math.hypot(a.x + (b.x - a.x) * t - p.x, a.z + (b.z - a.z) * t - p.z) > STRAIGHT_M)
          return false;
      }
      return true;
    });
  const kept = [0];
  let from = 0;
  for (let k = 2; k < count; k += 1) {
    if (straight(from, k)) continue;
    from = k - 1;
    kept.push(from);
  }
  if (count > 1) kept.push(count - 1);
  return kept;
}

/** A centripetal-free Catmull-Rom through the given points, sampled densely. */
export function smoothThrough(points: readonly P2[], step: number): P2[] {
  if (points.length < 3) return [...points];
  const out: P2[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)] ?? p2(0, 0);
    const p1 = points[i] ?? p0;
    const p2_ = points[i + 1] ?? p1;
    const p3 = points[Math.min(points.length - 1, i + 2)] ?? p2_;
    const n = Math.max(2, Math.ceil(distance(p1, p2_) / step));
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number =>
        0.5 *
        (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push(p2(f(p0.x, p1.x, p2_.x, p3.x), f(p0.z, p1.z, p2_.z, p3.z)));
    }
  }
  const last = points[points.length - 1];
  if (last) out.push(last);
  return out;
}

/** A stable 0..1 from a string and an integer, for seeded wear and patches. */
export function hash01(seed: string, n: number): number {
  let h = 2_166_136_261;
  for (let i = 0; i < seed.length; i += 1) h = Math.imul(h ^ seed.charCodeAt(i), 16_777_619);
  h = Math.imul(h ^ n, 16_777_619);
  h ^= h >>> 15;
  h = Math.imul(h, 2_246_822_507);
  h ^= h >>> 13;
  return (h >>> 0) / 4_294_967_296;
}
