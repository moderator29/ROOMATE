/**
 * Dinner is made: the one place the cooking game meets the kitchen.
 *
 * The larder cooks the recipe, once, exactly as it did before there was a
 * game, and it is never told how the plate came out. A good plate and a
 * burnt one use up the same shopping and feed the flat the same. So does
 * walking out half way, which is a null plate. What the plate changes is
 * what a flatmate says about it.
 */

import { COOKING_LINES, type ApplianceId } from '@roomate/content';
import type { CookedPlate } from '@roomate/sim';
import { useLarder, type CookOutcomeResult } from '../../screens/larder/larderStore.ts';

export interface Served {
  readonly dinner: CookOutcomeResult;
  /** One flatmate's opinion, or null when he walked out before there was a plate. */
  readonly opinion: string | null;
}

export function serveUp(
  recipeId: string,
  at: ApplianceId,
  day: number,
  plate: CookedPlate | null,
): Served {
  const dinner = useLarder.getState().cookRecipe(recipeId, at, day);
  if (plate === null) return { dinner, opinion: null };
  const lines = COOKING_LINES[plate.fault ?? 'good'];
  const { golden, pale, burnt, over } = plate;
  return {
    dinner,
    opinion: lines[(golden + pale * 2 + burnt * 3 + over + day) % lines.length] ?? null,
  };
}
