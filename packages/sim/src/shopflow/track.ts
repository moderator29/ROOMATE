/**
 * A person's afternoon in a place as a list of timed legs: walk from here
 * to there, or stand doing something. Read at any second for where they
 * are, which way they face and what they are doing. Pure.
 */

import type { FlowSpot } from '@roomate/content';
import { wayLength, type FloorPoint } from './route.js';

export type ShopActivity =
  'walk' | 'browse' | 'hold' | 'queue' | 'pay' | 'serve' | 'carry' | 'stack' | 'wait' | 'ride';

export interface Leg {
  readonly from: number;
  readonly to: number;
  readonly a: FlowSpot;
  /** Where the leg ends; the same spot for a leg stood still. */
  readonly b: FlowSpot;
  readonly activity: ShopActivity;
  /** Holding a picked-up item, or a stack of stock. */
  readonly carrying: string | null;
  /** The corners a walk turns at between `a` and `b`, round what stands in the way. */
  readonly via?: readonly FloorPoint[];
}

export interface ShopPose {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly level: number;
  /** Metres a second, for the gait. */
  readonly speed: number;
  readonly activity: ShopActivity;
  readonly carrying: string | null;
}

/** A walk from `a` to `b` starting at `from`, at `mps`, by way of the corners `via`. */
export function walkLeg(
  from: number,
  a: FlowSpot,
  b: FlowSpot,
  mps: number,
  carrying: string | null,
  activity: ShopActivity = 'walk',
  via: readonly FloorPoint[] = [],
): Leg {
  const metres = wayLength([a, ...via, b]);
  const leg = { from, to: from + metres / mps, a, b, activity, carrying };
  return via.length === 0 ? leg : { ...leg, via };
}

/** Where along a walk's way a fraction `k` of its length is, and which way that run heads. */
function along(way: readonly FloorPoint[], k: number): { x: number; z: number; facing: number } {
  let left = wayLength(way) * k;
  for (let i = 1; i < way.length; i += 1) {
    const p = way[i - 1];
    const q = way[i];
    if (p === undefined || q === undefined) continue;
    const run = Math.hypot(q.x - p.x, q.z - p.z);
    if (left <= run || i === way.length - 1) {
      const f = run <= 0 ? 1 : Math.min(1, left / run);
      return {
        x: p.x + (q.x - p.x) * f,
        z: p.z + (q.z - p.z) * f,
        facing: Math.atan2(q.x - p.x, q.z - p.z),
      };
    }
    left -= run;
  }
  const end = way[way.length - 1];
  return { x: end?.x ?? 0, z: end?.z ?? 0, facing: 0 };
}

/** Standing at `at` from `from` for `seconds`. */
export function standLeg(
  from: number,
  seconds: number,
  at: FlowSpot,
  activity: ShopActivity,
  carrying: string | null,
): Leg {
  return { from, to: from + seconds, a: at, b: at, activity, carrying };
}

/** Where a track has him at `t`: before it, at its start; after it, at its end. */
export function poseOn(legs: readonly Leg[], t: number): ShopPose | null {
  const first = legs[0];
  const last = legs[legs.length - 1];
  if (first === undefined || last === undefined || t < first.from || t > last.to) return null;
  const leg = legs.find((l) => t >= l.from && t <= l.to) ?? last;
  const span = leg.to - leg.from;
  const k = span <= 0 ? 1 : (t - leg.from) / span;
  const moving = leg.a.x !== leg.b.x || leg.a.z !== leg.b.z;
  const way = [leg.a, ...(leg.via ?? []), leg.b];
  const at = along(way, k);
  return {
    x: at.x,
    z: at.z,
    facing: moving ? at.facing : leg.b.facing,
    level: leg.b.level ?? 0,
    speed: moving && span > 0 ? wayLength(way) / span : 0,
    activity: leg.activity,
    carrying: leg.carrying,
  };
}
