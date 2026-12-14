/**
 * A smooth line through a handful of points, without overshoot.
 *
 * A car's roof line is a few heights at a few stations, and it has to come
 * out as one smooth curve: a windscreen that bows, a bonnet that crowns.
 * An ordinary spline overshoots between a steep pair of points and a flat
 * pair, which on a roof line is a bump in front of the windscreen. The
 * monotone cubic (Fritsch and Carlson) never goes above or below its
 * neighbouring points, so a flat roof stays flat and a step stays a step.
 */

export type Point = readonly [number, number];

export interface SmoothLine {
  /** The height at `u`, clamped to the ends of the line. */
  at(u: number): number;
}

export function smoothLine(points: readonly Point[]): SmoothLine {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  const xs = sorted.map((p) => p[0]);
  const ys = sorted.map((p) => p[1]);
  const n = xs.length;
  if (n === 0) return { at: () => 0 };
  if (n === 1) {
    const only = ys[0] ?? 0;
    return { at: () => only };
  }

  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = (xs[i + 1] ?? 0) - (xs[i] ?? 0);
    slopes.push(dx === 0 ? 0 : ((ys[i + 1] ?? 0) - (ys[i] ?? 0)) / dx);
  }
  const tangents: number[] = [slopes[0] ?? 0];
  for (let i = 1; i < n - 1; i += 1) {
    const before = slopes[i - 1] ?? 0;
    const after = slopes[i] ?? 0;
    tangents.push(before * after <= 0 ? 0 : (before + after) / 2);
  }
  tangents.push(slopes[n - 2] ?? 0);
  for (let i = 0; i < n - 1; i += 1) {
    const slope = slopes[i] ?? 0;
    if (slope === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const a = (tangents[i] ?? 0) / slope;
    const b = (tangents[i + 1] ?? 0) / slope;
    const length = Math.hypot(a, b);
    if (length > 3) {
      const scale = 3 / length;
      tangents[i] = scale * a * slope;
      tangents[i + 1] = scale * b * slope;
    }
  }

  return {
    at(u: number): number {
      const first = xs[0] ?? 0;
      const last = xs[n - 1] ?? 0;
      if (u <= first) return ys[0] ?? 0;
      if (u >= last) return ys[n - 1] ?? 0;
      let i = 0;
      while (i < n - 2 && u > (xs[i + 1] ?? 0)) i += 1;
      const x0 = xs[i] ?? 0;
      const x1 = xs[i + 1] ?? 0;
      const h = x1 - x0;
      const t = h === 0 ? 0 : (u - x0) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * (ys[i] ?? 0) +
        (t3 - 2 * t2 + t) * h * (tangents[i] ?? 0) +
        (-2 * t3 + 3 * t2) * (ys[i + 1] ?? 0) +
        (t3 - t2) * h * (tangents[i + 1] ?? 0)
      );
    },
  };
}
