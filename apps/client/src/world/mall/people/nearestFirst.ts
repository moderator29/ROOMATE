/**
 * The mall's cast is larger than the crowd renderer's capacity, and the
 * renderer draws the first `capacity` people in its list. So the list is
 * kept nearest-first round the eye, with another floor counted as far, so
 * the restaurant or shop the camera is standing in is always full and the
 * people dropped are the ones across the atrium on another level.
 */

interface Placed {
  readonly x: number;
  readonly z: number;
  readonly floorY?: number | undefined;
}

/** How many metres away a storey up or down counts for, per metre of height. */
const STOREY_WEIGHT = 4;

export function nearestFirst<T extends Placed>(
  people: readonly T[],
  viewer: { readonly x: number; readonly z: number; readonly floorY?: number | undefined },
): T[] {
  const floor = viewer.floorY ?? 0;
  const ranked = people.map((person) => ({
    person,
    d:
      Math.hypot(person.x - viewer.x, person.z - viewer.z) +
      Math.abs((person.floorY ?? 0) - floor) * STOREY_WEIGHT,
  }));
  ranked.sort((a, b) => a.d - b.d);
  return ranked.map((entry) => entry.person);
}
