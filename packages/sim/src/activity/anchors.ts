/**
 * Finding a free station and walking to it.
 *
 * A place lists its anchors (Lane 27's place, or the stand-in until it
 * lands); a beat asks for a kind (`treadmill`). The first free one of that
 * kind is taken, so two raccoons never share a treadmill, and when every one
 * is busy the answer is to wait. The walk follows the place's aisles, so
 * nobody cuts through a weight bench on the way. Pure.
 */

import { anchorKind, type StandInAnchor, type StandInPoint } from '@roomate/content';

/** The first anchor of a kind that nobody holds, or null when they are all taken. */
export function freeAnchor(
  anchors: readonly StandInAnchor[],
  kind: string,
  taken: ReadonlySet<string>,
): StandInAnchor | null {
  for (const anchor of anchors) {
    if (anchorKind(anchor.id) === kind && !taken.has(anchor.id)) return anchor;
  }
  return null;
}

function nearestAisle(aisles: readonly number[], z: number): number {
  let best = aisles[0] ?? z;
  for (const aisle of aisles) if (Math.abs(aisle - z) < Math.abs(best - z)) best = aisle;
  return best;
}

/**
 * The path from one approach spot to another, along the aisles: out to the
 * nearest aisle, along it, across on the spine if the other spot is on a
 * different aisle, and in. Consecutive repeats are dropped.
 */
export function aisleRoute(
  aisles: readonly number[],
  spineX: number,
  from: StandInPoint,
  to: StandInPoint,
): readonly StandInPoint[] {
  const a = nearestAisle(aisles, from.z);
  const b = nearestAisle(aisles, to.z);
  const points: StandInPoint[] = [from, { x: from.x, z: a }];
  if (a !== b) points.push({ x: spineX, z: a }, { x: spineX, z: b });
  points.push({ x: to.x, z: b }, to);
  return points.filter((p, i) => {
    const prev = points[i - 1];
    return prev === undefined || Math.hypot(p.x - prev.x, p.z - prev.z) > 1e-6;
  });
}

/** Total length of a path, in metres. */
export function routeLength(points: readonly StandInPoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a !== undefined && b !== undefined) total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return total;
}

/** Where along a path a walker is after `distance` metres, and which way it faces (radians). */
export function alongRoute(
  points: readonly StandInPoint[],
  distance: number,
): { readonly x: number; readonly z: number; readonly facing: number; readonly done: boolean } {
  let left = Math.max(0, distance);
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a === undefined || b === undefined) continue;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const facing = Math.atan2(b.x - a.x, b.z - a.z);
    if (left <= length) {
      const t = length === 0 ? 1 : left / length;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, facing, done: false };
    }
    left -= length;
  }
  const last = points[points.length - 1] ?? { x: 0, z: 0 };
  const before = points[points.length - 2] ?? last;
  return {
    x: last.x,
    z: last.z,
    facing: Math.atan2(last.x - before.x, last.z - before.z),
    done: true,
  };
}
