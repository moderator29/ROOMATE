/**
 * The way back to a walk without going through a building.
 *
 * Somebody who stopped to talk or queue has to catch their own routine up,
 * and went straight at it: over 90 seconds round the Late Shelf at eleven,
 * two dozen people walked through a block, some of them out through the shop
 * and past its keeper (22 December). Where the straight line crosses the
 * buildings, they go round by the pavement.
 */

import { CROWD } from '@roomate/content';
import type { Point } from '../navigate.js';
import { arcPath, nearestPointOn, pathLength, poseAlong, type CrowdWay } from './ground.js';

interface Box {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

const boxes = new WeakMap<CrowdWay, Box>();

/** The buildings a ring of pavement goes round. */
function builtUp(way: CrowdWay): Box {
  const known = boxes.get(way);
  if (known !== undefined) return known;
  const inset = CROWD.pavementInsetM;
  const xs = way.points.map((point) => point.x);
  const zs = way.points.map((point) => point.z);
  const box = {
    x0: Math.min(...xs) + inset,
    x1: Math.max(...xs) - inset,
    z0: Math.min(...zs) + inset,
    z1: Math.max(...zs) - inset,
  };
  boxes.set(way, box);
  return box;
}

const inside = (box: Box, { x, z }: Point): boolean =>
  x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1;

/**
 * Where somebody meant to be at `plan`, and drawn at `at` while they ease
 * back to it, is drawn: along the front of the buildings, not among them.
 */
export function outOfBuildings(ways: readonly CrowdWay[], plan: Point, at: Point): Point {
  const box = ways.map(builtUp).find((one) => inside(one, at) && !inside(one, plan));
  if (box === undefined) return at;
  const { x, z } = at;
  const edges = [
    { x: box.x0, z },
    { x: box.x1, z },
    { x, z: box.z0 },
    { x, z: box.z1 },
  ];
  const far = (edge: Point): number => Math.hypot(edge.x - x, edge.z - z);
  return edges.reduce((best, edge) => (far(edge) < far(best) ? edge : best));
}

/** Whether the straight line between two points outside a box goes through it. */
function crosses(box: Box, from: Point, to: Point): boolean {
  let enter = 0;
  let leave = 1;
  for (const [a, d, low, high] of [
    [from.x, to.x - from.x, box.x0, box.x1],
    [from.z, to.z - from.z, box.z0, box.z1],
  ] as const) {
    if (Math.abs(d) < 1e-9) {
      if (a <= low || a >= high) return false;
      continue;
    }
    const one = (low - a) / d;
    const two = (high - a) / d;
    enter = Math.max(enter, Math.min(one, two));
    leave = Math.min(leave, Math.max(one, two));
  }
  return enter < leave;
}

/** From one place on the pavement to another: straight, or round the block when it is in the way. */
export function wayBack(ways: readonly CrowdWay[], from: Point, to: Point): readonly Point[] {
  const block = ways.find((way) => {
    const box = builtUp(way);
    return !inside(box, from) && !inside(box, to) && crosses(box, from, to);
  });
  if (block === undefined) return [from, to];
  const round = arcPath(
    block,
    nearestPointOn(block, from.x, from.z),
    nearestPointOn(block, to.x, to.z),
  );
  /* From between two of the ring's points, not back to the nearer one first. */
  const [first, second] = round;
  const onward =
    first !== undefined &&
    second !== undefined &&
    Math.hypot(second.x - from.x, second.z - from.z) <
      Math.hypot(second.x - first.x, second.z - first.z)
      ? round.slice(1)
      : round;
  return [from, ...onward, to];
}

/** A whole walk with every leg that cut through a block taken round it instead. */
export function roundBlocks(ways: readonly CrowdWay[], path: readonly Point[]): readonly Point[] {
  return path.flatMap((point, i) => {
    const before = path[i - 1];
    return before === undefined ? [point] : wayBack(ways, before, point).slice(1);
  });
}

/** `share` of the way back, 0 to 1. */
export function partWayBack(
  ways: readonly CrowdWay[],
  from: Point,
  to: Point,
  share: number,
): Point {
  const path = wayBack(ways, from, to);
  if (path.length === 2) {
    return { x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share };
  }
  const { x, z } = poseAlong(path, pathLength(path) * share);
  return { x, z };
}

/** Where to head for next on the way back: the first corner still ahead, or the place itself. */
export function headingBack(ways: readonly CrowdWay[], from: Point, to: Point): Point {
  const path = wayBack(ways, from, to);
  return path.slice(1).find((point) => Math.hypot(point.x - from.x, point.z - from.z) > 0.05) ?? to;
}
