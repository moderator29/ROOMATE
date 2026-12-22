/**
 * The ground a flatmate covers on an outing: out of Number 14 and along the
 * real pavement to the place's own door or counter, over the crossings, the
 * way the walking guide would send the player. The street and the map both
 * put him on this line, so he is in one place on both.
 */

import { HOME_UNIT, SEED_DISTRICT } from '@roomate/content';
import { footRoute, type CityPoint, type MateWhereabouts } from '@roomate/sim';
import { DOORS } from '../../map/registry.ts';
import { guidePlan, spotOf } from '../../nav/areas.ts';

export interface MatePath {
  readonly points: readonly CityPoint[];
  readonly metres: number;
  /** The way he looks once he is there, radians, 0 along +z. */
  readonly facing: number;
}

export interface MatePose extends CityPoint {
  readonly facing: number;
}

const heading = (from: CityPoint, to: CityPoint): number =>
  Math.atan2(to.x - from.x, to.z - from.z);

const paths = new Map<string, MatePath | null>();

function laid(place: string): MatePath | null {
  const plan = guidePlan(SEED_DISTRICT);
  const from = spotOf(HOME_UNIT);
  const to = spotOf(place);
  if (plan === null || from === null || to?.area !== SEED_DISTRICT) return null;
  const route = footRoute(plan.walk, from.at, to.at);
  const last = route?.points.at(-1);
  if (route === null || last === undefined) return null;
  /* At a counter or a door he looks at it; the square he came to look at. */
  const door = DOORS.get(place);
  return {
    points: route.points,
    metres: route.metres,
    facing: heading(last, door === undefined ? { x: 0, z: 0 } : door),
  };
}

/** The way from the building's door to a place, worked out the first time it is walked. */
export function matePath(place: string): MatePath | null {
  const known = paths.get(place);
  if (known !== undefined) return known;
  const made = laid(place);
  paths.set(place, made);
  return made;
}

/** Where he is along it. `gone` is 0 at Number 14 and 1 at the place, whichever way he is going. */
export function poseAlong(path: MatePath, gone: number, back: boolean): MatePose {
  let left = Math.max(0, Math.min(1, gone)) * path.metres;
  for (let k = 0; k + 1 < path.points.length; k += 1) {
    const a = path.points[k];
    const b = path.points[k + 1];
    if (a === undefined || b === undefined) break;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (left > length && k + 2 < path.points.length) {
      left -= length;
      continue;
    }
    const t = length === 0 ? 0 : Math.min(1, left / length);
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      facing: back ? heading(b, a) : heading(a, b),
    };
  }
  const only = path.points[0] ?? { x: 0, z: 0 };
  return { ...only, facing: path.facing };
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
