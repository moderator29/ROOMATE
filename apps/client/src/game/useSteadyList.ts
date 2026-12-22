/**
 * The same list as last time, for as long as it says the same thing.
 *
 * What stands in the flat is worked out from numbers that drift all the
 * time: the mess comes from a cleanliness that falls a hair every game
 * minute. A new list with the same things in it made the flat merge every
 * prop it has again, a stall every couple of seconds for as long as anybody
 * played, for a picture that had not changed.
 */

import { useState } from 'react';

function sameThing(a: object, b: object): boolean {
  if (a === b) return true;
  const mine = Object.entries(a);
  const theirs = new Map<string, unknown>(Object.entries(b));
  return (
    mine.length === theirs.size &&
    mine.every(([key, value]) => theirs.has(key) && Object.is(value, theirs.get(key)))
  );
}

/** Whether two lists hold the same things in the same order, a field deep. */
export function sameList(a: readonly object[], b: readonly object[]): boolean {
  return (
    a.length === b.length &&
    a.every((one, i) => {
      const other = b[i];
      return other !== undefined && sameThing(one, other);
    })
  );
}

export function useSteadyList<T extends object>(list: readonly T[]): readonly T[] {
  const [kept, setKept] = useState(list);
  if (kept === list || sameList(kept, list)) return kept;
  setKept(list);
  return list;
}
