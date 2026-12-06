/**
 * What being hungry costs, and what a day of food is worth.
 *
 * The needs model already says what a need in trouble does: a critical need
 * drags sanity down, and `NeedModifiers.rateScale` lets anything speed a
 * need's decay up. This file does not invent a third mechanism — it tunes
 * those two, so an empty stomach makes the rest of the day harder through
 * the channel the simulation already has.
 *
 * The rules are in `packages/sim/src/larder/strain.ts`.
 */

import { NEEDS } from '../needs.js';
import { RECIPES, recipeUnits } from './recipes.js';

/**
 * What one thing out of the kitchen is worth once it has been cooked.
 *
 * Derived from the recipe book rather than chosen: every recipe's portions,
 * times what a portion gives, divided by the things it eats, averaged over
 * the book. Twenty-one hunger points a thing, today. It is what lets the
 * kitchen say "about two days of food in" about a shelf of raw shopping,
 * and it moves on its own when a recipe is retuned.
 */
export const COOKED_HUNGER_PER_UNIT =
  Math.round(
    (RECIPES.reduce((sum, def) => sum + (def.hunger * def.portions) / recipeUnits(def), 0) /
      RECIPES.length) *
      10,
  ) / 10;

export const LARDER_TUNING = {
  /**
   * Hunger below this and the day starts going wrong. It sits above the
   * complaint line on purpose: the warning comes before the penalty.
   */
  strainBelow: 40,
  /**
   * How much faster energy, hygiene and social drain on an empty stomach,
   * at the worst of it. Scaled in between, so there is no cliff.
   */
  strainScale: { energy: 1.8, hygiene: 1.35, social: 1.4 },
  /** Sanity lost per sim hour while hunger is in the complaint band. */
  hungrySanityPerHour: 1.5,
  /**
   * What a raccoon has to eat in a day, in hunger points.
   *
   * Derived, not chosen: hunger falls `NEEDS.decayPerHour.hunger` a sim hour,
   * so a day asks for twenty-four of those back. Everything in the food
   * economy is priced against this number, and the larder's own test fails
   * if the two ever drift apart.
   */
  hungerPerDay: NEEDS.decayPerHour.hunger * 24,
  /**
   * Portions it is sensible to keep ahead. Two days' worth is enough to
   * survive a bad morning and not enough to stop shopping.
   */
  stockDays: 2,
} as const;
