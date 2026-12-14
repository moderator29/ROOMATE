/**
 * Cooking: ingredients in, a meal out, and a grade for how it went.
 *
 * Three rules this file keeps, and tests:
 *
 * - **A recipe you cannot cook says what you are missing**, in the words a
 *   player can shop with: not "ingredients missing" but "short of a
 *   vegetable and a flavour".
 * - **Doing it badly gives a worse meal, not a failure screen.** Making a
 *   hot recipe on a cold counter still produces dinner; it produces a plain
 *   one. Something on the turn still cooks; it caps the grade at good.
 * - **Nothing spoiled goes in the pot.** That is the one hard refusal, and
 *   it is why the kitchen warns before a thing turns rather than after.
 *
 * Ingredients are chosen use-it-first: whatever is closest to going off
 * goes in. A player who shops well is never punished by the kitchen
 * reaching past the wilting greens for the fresh ones.
 */

import {
  appliance,
  foodHasTag,
  mealItemId,
  MEAL_GRADE,
  type ApplianceId,
  type FoodTag,
  type MealGrade,
  type RecipeDef,
} from '@roomate/content';
import type { OwnedItem } from '../items/owned.js';
import { allContents, freeSlots, putAway, takeOut, type Larder } from './larder.js';
import { lineLife, useFirst } from './spoilage.js';

/** One slot of a recipe, filled from one line of the larder. */
export interface Pick {
  readonly tag: FoodTag;
  readonly lineId: number;
  readonly itemId: string;
  readonly count: number;
  /** Whether what went in was on the turn. One of these caps the grade. */
  readonly turning: boolean;
  /** What it had cost, pro-rated, so a meal knows what it is worth. */
  readonly paidMinor: number;
}

/** A slot a recipe cannot fill, and by how much. */
export interface Shortfall {
  readonly tag: FoodTag;
  readonly short: number;
}

export interface CookPlan {
  readonly ok: true;
  readonly picks: readonly Pick[];
  /** Capped by what went in, before the appliance has its say. */
  readonly grade: MealGrade;
  readonly ingredientsMinor: number;
}

export interface CookShort {
  readonly ok: false;
  readonly reason: string;
  readonly missing: readonly Shortfall[];
}

export const COOK_REFUSAL = {
  short: 'Not everything is in.',
  noRoom: 'Nowhere to put the pot down.',
} as const;

/** How much of a line is usable: nothing, if it has turned. */
function usable(larder: Larder, line: OwnedItem, day: number): number {
  const life = lineLife(larder, line, day);
  if (life === undefined || life.state === 'spoiled') return 0;
  return line.count;
}

/**
 * Work out what would go in the pot, without touching anything.
 *
 * This is what both the recipe tile and `cook` read, so the list a player
 * sees is the list that is actually used.
 */
export function cookPlan(larder: Larder, def: RecipeDef, day: number): CookPlan | CookShort {
  const left = new Map<number, number>();
  for (const line of allContents(larder)) left.set(line.id, usable(larder, line, day));

  /** How many usable things could fill this kind of slot. */
  const supply = (tag: FoodTag): number =>
    allContents(larder).reduce(
      (sum, line) => (foodHasTag(line.itemId, tag) ? sum + (left.get(line.id) ?? 0) : sum),
      0,
    );

  /*
   * Fill the tightest slot first.
   *
   * Use-it-first and multi-purpose food fight each other: a bunch of spring
   * onions is both a vegetable and a flavour, and if the vegetable slot
   * takes the last one because it is closest to going off, the flavour slot
   * then reports a kitchen short of something it is standing in. So the
   * slots are filled in order of how little slack each has, and within a
   * slot the least versatile thing goes in first — a carrot before a spring
   * onion, where both would do. It is not a full assignment solver, and it
   * does not need to be: a recipe has four slots at most.
   */
  const order = def.needs
    .map((slot, index) => ({ slot, index, slack: supply(slot.tag) - slot.count }))
    .sort((a, b) => a.slack - b.slack || a.index - b.index);

  /** How many of the recipe's other slots this food could also have filled. */
  const versatility = (itemId: string, tag: FoodTag): number =>
    def.needs.filter((slot) => slot.tag !== tag && foodHasTag(itemId, slot.tag)).length;

  const picks: Pick[] = [];
  const missing: (Shortfall & { readonly index: number })[] = [];

  for (const { slot, index } of order) {
    let wanted = slot.count;
    const candidates = [
      ...useFirst(
        larder,
        allContents(larder).filter(
          (line) => foodHasTag(line.itemId, slot.tag) && (left.get(line.id) ?? 0) > 0,
        ),
        day,
      ),
    ].sort((a, b) => versatility(a.itemId, slot.tag) - versatility(b.itemId, slot.tag));
    for (const line of candidates) {
      if (wanted === 0) break;
      const have = left.get(line.id) ?? 0;
      if (have === 0) continue;
      const take = Math.min(have, wanted);
      left.set(line.id, have - take);
      wanted -= take;
      const life = lineLife(larder, line, day);
      picks.push({
        tag: slot.tag,
        lineId: line.id,
        itemId: line.itemId,
        count: take,
        turning: life?.state === 'turning',
        // The price goes with the things, the same way `release` pro-rates it.
        paidMinor: Math.round((line.paidMinor / line.count) * take),
      });
    }
    if (wanted > 0) missing.push({ tag: slot.tag, short: wanted, index });
  }

  if (missing.length > 0) {
    return {
      ok: false,
      reason: COOK_REFUSAL.short,
      // Reported in the order the recipe lists its slots, not the order they
      // were filled: the player reads a recipe, not an allocator.
      missing: [...missing]
        .sort((a, b) => a.index - b.index)
        .map(({ tag, short }) => ({ tag, short })),
    };
  }

  return {
    ok: true,
    picks,
    grade: picks.some((pick) => pick.turning) ? 'good' : 'fine',
    ingredientsMinor: picks.reduce((sum, pick) => sum + pick.paidMinor, 0),
  };
}

/** Whether a recipe can be made from what is in, with nothing moved. */
export function canCook(larder: Larder, def: RecipeDef, day: number): boolean {
  return cookPlan(larder, def, day).ok;
}

/** What a recipe is short of, or an empty list when it can be made. */
export function missingFor(larder: Larder, def: RecipeDef, day: number): readonly Shortfall[] {
  const plan = cookPlan(larder, def, day);
  return plan.ok ? [] : plan.missing;
}

export interface CookDone {
  readonly ok: true;
  readonly larder: Larder;
  readonly itemId: string;
  readonly recipeId: string;
  readonly grade: MealGrade;
  readonly portions: number;
  /** Sim minutes it took. The caller moves its own clock on by this. */
  readonly minutes: number;
  readonly used: readonly Pick[];
  /** What the ingredients had cost. The meal carries it, for an honest loss. */
  readonly ingredientsMinor: number;
  /** Whether the grade was held back for want of heat. */
  readonly coldCooked: boolean;
}

export type CookResult = CookDone | CookShort;

/**
 * Make it.
 *
 * The grade is the lower of what went in and what it was made on: a fine
 * set of ingredients on a cold counter is a plain meal, and that is a
 * worse dinner rather than a refusal.
 */
export function cook(
  larder: Larder,
  def: RecipeDef,
  applianceId: ApplianceId,
  day: number,
): CookResult {
  const plan = cookPlan(larder, def, day);
  if (!plan.ok) return plan;

  const used = appliance(applianceId);
  const wantsHeat = appliance(def.appliance).heats;
  const coldCooked = wantsHeat && !used.heats;
  const grade: MealGrade = coldCooked ? 'plain' : plan.grade;

  let next = larder;
  for (const pick of plan.picks) {
    const gone = takeOut(next, pick.lineId, pick.count);
    if (!gone.ok) return { ok: false, reason: gone.reason, missing: [] };
    next = gone.larder;
  }

  /*
   * Leftovers go in the cold where they keep longest, and on the shelf when
   * the cold is full. Every recipe eats at least as many things as it makes
   * — the content test holds that — so the room the ingredients freed is
   * always enough and this cannot strand a finished pot.
   */
  const place = freeSlots(next, 'chiller') >= def.portions ? 'chiller' : 'shelf';
  if (freeSlots(next, place) < def.portions) {
    return { ok: false, reason: COOK_REFUSAL.noRoom, missing: [] };
  }

  const itemId = mealItemId(def.id, grade);
  const landed = putAway(
    next,
    { itemId, count: def.portions, place, paidMinor: plan.ingredientsMinor },
    day,
  );
  if (!landed.ok) return { ok: false, reason: landed.reason, missing: [] };

  return {
    ok: true,
    larder: landed.larder,
    itemId,
    recipeId: def.id,
    grade,
    portions: def.portions,
    minutes: def.minutes,
    used: plan.picks,
    ingredientsMinor: plan.ingredientsMinor,
    coldCooked,
  };
}

/** What one portion of a graded meal gives. Used by the tile and by eating. */
export function portionValue(
  def: RecipeDef,
  grade: MealGrade,
): {
  readonly hunger: number;
  readonly sanity: number;
} {
  const band = MEAL_GRADE[grade];
  return {
    hunger: Math.round(def.hunger * band.hunger),
    sanity: Math.round(def.sanity * band.sanity),
  };
}
