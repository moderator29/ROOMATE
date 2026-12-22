/**
 * Nobody goes through a building to get back to their walk.
 *
 * A route is planned along the pavement and over the crossings, and was right.
 * People were taken off it: somebody who had stopped to talk or queue went
 * straight at the place the routine had reached meanwhile, and somebody who
 * had been stepped aside was drawn at that same sideways offset round the
 * next corner, which is a wall. A third way in was a line of people waiting
 * back along the way they came, when that was out of a door. Over 90 seconds round the Late Shelf two
 * dozen people walked through a block, some of them out through the shop
 * and past its keeper (22 December).
 */

import { CROWD } from '@roomate/content';
import type { Point } from '../navigate.js';
import {
  arcPath,
  nearestPointOn,
  pathLength,
  poseAlong,
  type CrowdBuilding,
  type CrowdWay,
} from './ground.js';

const inside = (box: CrowdBuilding, { x, z }: Point): boolean =>
  x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1;

const spans = new WeakMap<CrowdWay, CrowdBuilding>();

/** Everything a ring's buildings cover, so a street of a hundred is asked about block by block. */
function spanOf(way: CrowdWay): CrowdBuilding {
  const known = spans.get(way);
  if (known !== undefined) return known;
  const built = way.built ?? [];
  const span = {
    x0: Math.min(...built.map((box) => box.x0)),
    x1: Math.max(...built.map((box) => box.x1)),
    z0: Math.min(...built.map((box) => box.z0)),
    z1: Math.max(...built.map((box) => box.z1)),
  };
  spans.set(way, span);
  return span;
}

/** How much of the line from one point to another is walked before the building, or null if it misses it. */
function reaches(box: CrowdBuilding, from: Point, to: Point): number | null {
  let enter = 0;
  let leave = 1;
  for (const [a, d, low, high] of [
    [from.x, to.x - from.x, box.x0, box.x1],
    [from.z, to.z - from.z, box.z0, box.z1],
  ] as const) {
    if (Math.abs(d) < 1e-9) {
      if (a <= low || a >= high) return null;
      continue;
    }
    const one = (low - a) / d;
    const two = (high - a) / d;
    enter = Math.max(enter, Math.min(one, two));
    leave = Math.min(leave, Math.max(one, two));
  }
  return enter < leave ? enter : null;
}

/**
 * Where somebody whose place is `plan`, and who has been moved to `at`, may
 * be: as far towards `at` as the first wall. Whoever has their place inside
 * a building, a keeper in the doorway, is left alone.
 */
export function shortOfWalls(ways: readonly CrowdWay[], plan: Point, at: Point): Point {
  let share = 1;
  for (const way of ways) {
    if (!inside(spanOf(way), at)) continue;
    for (const box of way.built ?? []) {
      if (!inside(box, at)) continue;
      if (inside(box, plan)) return at;
      share = Math.min(share, reaches(box, plan, at) ?? 1);
    }
  }
  if (share === 1) return at;
  return { x: plan.x + (at.x - plan.x) * share, z: plan.z + (at.z - plan.z) * share };
}

/** From one place on the pavement to another: straight, or round the block when a building is in the way. */
export function wayBack(ways: readonly CrowdWay[], from: Point, to: Point): readonly Point[] {
  const block = ways.find(
    (way) =>
      reaches(spanOf(way), from, to) !== null &&
      way.built?.some(
        (box) => !inside(box, from) && !inside(box, to) && reaches(box, from, to) !== null,
      ),
  );
  if (block === undefined) return [from, to];
  const round = arcPath(
    block,
    nearestPointOn(block, from.x, from.z),
    nearestPointOn(block, to.x, to.z),
  );
  /* From between two of the ring's points: on to the next, not back to the nearer one first. */
  const [first, second] = round;
  const past =
    first !== undefined &&
    second !== undefined &&
    Math.hypot(second.x - from.x, second.z - from.z) <
      Math.hypot(second.x - first.x, second.z - first.z);
  return [from, ...(past ? round.slice(1) : round), to];
}

/** `share` of the way back, 0 to 1. */
export function partWayBack(
  ways: readonly CrowdWay[],
  from: Point,
  to: Point,
  share: number,
): Point {
  const path = wayBack(ways, from, to);
  const { x, z } = poseAlong(path, pathLength(path) * share);
  return { x, z };
}

/** Where to head for next on the way back: the first corner still ahead, or the place itself. */
export function headingBack(ways: readonly CrowdWay[], from: Point, to: Point): Point {
  const { cornerMetres } = CROWD.wayBack;
  const [, ...ahead] = wayBack(ways, from, to);
  return ahead.find(({ x, z }) => Math.hypot(x - from.x, z - from.z) > cornerMetres) ?? to;
}
