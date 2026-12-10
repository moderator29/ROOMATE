/**
 * When a map cannot be drawn from above.
 *
 * The building view asks for the inside of Number 14, and the answer is
 * three floors that stand on exactly the same ground. Drawn as a plan they
 * are one rectangle with three names fighting over it — which is what the
 * map screen showed: an empty box with a number in the corner, on a screen
 * a player can reach. `docs/FEEL.md` section 10 does not allow that.
 *
 * A stack is not a plan, so it is not drawn as one. This decides which it
 * is, and the only rule it needs is whether the places lie on top of each
 * other: a floor plan has rooms side by side, a building has floors above
 * one another, and the first is the only one a view from above can show.
 */

import type { MapPlace } from '@roomate/content';

/** The ground a place covers, or null when it has no footprint at all. */
function groundOf(place: MapPlace): readonly [number, number, number, number] | null {
  if (place.rect === null) return null;
  return [place.rect.x[0], place.rect.x[1], place.rect.z[0], place.rect.z[1]];
}

/** How much of the smaller of two footprints the two of them share. */
function sharedShare(
  a: readonly [number, number, number, number],
  b: readonly [number, number, number, number],
): number {
  const width = Math.min(a[1], b[1]) - Math.max(a[0], b[0]);
  const depth = Math.min(a[3], b[3]) - Math.max(a[2], b[2]);
  if (width <= 0 || depth <= 0) return 0;
  const smaller = Math.min((a[1] - a[0]) * (a[3] - a[2]), (b[1] - b[0]) * (b[3] - b[2]));
  return smaller <= 0 ? 0 : (width * depth) / smaller;
}

/** Two places on the same ground, give or take a wall's thickness. */
const SAME_GROUND = 0.9;

/**
 * Whether these places stand on top of each other rather than beside each
 * other.
 *
 * Two or more places, every one of them overlapping every other by nearly
 * all of its footprint. One place is never a stack: a single room is a plan
 * with one room on it.
 */
export function isStack(places: readonly MapPlace[]): boolean {
  if (places.length < 2) return false;
  const grounds: (readonly [number, number, number, number])[] = [];
  for (const place of places) {
    const ground = groundOf(place);
    if (ground === null) return false;
    grounds.push(ground);
  }
  for (let i = 0; i < grounds.length; i += 1) {
    for (let j = i + 1; j < grounds.length; j += 1) {
      const a = grounds[i];
      const b = grounds[j];
      if (a === undefined || b === undefined) return false;
      if (sharedShare(a, b) < SAME_GROUND) return false;
    }
  }
  return true;
}
