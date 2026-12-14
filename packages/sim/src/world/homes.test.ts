/**
 * The showcase homes, walked: every room reachable from the front door,
 * every seat, bed and cooker reachable, and the walls and furniture solid.
 * Lane 26; the homes are `packages/content/src/homes/`.
 */

import { describe, expect, it } from 'vitest';
import { HOME_INTERIORS, MOVEMENT, type InteriorDef } from '@roomate/content';
import { isWalkable, moveWithCollision, type Obstacles } from './collision.js';
import { buildObstacles } from './obstacles.js';

const STEP = 0.1;

/** Every cell centre a raccoon can stand on and get to from the door, flood-filled. */
function reachable(home: InteriorDef, obstacles: Obstacles): ReadonlySet<string> {
  const start = home.spawnPoints[0];
  if (start === undefined) return new Set();
  const key = (i: number, j: number): string => `${i},${j}`;
  const seen = new Set<string>();
  const queue: [number, number][] = [[Math.round(start.x / STEP), Math.round(start.z / STEP)]];
  while (queue.length > 0) {
    const next = queue.pop();
    if (next === undefined) break;
    const [i, j] = next;
    if (seen.has(key(i, j))) continue;
    if (!isWalkable(i * STEP, j * STEP, MOVEMENT.radius, obstacles)) continue;
    seen.add(key(i, j));
    queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return seen;
}

/** Whether any reachable cell is within `reach` of the point. */
function near(cells: ReadonlySet<string>, x: number, z: number, reach: number): boolean {
  for (const cell of cells) {
    const [i, j] = cell.split(',').map(Number);
    if (i === undefined || j === undefined) continue;
    if (Math.hypot(i * STEP - x, j * STEP - z) <= reach) return true;
  }
  return false;
}

for (const home of Object.values(HOME_INTERIORS)) {
  describe(`${home.name} is walkable`, () => {
    const obstacles = buildObstacles(home);
    const cells = reachable(home, obstacles);

    it('lets a raccoon in at the door', () => {
      expect(cells.size).toBeGreaterThan(100);
    });

    it('reaches every room from the front door', () => {
      for (const room of home.rooms) {
        const inside = [...cells].some((cell) => {
          const [i, j] = cell.split(',').map(Number);
          if (i === undefined || j === undefined) return false;
          const x = i * STEP;
          const z = j * STEP;
          return x > room.x[0] && x < room.x[1] && z > room.z[0] && z < room.z[1];
        });
        expect(inside, `${room.id} cannot be reached`).toBe(true);
      }
    });

    it('reaches every place to stand at an object', () => {
      for (const object of home.objects) {
        if (object.interactAt === undefined) continue;
        const { x, z } = object.interactAt;
        expect(near(cells, x, z, 0.35), `${object.id}'s spot cannot be reached`).toBe(true);
      }
    });

    it('stops a raccoon at every wall: nobody walks out except by the door', () => {
      const edge = 0.05;
      for (const cell of cells) {
        const [i, j] = cell.split(',').map(Number);
        if (i === undefined || j === undefined) continue;
        expect(i * STEP).toBeGreaterThan(edge);
        expect(i * STEP).toBeLessThan(home.width - edge);
        expect(j * STEP).toBeGreaterThan(edge);
        expect(j * STEP).toBeLessThan(home.depth - edge);
      }
    });

    it('does not let a raccoon walk through the bed, the sofa or the wardrobe', () => {
      for (const kind of ['bed', 'sofa', 'wardrobe', 'fridge'] as const) {
        for (const object of home.objects.filter((o) => o.kind === kind)) {
          const at = object.interactAt;
          if (at === undefined) continue;
          // Walk from the standing spot straight at the middle of the piece.
          let here = { x: at.x, z: at.z };
          const dx = object.x - at.x;
          const dz = object.z - at.z;
          const steps = 40;
          for (let s = 0; s < steps; s += 1) {
            here = moveWithCollision(here, dx / steps, dz / steps, MOVEMENT.radius, obstacles);
          }
          expect(
            Math.hypot(here.x - object.x, here.z - object.z),
            `walked into ${object.id}`,
          ).toBeGreaterThan(0.3);
        }
      }
    });
  });
}
