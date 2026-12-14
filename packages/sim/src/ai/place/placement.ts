/**
 * The two rules for putting people in a place, indoors or out.
 *
 * 1. **A seat before standing.** Somebody tries the seats they would take, in
 *    order: first one with nobody sat right beside it (strangers leave a gap),
 *    then any free seat at all.
 * 2. **A density cap.** Standing, they take the first spot that is not too
 *    close to anybody else standing (`minGap`) and does not already have
 *    `maxNear` people within `radius`. No such spot: they are elsewhere.
 *
 * The rows come from `PEOPLE_PLACEMENT` in `packages/content`. The people in a
 * place (`apps/client/src/world/people/crowdPlan.ts`) and the street crowd's
 * posts (`../crowd/posts.ts`) both call these, so a pavement terrace gets
 * one answer. Pure and deterministic: no dice, only the order given.
 */

import type { PlacementRule } from '@roomate/content';
import type { Point } from '../navigate.js';

/** A seat somebody could take: where it is, and a key no two seats share. */
export interface SeatOption extends Point {
  readonly key: string;
}

/**
 * The first free seat in `options`, preferring one with no taken seat within
 * `rule.seatNeighbour` of it. Null when every seat is taken.
 */
export function seatFirst<S extends SeatOption>(
  options: readonly S[],
  taken: ReadonlySet<string>,
  sat: readonly Point[],
  rule: PlacementRule,
): S | null {
  const free = options.filter((option) => !taken.has(option.key));
  const apart = free.find((option) =>
    sat.every((other) => Math.hypot(other.x - option.x, other.z - option.z) >= rule.seatNeighbour),
  );
  return apart ?? free[0] ?? null;
}

/** Whether a spot has room by the rule, among the people already standing. */
export function hasRoom(spot: Point, standing: readonly Point[], rule: PlacementRule): boolean {
  let near = 0;
  for (const other of standing) {
    const d = Math.hypot(other.x - spot.x, other.z - spot.z);
    if (d < rule.minGap) return false;
    if (d < rule.radius) near += 1;
  }
  return near < rule.maxNear;
}

/**
 * The first of `tries` with room by the rule and not `blocked` (furniture,
 * walls, a stall), or null when none has.
 */
export function standAt<P extends Point>(
  tries: readonly P[],
  standing: readonly Point[],
  rule: PlacementRule,
  blocked: (spot: P) => boolean = () => false,
): P | null {
  return tries.find((spot) => !blocked(spot) && hasRoom(spot, standing, rule)) ?? null;
}
