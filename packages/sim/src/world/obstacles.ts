/**
 * Turn apartment data into the obstacle set the movement code uses.
 * Built once per room and shared by the client's prediction and the server's
 * validation, so both see exactly the same walls.
 */

import {
  MOVEMENT,
  blocksWalking,
  overheadPosts,
  standSpots,
  type InteriorDef,
  type WallDef,
} from '@roomate/content';
import { boxBounds, type Bounds, type Obstacles } from './collision.js';

/** A wall becomes a thin box along its run. Collision uses the full footprint. */
function wallBounds(wall: WallDef): Bounds[] {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const half = wall.thickness / 2;
  const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);

  const spanStart = horizontal ? Math.min(x1, x2) : Math.min(z1, z2);
  const spanEnd = horizontal ? Math.max(x1, x2) : Math.max(z1, z2);

  // Openings split the wall into the solid runs between them.
  const openings = [...(wall.openings ?? [])]
    .map((o) => ({ from: spanStart + o.at - o.width / 2, to: spanStart + o.at + o.width / 2 }))
    .sort((a, b) => a.from - b.from);

  const segments: { from: number; to: number }[] = [];
  let cursor = spanStart;
  for (const opening of openings) {
    if (opening.from > cursor) segments.push({ from: cursor, to: opening.from });
    cursor = Math.max(cursor, opening.to);
  }
  if (cursor < spanEnd) segments.push({ from: cursor, to: spanEnd });

  const fixed = horizontal ? z1 : x1;
  return segments.map((s) =>
    horizontal
      ? { minX: s.from, maxX: s.to, minZ: fixed - half, maxZ: fixed + half }
      : { minX: fixed - half, maxX: fixed + half, minZ: s.from, maxZ: s.to },
  );
}

/**
 * The walls and solid props of any interior, as boxes.
 *
 * It takes an `InteriorDef` rather than an `ApartmentDef` because a landing
 * is walked about in exactly the same way a flat is, and a second collision
 * builder for the building's shared parts would be two places for the same
 * bug to live.
 */
export function buildObstacles(apartment: InteriorDef): Obstacles {
  const boxes: Bounds[] = [];

  for (const wall of apartment.walls) {
    boxes.push(...wallBounds(wall));
  }

  /* Every piece of floor furniture, whatever its entry says (`footprint.ts`). */
  const spots = standSpots(apartment.objects);
  for (const object of apartment.objects) {
    for (const { x, z, halfM } of overheadPosts(object)) {
      boxes.push({ minX: x - halfM, maxX: x + halfM, minZ: z - halfM, maxZ: z + halfM });
    }
    if (!blocksWalking(object, spots, MOVEMENT.radius)) continue;
    boxes.push(boxBounds(object));
  }

  return {
    boxes,
    arena: { minX: 0, maxX: apartment.width, minZ: 0, maxZ: apartment.depth },
  };
}
