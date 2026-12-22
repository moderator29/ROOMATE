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

export interface Spend {
  /** Stop once `now` has reached this. */
  readonly until: number;
  readonly now: () => number;
  /** Has what was drawn so far painted, so that the clock has it in. */
  readonly settle: () => void;
}

/**
 * This many strokes between one settling and the next. To settle costs a copy
 * of the sheet, so not every stroke; and what is left unsettled is a block for
 * later, so not all of them together.
 */
const SETTLE_EVERY = 6;

/** As much as fits before `until`. True when it is finished. */
export function paintUntil(slices: Slices, { until, now, settle }: Spend): boolean {
  do {
    for (let k = 0; k < SETTLE_EVERY; k += 1) {
      if (slices.next().done !== true) continue;
      settle();
      return true;
    }
    settle();
  } while (now() < until);
  return false;
}
