/**
 * The shopping list: what the kitchen is short of, and what to use first.
 *
 * It is built from the recipes rather than from a wish list, so it only ever
 * asks for things that turn into dinner. A tag is listed once with the
 * largest shortfall any one recipe has, because buying a vegetable twice for
 * two recipes that each want one is how a list stops being trusted.
 */

import {
  LARDER_TUNING,
  RECIPES,
  shoppingPicks,
  type FoodTag,
  type RecipeDef,
} from '@roomate/content';
import type { OwnedItem } from '../items/owned.js';
import { allContents, type Larder } from './larder.js';
import { missingFor } from './cooking.js';
import { foodDaysIn } from './eating.js';
import { turningLines, useFirst } from './spoilage.js';

export interface ListEntry {
  readonly tag: FoodTag;
  /** How many to buy. */
  readonly count: number;
  /** The recipes waiting on it, in the book's order. */
  readonly forRecipes: readonly string[];
  /** A few things on the shelves that would do, best value first. */
  readonly picks: readonly string[];
}

export interface ShoppingList {
  readonly entries: readonly ListEntry[];
  /** What wants eating today, use-it-first. */
  readonly useFirst: readonly OwnedItem[];
  /** Roughly how many days of food are in. */
  readonly daysIn: number;
  /** Whether the kitchen is below the stock a sensible raccoon keeps. */
  readonly short: boolean;
}

export function shoppingList(
  larder: Larder,
  day: number,
  recipes: readonly RecipeDef[] = RECIPES,
): ShoppingList {
  const worst = new Map<FoodTag, number>();
  const waiting = new Map<FoodTag, string[]>();

  for (const def of recipes) {
    for (const gap of missingFor(larder, def, day)) {
      const held = worst.get(gap.tag) ?? 0;
      if (gap.short > held) worst.set(gap.tag, gap.short);
      const names = waiting.get(gap.tag) ?? [];
      names.push(def.id);
      waiting.set(gap.tag, names);
    }
  }

  const entries: ListEntry[] = [...worst.entries()].map(([tag, count]) => ({
    tag,
    count,
    forRecipes: waiting.get(tag) ?? [],
    picks: shoppingPicks(tag),
  }));

  const daysIn = foodDaysIn(larder, day);
  return {
    entries,
    useFirst: useFirst(larder, turningLines(larder, day), day),
    daysIn,
    short: daysIn < LARDER_TUNING.stockDays,
  };
}

/** Everything in, for the stock screen, use-it-first. */
export function stockOrder(larder: Larder, day: number): readonly OwnedItem[] {
  return useFirst(larder, allContents(larder), day);
}
