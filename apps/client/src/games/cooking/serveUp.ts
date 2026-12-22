/**
 * Dinner is made: the one place the cooking game meets the kitchen.
 *
 * The larder cooks the recipe, once, exactly as it did before there was a
 * game, and it is never told how the plate came out. A good plate and a
 * burnt one use up the same shopping and feed the flat the same. So does
 * walking out half way: `serveUp` takes no plate, so there is nothing it
 * could do differently. What the plate changes is what a flatmate says.
 */

import { COOKING_LINES, type ApplianceId } from '@roomate/content';
import type { CookedPlate } from '@roomate/sim';
import { useLarder, type CookOutcomeResult } from '../../screens/larder/larderStore.ts';

/** One flatmate's opinion of a plate: about whatever most went wrong with it. */
export function opinionOf({ fault, golden, pale, burnt, over }: CookedPlate): string {
  const lines = COOKING_LINES[fault ?? 'good'];
  return lines[(golden + pale * 2 + burnt * 3 + over) % lines.length] ?? '';
}

export function serveUp(recipeId: string, at: ApplianceId, day: number): CookOutcomeResult {
  return useLarder.getState().cookRecipe(recipeId, at, day);
}
