/**
 * Food goes off. This is the only thing that decides when.
 *
 * It is a function of sim days and of where the thing is kept, and of
 * nothing else — no wall clock, no timer, no random number. Replay the same
 * shopping on the same days and the same things are in the bin.
 *
 * The chiller buys roughly three times the life, applied to whatever is
 * left: a wilting bunch of greens moved into the cold is saved, and a
 * chilled thing left out on the shelf is suddenly in trouble. That is the
 * deliberate simplification — life is measured against where it is now,
 * not against a history of where it has been — and it reads the way a
 * player expects a fridge to work.
 */

import {
  foodFor,
  larderPlace,
  LARDER_PLACES,
  mealDef,
  SPOILAGE,
  type LarderPlaceId,
} from '@roomate/content';
import type { OwnedItem } from '../items/owned.js';
import { contentsOf, placeOfLine, takeOut, valueOf, type Larder } from './larder.js';

export type Freshness = 'fresh' | 'turning' | 'spoiled';

export interface FoodLife {
  readonly state: Freshness;
  /** Sim days since it was bought or cooked. */
  readonly ageDays: number;
  /** How long it keeps where it is now. */
  readonly lifeDays: number;
  /** Whole days left before it turns. Zero means today is the last of it. */
  readonly daysLeft: number;
}

/** How long this thing keeps in that cupboard, in sim days. */
export function keepsDays(itemId: string, place: LarderPlaceId): number | undefined {
  const factor = larderPlace(place).keepFactor;
  const meal = mealDef(itemId);
  if (meal !== undefined) return meal.keepsDays * factor;
  const food = foodFor(itemId);
  if (food === undefined) return undefined;
  return food.keepsDays * factor;
}

/**
 * The state of one thing on a given day.
 *
 * Undefined only when the id is not food at all, which the larder refuses to
 * hold in the first place.
 */
export function lifeOf(
  itemId: string,
  place: LarderPlaceId,
  acquiredDay: number,
  day: number,
): FoodLife | undefined {
  const lifeDays = keepsDays(itemId, place);
  if (lifeDays === undefined) return undefined;
  const ageDays = Math.max(0, day - acquiredDay);
  /*
   * Three quarters of the way through, or the last whole day, whichever
   * comes first. The second half matters: a bunch of greens keeps two days,
   * three quarters of two is a day and a half, and a warning that only
   * exists for half a day is a warning nobody ever sees. Every food now
   * spends at least one whole day asking to be used.
   */
  const turnsAt = Math.min(lifeDays * SPOILAGE.turningFrom, lifeDays - 1);
  const state: Freshness =
    ageDays >= lifeDays ? 'spoiled' : ageDays >= turnsAt ? 'turning' : 'fresh';
  return {
    state,
    ageDays,
    lifeDays,
    daysLeft: Math.max(0, Math.floor(lifeDays - ageDays)),
  };
}

/** The state of a line that is in the kitchen. */
export function lineLife(larder: Larder, line: OwnedItem, day: number): FoodLife | undefined {
  const place = placeOfLine(larder, line.id);
  if (place === undefined) return undefined;
  return lifeOf(line.itemId, place, line.acquiredDay, day);
}

function linesInState(larder: Larder, day: number, state: Freshness): readonly OwnedItem[] {
  return LARDER_PLACES.flatMap((place) =>
    contentsOf(larder, place.id).filter((line) => lineLife(larder, line, day)?.state === state),
  );
}

/** Everything that has gone off, oldest first. */
export function spoiledLines(larder: Larder, day: number): readonly OwnedItem[] {
  return linesInState(larder, day, 'spoiled');
}

/** Everything that wants using today, oldest first. This is the warning. */
export function turningLines(larder: Larder, day: number): readonly OwnedItem[] {
  return linesInState(larder, day, 'turning');
}

export interface SpoilClearance {
  readonly larder: Larder;
  /** The lines that went, as they were before they went. */
  readonly lost: readonly OwnedItem[];
  /** How many things, counting a stack as its portions. */
  readonly lostThings: number;
  /** What had been paid for them: the loss, in minor units. */
  readonly lostMinor: number;
  /** What finding it costs a raccoon's mood, capped. */
  readonly sanityCost: number;
}

/**
 * Throw out everything that has turned.
 *
 * The loss is named rather than hidden: the coins that were paid for it and
 * the knock to a raccoon who opened the chiller hoping for dinner. Spoiled
 * food is never silently deleted — a player is told what went and what it
 * had cost them.
 */
export function clearSpoiled(larder: Larder, day: number): SpoilClearance {
  const lost = spoiledLines(larder, day);
  let next = larder;
  for (const line of lost) {
    const gone = takeOut(next, line.id, line.count);
    if (gone.ok) next = gone.larder;
  }
  const lostThings = lost.reduce((sum, line) => sum + line.count, 0);
  return {
    larder: next,
    lost,
    lostThings,
    lostMinor: valueOf(lost),
    sanityCost: Math.min(SPOILAGE.sanityPerDayCap, lostThings * SPOILAGE.sanityPerSpoiled),
  };
}

/** Use-it-first order: whatever is closest to going off, then the oldest line. */
export function useFirst(
  larder: Larder,
  lines: readonly OwnedItem[],
  day: number,
): readonly OwnedItem[] {
  return [...lines].sort((a, b) => {
    const left = (line: OwnedItem): number => lineLife(larder, line, day)?.daysLeft ?? 0;
    return left(a) - left(b) || a.acquiredDay - b.acquiredDay || a.id - b.id;
  });
}
