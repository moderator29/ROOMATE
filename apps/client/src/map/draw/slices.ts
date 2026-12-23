/**
 * A long painting, cut where it may be put down and picked up again.
 *
 * A painter that takes a while is a generator: it yields between strokes. One
 * caller runs it to the end in one go (a small map, a place card); the big map
 * runs it a few milliseconds a frame, so a finger never waits for a city.
 */

export type Slices = Generator<undefined, void, undefined>;

/** All of it, now. */
export function paintAll(slices: Slices): void {
  while (slices.next().done !== true);
}

/** As much as fits before `until`, by `now`. True when it is finished. */
export function paintUntil(slices: Slices, until: number, now: () => number): boolean {
  do {
    if (slices.next().done === true) return true;
  } while (now() < until);
  return false;
}
