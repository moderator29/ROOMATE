/**
 * Eating, and what a hungry day costs.
 *
 * Two halves, and they belong together:
 *
 * - **A meal is worth more than its parts.** A portion of a pot gives
 *   thirty hunger and a little mood; the raw tomato that went into it gives
 *   seven. That difference is the whole reason to walk to the cooker.
 * - **Hunger has consequences through the channel the needs model already
 *   has.** `stepNeeds` takes `rateScale` and `gainPerHour`; an empty stomach
 *   fills both in, so energy, hygiene and company all drain faster and mood
 *   sags while a raccoon goes without. Nothing new was bolted on: a hungry
 *   raccoon is simply a raccoon whose day is harder.
 */

import {
  COOKED_HUNGER_PER_UNIT,
  foodFor,
  LARDER_TUNING,
  mealDef,
  NEEDS,
  recipe,
  type NeedKey,
} from '@roomate/content';
import { applyNeedDeltas, type NeedModifiers, type Needs } from '../needs/needs.js';
import { lineById, LARDER_REFUSAL, takeOut, type Larder } from './larder.js';
import { lineLife } from './spoilage.js';
import { portionValue } from './cooking.js';

export const EAT_REFUSAL = {
  full: 'Too full. It would be a waste.',
} as const;

export interface EatDone {
  readonly ok: true;
  readonly larder: Larder;
  readonly needs: Needs;
  readonly itemId: string;
  /** Hunger it actually gave, after the meters were clamped. */
  readonly hunger: number;
  readonly sanity: number;
  /** Portions of this line left afterwards. */
  readonly left: number;
  /** Whether it was a cooked meal rather than something raw. */
  readonly cooked: boolean;
}

export type EatResult = EatDone | { readonly ok: false; readonly reason: string };

/** What one portion of this id gives, cooked or raw. */
export function portionOf(
  itemId: string,
): { readonly hunger: number; readonly sanity: number; readonly cooked: boolean } | undefined {
  const meal = mealDef(itemId);
  if (meal !== undefined) {
    const def = recipe(meal.recipeId);
    if (def === undefined) return undefined;
    return { ...portionValue(def, meal.grade), cooked: true };
  }
  const food = foodFor(itemId);
  if (food === undefined) return undefined;
  return { hunger: food.rawHunger, sanity: 0, cooked: false };
}

/**
 * Eat one portion out of the kitchen.
 *
 * Refuses a spoiled line — that is what the bin is for — and refuses when
 * hunger is already full, so the last bowl of a good pot is never spent for
 * nothing.
 */
export function eat(larder: Larder, needs: Needs, lineId: number, day: number): EatResult {
  const line = lineById(larder, lineId);
  if (line === undefined) return { ok: false, reason: LARDER_REFUSAL.notFound };
  const life = lineLife(larder, line, day);
  if (life === undefined) return { ok: false, reason: LARDER_REFUSAL.notFound };
  if (life.state === 'spoiled') return { ok: false, reason: LARDER_REFUSAL.turned };

  const portion = portionOf(line.itemId);
  if (portion === undefined) return { ok: false, reason: LARDER_REFUSAL.notFood };
  if (needs.hunger >= NEEDS.max) return { ok: false, reason: EAT_REFUSAL.full };

  const after = applyNeedDeltas(needs, { hunger: portion.hunger, sanity: portion.sanity });
  const gone = takeOut(larder, lineId, 1);
  if (!gone.ok) return { ok: false, reason: gone.reason };

  return {
    ok: true,
    larder: gone.larder,
    needs: after,
    itemId: line.itemId,
    hunger: Math.round(after.hunger - needs.hunger),
    sanity: Math.round(after.sanity - needs.sanity),
    left: gone.line.count,
    cooked: portion.cooked,
  };
}

/**
 * How badly hunger is biting, 0 to 1.
 *
 * Zero at `strainBelow` and above, one at an empty stomach, straight line in
 * between: there is no cliff a player can fall off without warning.
 */
export function hungerStrainFactor(hunger: number): number {
  const line = LARDER_TUNING.strainBelow;
  if (hunger >= line) return 0;
  return Math.min(1, Math.max(0, (line - hunger) / line));
}

/**
 * The modifiers a hungry raccoon's day runs under.
 *
 * Fed straight into `stepNeeds`, which is the one place need decay happens.
 * An empty stomach makes everything else harder; a full one changes nothing
 * at all, so this is free to call every tick.
 */
export function hungerStrain(needs: Needs): NeedModifiers {
  const factor = hungerStrainFactor(needs.hunger);
  if (factor === 0) return {};
  const rateScale: Partial<Record<NeedKey, number>> = {};
  for (const [key, worst] of Object.entries(LARDER_TUNING.strainScale)) {
    rateScale[key as NeedKey] = 1 + (worst - 1) * factor;
  }
  return {
    rateScale,
    gainPerHour: { sanity: -LARDER_TUNING.hungrySanityPerHour * factor },
  };
}

/**
 * Hunger points the kitchen is holding.
 *
 * A cooked portion is counted at what it gives. Raw shopping is counted at
 * what it becomes — `COOKED_HUNGER_PER_UNIT`, the recipe book's own average
 * — because a shelf of rice and tomatoes is two days of dinner and counting
 * it at what a raw tomato gives would tell a well-stocked player they are
 * about to starve. Anything that cannot go in a pot is counted raw.
 */
export function hungerInStock(larder: Larder, day: number): number {
  let total = 0;
  for (const line of larder.inventory.items) {
    const life = lineLife(larder, line, day);
    if (life === undefined || life.state === 'spoiled') continue;
    const portion = portionOf(line.itemId);
    if (portion === undefined) continue;
    const cookable = !portion.cooked && (foodFor(line.itemId)?.tags.length ?? 0) > 0;
    total += (cookable ? COOKED_HUNGER_PER_UNIT : portion.hunger) * line.count;
  }
  return total;
}

/**
 * Roughly how many days of food are in, to one decimal.
 *
 * Measured against what a day actually takes — `LARDER_TUNING.hungerPerDay`,
 * which is derived from the need's own decay — so this number cannot drift
 * from the simulation that empties the meter.
 */
export function foodDaysIn(larder: Larder, day: number): number {
  return Math.round((hungerInStock(larder, day) / LARDER_TUNING.hungerPerDay) * 10) / 10;
}
