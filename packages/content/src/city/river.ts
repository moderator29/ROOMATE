/**
 * The river as a shape: its line, how wide it is all along it, and whether a
 * point of the city is in it. `RIVER` (`riverside-layout.ts`) is the course;
 * this is the one reading of it, so the map, the mini map and the ferries
 * cannot disagree about where the water is.
 */

import { RIVER } from './riverside-layout.js';

export interface RiverPoint {
  readonly x: number;
  readonly z: number;
  /** Bank to bank, metres. */
  readonly width: number;
}

/** Metres between samples along the line. */
const STEP_M = 16;
/** Under half keeps a bend from swinging wide of its own points. */
const TENSION = 0.4;

const spline = (a: number, b: number, c: number, d: number, t: number): number => {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * b +
    (t3 - 2 * t2 + t) * (c - a) * TENSION +
    (3 * t2 - 2 * t3) * c +
    (t3 - t2) * (d - b) * TENSION
  );
};

function sample(): readonly RiverPoint[] {
  const { course, widthM } = RIVER;
  const out: RiverPoint[] = [];
  for (let k = 0; k + 1 < course.length; k += 1) {
    const b = course[k];
    const c = course[k + 1];
    if (b === undefined || c === undefined) continue;
    const a = course[k - 1] ?? b;
    const d = course[k + 2] ?? c;
    const steps = Math.max(1, Math.ceil(Math.hypot(c.x - b.x, c.z - b.z) / STEP_M));
    for (let i = 0; i < steps; i += 1) {
      const t = i / steps;
      const ease = t * t * (3 - 2 * t);
      const from = b.widthM ?? widthM;
      out.push({
        x: spline(a.x, b.x, c.x, d.x, t),
        z: spline(a.z, b.z, c.z, d.z, t),
        width: from + ((c.widthM ?? widthM) - from) * ease,
      });
    }
  }
  const last = course[course.length - 1];
  if (last !== undefined) out.push({ x: last.x, z: last.z, width: last.widthM ?? widthM });
  return out;
}

/** The river's centre line, west to east, in city metres. */
export const RIVER_LINE: readonly RiverPoint[] = sample();

/**
 * Whether a city point is in the river. A positive `margin` counts that many
 * metres of bank as water; a negative one asks for a point well clear of it.
 */
export function onRiver(x: number, z: number, margin = 0): boolean {
  /* Asked of every tree on the map, so the far points are turned away on one sum. */
  return RIVER_LINE.some((point) => {
    const reach = point.width / 2 + margin;
    const dx = point.x - x;
    if (reach <= 0 || dx >= reach || dx <= -reach) return false;
    const dz = point.z - z;
    return dx * dx + dz * dz < reach * reach;
  });
}
