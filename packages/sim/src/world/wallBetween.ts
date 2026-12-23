/**
 * Whether a wall stands between two places. A hand reaches round a door
 * frame and over a balcony's edge, never through a wall.
 */

import type { InteriorDef, WallDef } from '@roomate/content';
import type { Position } from './collision.js';

/** A thing this near a wall's faces hangs in the wall itself: a window, a door. */
const IN_THE_WALL_M = 0.01;

function stands(wall: WallDef, a: Position, b: Position): boolean {
  if (wall.kind === 'low') return false;
  const [dx, dz] = [wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]];
  const length = Math.hypot(dx, dz);
  if (length === 0) return false;
  const off = ({ x, z }: Position): number =>
    ((x - wall.from[0]) * dz - (z - wall.from[1]) * dx) / length;
  const [offA, offB] = [off(a), off(b)];
  const face = wall.thickness / 2 + IN_THE_WALL_M;
  if (Math.abs(offA) < face || Math.abs(offB) < face || offA > 0 === offB > 0) return false;
  const share = offA / (offA - offB);
  const [x, z] = [a.x + (b.x - a.x) * share, a.z + (b.z - a.z) * share];
  const along = ((x - wall.from[0]) * dx + (z - wall.from[1]) * dz) / length;
  if (along < 0 || along > length) return false;
  return !(wall.openings ?? []).some(({ at, width }) => Math.abs(along - at) < width / 2);
}

export function wallBetween(home: Pick<InteriorDef, 'walls'>, a: Position, b: Position): boolean {
  return home.walls.some((wall) => stands(wall, a, b));
}
