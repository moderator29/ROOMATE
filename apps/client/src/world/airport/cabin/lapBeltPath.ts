/**
 * Where a lap belt runs on a seated raccoon, in his seat's frame (origin on
 * the floor at his origin, +z the way he faces): from the anchors beside
 * his hips, up past them and round the front of his belly at belt height to
 * the buckle, standing a finger off his fur all the way (`SEAT_BODY`,
 * measured off his model). `LapBelt` draws it; `lapBeltPath.test.ts` holds
 * it against the fur.
 */

import { Vector3 } from 'three';
import {
  AIRLINER_CABIN as C,
  BELT_OVER_HIP_M,
  LAP_BELT as B,
  LAP_OUTLINE_DEGREES,
  SEATED_HIP_AHEAD_M,
  SEAT_HIP_M,
  seatBody,
  type CharacterId,
} from '@roomate/content';

export interface LapBeltPath {
  /** Each half, anchor first, as far round his front as it is drawn. */
  readonly halves: readonly (readonly Vector3[])[];
  /** Where the buckle sits: in the middle once done up, else on the end of the right half. */
  readonly buckle: Vector3;
}

/** The front of his lap from his right side to his middle: the outline's upper hull, x then z. */
function lapFront(lap: readonly number[]): [number, number][] {
  const points: [number, number][] = [];
  LAP_OUTLINE_DEGREES.forEach((deg, i) => {
    const r = lap[i] ?? 0;
    if (r <= 0) return;
    const a = (deg * Math.PI) / 180;
    points.push([r * Math.cos(a), r * Math.sin(a)], [-r * Math.cos(a), r * Math.sin(a)]);
  });
  /* His widest at belt height, straight out at his side: where the strap comes up past him. */
  const widest = Math.max(...points.map((p) => p[0]));
  points.push([widest, 0], [-widest, 0]);
  points.sort((p, q) => q[0] - p[0] || q[1] - p[1]);
  /* Monotone chain, right to left, keeping the front (largest z): a belt bridges the dips. */
  const hull: [number, number][] = [];
  for (const p of points) {
    for (;;) {
      const a = hull[hull.length - 2];
      const b = hull[hull.length - 1];
      if (a === undefined || b === undefined) break;
      const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      if (cross > 0) break;
      hull.pop();
    }
    hull.push(p);
  }
  const right: [number, number][] = [];
  for (let i = 0; i < hull.length; i += 1) {
    const p = hull[i];
    if (p === undefined) continue;
    if (p[0] > 0) {
      right.push(p);
      continue;
    }
    const q = hull[i - 1];
    if (q !== undefined) {
      const u = q[0] / (q[0] - p[0]);
      right.push([0, q[1] + (p[1] - q[1]) * u]);
    }
    break;
  }
  return right;
}

/** A polyline cut to `share` of its length from its start. */
function cut(path: readonly Vector3[], share: number): Vector3[] {
  let total = 0;
  for (let i = 1; i < path.length; i += 1)
    total += path[i - 1]?.distanceTo(path[i] ?? path[0] ?? new Vector3()) ?? 0;
  let left = total * share;
  const out: Vector3[] = [];
  for (let i = 0; i < path.length; i += 1) {
    const p = path[i];
    if (p === undefined) continue;
    const prev = path[i - 1];
    if (prev !== undefined) {
      const d = prev.distanceTo(p);
      if (d >= left) {
        out.push(prev.clone().lerp(p, d === 0 ? 0 : left / d));
        return out;
      }
      left -= d;
    }
    out.push(p.clone());
  }
  return out;
}

/**
 * The belt `closed` of the way round (nought: the halves stand at the
 * anchors; one: done up, the buckle at his middle). It runs over his lap's
 * outline (`SeatBody.lap`) a finger off his fur, straight across the dip
 * between his thighs, as a strap pulled tight does.
 */
export function lapBeltPath(who: CharacterId, closed = 1): LapBeltPath {
  const y = SEAT_HIP_M + BELT_OVER_HIP_M;
  const hipZ = SEATED_HIP_AHEAD_M;
  const anchorX = C.seatWidth / 2 - B.anchorInM;
  const share = Math.min(1, Math.max(0, closed));
  const front = lapFront(seatBody(who).lap);
  const halves = ([1, -1] as const).map((side) => {
    const full = [new Vector3(side * anchorX, B.anchorY, hipZ - 0.02)];
    for (const [x, z] of front) {
      const r = Math.hypot(x, z);
      const out = r === 0 ? 1 : (r + B.clearM) / r;
      full.push(new Vector3(side * x * out, y, hipZ + z * out));
    }
    return cut(full, share);
  });
  const middle = halves[1]?.[halves[1].length - 1] ?? new Vector3(0, y, hipZ);
  const buckle = share >= 1 ? new Vector3(0, y, middle.z + B.buckle[2] / 2) : middle.clone();
  return { halves, buckle };
}
