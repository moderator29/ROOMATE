/**
 * Where a flatmate is on the ground, from where the timetable has him: the
 * street and the map both put him on the same line (`OUTING_PATHS`), so he is
 * in one place on both.
 */

import { OUTING_PATHS, type OutingPath } from '@roomate/content';
import type { CityPoint, MateWhereabouts } from '@roomate/sim';

export interface MatePose extends CityPoint {
  readonly facing: number;
}

export const matePath = (place: string): OutingPath | null => OUTING_PATHS[place] ?? null;

/** Where he is along it. `gone` is 0 at his own door and 1 at the place, whichever way he is going. */
export function poseAlong(path: OutingPath, gone: number, back: boolean): MatePose {
  const last = path.points.length - 1;
  let left = Math.max(0, Math.min(1, gone)) * path.metres;
  for (let k = 0; k < last; k += 1) {
    const [ax, az] = path.points[k] ?? [0, 0];
    const [bx, bz] = path.points[k + 1] ?? [ax, az];
    const length = Math.hypot(bx - ax, bz - az);
    if (left > length && k + 1 < last) {
      left -= length;
      continue;
    }
    const t = length === 0 ? 0 : Math.min(1, left / length);
    const way = back ? -1 : 1;
    return {
      x: ax + (bx - ax) * t,
      z: az + (bz - az) * t,
      facing: Math.atan2((bx - ax) * way, (bz - az) * way),
    };
  }
  return { x: 0, z: 0, facing: path.facing };
}

/**
 * Where he is out of doors, in the street's own metres: on his way, or stood
 * at a counter that is on the pavement. Null at home, on the stairs, and
 * inside a shop with a room of its own.
 */
export function onStreet(
  where: MateWhereabouts,
  hasRoom: (place: string) => boolean,
): MatePose | null {
  if (where.at === 'home' || where.at === 'stairs') return null;
  const path = matePath(where.outing.place);
  if (path === null) return null;
  if (where.at === 'way')
    return poseAlong(path, where.back ? 1 - where.gone : where.gone, where.back);
  if (hasRoom(where.outing.place)) return null;
  return { ...poseAlong(path, 1, false), facing: path.facing };
}
