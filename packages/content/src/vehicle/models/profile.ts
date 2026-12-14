/**
 * Smooth curves through a design's profile stations.
 *
 * A monotone cubic (Fritsch and Carlson): it passes through every station
 * and never overshoots between two of them, so a bonnet drawn as five
 * points stays a bonnet. Pure maths, shared by the anchors here and the
 * geometry builders in the client, so both read the same body.
 */

import type { ProfilePoint } from './types.js';

/** A curve, ready to be read at any z. Outside its stations it holds flat. */
export interface Profile {
  readonly at: (z: number) => number;
  /** The first and last z it was given. */
  readonly fromZ: number;
  readonly toZ: number;
}

export function profile(points: readonly ProfilePoint[]): Profile {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  const n = sorted.length;
  if (n < 2) throw new Error('A profile needs at least two stations');
  const xs = sorted.map((p) => p[0]);
  const ys = sorted.map((p) => p[1]);
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = at(xs, i + 1) - at(xs, i);
    if (dx <= 0) throw new Error(`Two profile stations share z = ${at(xs, i)}`);
    slopes.push((at(ys, i + 1) - at(ys, i)) / dx);
  }
  const tangents: number[] = [at(slopes, 0)];
  for (let i = 1; i < n - 1; i += 1) {
    const a = at(slopes, i - 1);
    const b = at(slopes, i);
    tangents.push(a * b <= 0 ? 0 : (a + b) / 2);
  }
  tangents.push(at(slopes, n - 2));
  // Averaged tangents can still overshoot beside a steep step; clamp them.
  for (let i = 0; i < n - 1; i += 1) {
    const s = at(slopes, i);
    if (s === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const a = at(tangents, i) / s;
    const b = at(tangents, i + 1) / s;
    const h = Math.hypot(a, b);
    if (h > 3) {
      tangents[i] = (3 * a * s) / h;
      tangents[i + 1] = (3 * b * s) / h;
    }
  }
  const fromZ = at(xs, 0);
  const toZ = at(xs, n - 1);
  return {
    fromZ,
    toZ,
    at(z: number): number {
      if (z <= fromZ) return at(ys, 0);
      if (z >= toZ) return at(ys, n - 1);
      let i = 0;
      while (i < n - 2 && z > at(xs, i + 1)) i += 1;
      const x0 = at(xs, i);
      const h = at(xs, i + 1) - x0;
      const t = (z - x0) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * at(ys, i) +
        (t3 - 2 * t2 + t) * h * at(tangents, i) +
        (-2 * t3 + 3 * t2) * at(ys, i + 1) +
        (t3 - t2) * h * at(tangents, i + 1)
      );
    },
  };
}

/** An array read that the type checker can trust: every index here is in range. */
function at(list: readonly number[], i: number): number {
  const value = list[i];
  if (value === undefined) throw new Error(`Profile index ${i} out of range`);
  return value;
}
