/**
 * Where a tower's shadow falls on the ground, for a sun in a given
 * direction: for each box, the outline of its base and of its top, each
 * pushed away from the sun to where it meets the ground, and the convex
 * hull of the two. A box is a prism, so that hull is exactly its shadow.
 */

import { outlineOf } from './outline.js';
import type { TowerBox } from './towers.js';

type Point = readonly [number, number];

/** The convex hull of some points, counter-clockwise (monotone chain). */
export function convexHull(points: readonly Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const cross = (o: Point, a: Point, b: Point): number =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: readonly Point[]): Point[] => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length >= 2) {
        const a = out[out.length - 2];
        const b = out[out.length - 1];
        if (a === undefined || b === undefined || cross(a, b, p) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/**
 * The ground shadows of the boxes that cast one (`facade` and `frame`), for
 * a sun at `toSun` (any length, pointing at the sun). Each shadow is no
 * longer than `reach` metres. None when the sun is at or under the horizon.
 */
export function towerShadows(
  boxes: readonly TowerBox[],
  toSun: readonly [number, number, number],
  reach: number,
): Point[][] {
  const [sx, sy, sz] = toSun;
  if (sy <= 0) return [];
  const flat = Math.hypot(sx, sz);
  if (flat === 0) return [];
  /* Metres the shadow runs per metre of height, held to the longest drawn. */
  const run = flat / sy;
  const away: Point = [-sx / flat, -sz / flat];
  const out: Point[][] = [];
  for (const box of boxes) {
    if (box.kind !== 'facade' && box.kind !== 'frame') continue;
    const outline = outlineOf(box);
    const at = (height: number): Point[] => {
      const length = Math.min(reach, height * run);
      return outline.map(([x, z]) => [x + away[0] * length, z + away[1] * length] as const);
    };
    out.push(convexHull([...at(box.base), ...at(box.top)]));
  }
  return out;
}
