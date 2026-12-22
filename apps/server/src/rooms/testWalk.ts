/**
 * Finding a bot's way across an interior by the server's own walls, for the
 * tests that walk one. Nothing but tests imports it.
 */

import type { InteriorDef } from '@roomate/content';
import { buildObstacles, type Obstacles } from '@roomate/sim';
import { crossesAny } from './pose.js';

export const STEP = 0.2;

export function wallsOf(interior: InteriorDef): Obstacles {
  return buildObstacles({ ...interior, objects: [] });
}

export function inWall(walls: Obstacles, x: number, z: number): boolean {
  return walls.boxes.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
}

/** How far from a wall the bot keeps its centre, as a body with a radius does. */
const CLEAR = 0.25;

function grown(walls: Obstacles, by: number): Obstacles['boxes'] {
  return walls.boxes.map((box) => ({
    minX: box.minX - by,
    maxX: box.maxX + by,
    minZ: box.minZ - by,
    maxZ: box.maxZ + by,
  }));
}

/**
 * The cells from one spot to another across open floor, by the shortest
 * way that keeps a body's width from the walls. A path that grazes a wall
 * face proves nothing: no client can walk it, and a rounded coordinate
 * turns touching into crossing.
 */
export function pathBetween(
  interior: InteriorDef,
  walls: Obstacles,
  from: { x: number; z: number },
  to: { x: number; z: number },
): { x: number; z: number }[] {
  const wide = Math.ceil(interior.width / STEP);
  const deep = Math.ceil(interior.depth / STEP);
  const cell = (p: { x: number; z: number }): number =>
    Math.floor(p.z / STEP) * wide + Math.floor(p.x / STEP);
  const centre = (key: number): { x: number; z: number } => ({
    x: ((key % wide) + 0.5) * STEP,
    z: (Math.floor(key / wide) + 0.5) * STEP,
  });
  const goal = cell(to);
  const near = grown(walls, CLEAR);
  const tooClose = (x: number, z: number): boolean =>
    near.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
  const cameFrom = new Map<number, number>([[cell(from), -1]]);
  const queue = [cell(from)];
  for (let head = 0; head < queue.length && !cameFrom.has(goal); head += 1) {
    const key = queue[head] ?? 0;
    const cx = key % wide;
    const cz = Math.floor(key / wide);
    for (const [nx, nz] of [
      [cx + 1, cz],
      [cx - 1, cz],
      [cx, cz + 1],
      [cx, cz - 1],
    ] as const) {
      if (nx < 0 || nz < 0 || nx >= wide || nz >= deep) continue;
      const next = nz * wide + nx;
      const at = centre(next);
      if (cameFrom.has(next) || inWall(walls, at.x, at.z)) continue;
      // The thing being walked to may itself be against a wall: the last cell is let in.
      if (next !== goal && tooClose(at.x, at.z)) continue;
      cameFrom.set(next, key);
      queue.push(next);
    }
  }
  if (!cameFrom.has(goal)) throw new Error('no way across the floor with room for a body');
  const cells: { x: number; z: number }[] = [];
  for (let key = goal; key !== -1; key = cameFrom.get(key) ?? -1) cells.push(centre(key));
  cells.reverse();
  // As few straight legs as the walls allow, judged by the server's own test.
  const clearOf = grown(walls, CLEAR / 2);
  const legs: { x: number; z: number }[] = [];
  let here = from;
  let index = 0;
  const stops = [...cells, to];
  while (index < stops.length) {
    let far = index;
    for (let ahead = stops.length - 1; ahead > index; ahead -= 1) {
      const stop = stops[ahead];
      if (stop !== undefined && !crossesAny(here, stop, clearOf)) {
        far = ahead;
        break;
      }
    }
    const next = stops[far];
    if (next === undefined) break;
    legs.push(next);
    here = next;
    index = far + 1;
  }
  return legs;
}
