/**
 * Somewhere to stand.
 *
 * A place in the world graph says where its arrival is in its own metres,
 * and the street generator decides, separately, where the buildings go. The
 * two never met: travelling to Block D put the raccoon inside the building
 * the generator had put on that spot, with the camera inside its walls and
 * nothing on screen but a yellow wall. This is where they meet.
 *
 * A landing already clear of every box is returned as it is. One that is
 * not is moved to the nearest clear point, searched outward in rings so the
 * nearest wins, and always inside the arena. Deterministic: the same street
 * and the same point give the same answer on every device.
 */

import type { Bounds } from './types.js';

export interface LandingSearch {
  /** How far a standing raccoon keeps from any wall, metres. */
  readonly clearanceM: number;
  /** The gap between one ring of candidates and the next, metres. */
  readonly stepM: number;
  /** How far out to look before giving up, metres. */
  readonly maxM: number;
  /** Candidates per ring. */
  readonly directions: number;
}

function inside(x: number, z: number, box: Bounds, margin: number): boolean {
  return (
    x > box.minX - margin && x < box.maxX + margin && z > box.minZ - margin && z < box.maxZ + margin
  );
}

function clear(
  x: number,
  z: number,
  boxes: readonly Bounds[],
  arena: Bounds,
  margin: number,
): boolean {
  if (x < arena.minX + margin || x > arena.maxX - margin) return false;
  if (z < arena.minZ + margin || z > arena.maxZ - margin) return false;
  return boxes.every((box) => !inside(x, z, box, margin));
}

/**
 * The point itself if a raccoon can stand there, else the nearest point it
 * can, else null when nothing within `maxM` is clear.
 */
export function clearLanding(
  point: { readonly x: number; readonly z: number },
  obstacles: { readonly boxes: readonly Bounds[]; readonly arena: Bounds },
  search: LandingSearch,
): { readonly x: number; readonly z: number } | null {
  const { boxes, arena } = obstacles;
  const margin = search.clearanceM;
  if (clear(point.x, point.z, boxes, arena, margin)) return { x: point.x, z: point.z };
  for (let radius = search.stepM; radius <= search.maxM + 1e-9; radius += search.stepM) {
    for (let i = 0; i < search.directions; i += 1) {
      const angle = (i / search.directions) * Math.PI * 2;
      const x = point.x + Math.cos(angle) * radius;
      const z = point.z + Math.sin(angle) * radius;
      if (clear(x, z, boxes, arena, margin)) return { x, z };
    }
  }
  return null;
}
