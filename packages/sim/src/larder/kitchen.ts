/**
 * Where you have to be standing to cook.
 *
 * A kitchen that works from the menu screen is a spreadsheet. Cooking
 * happens at an appliance the raccoon has walked to, so this answers one
 * question — is the cooker in reach — from the same list of things in reach
 * that the action button already reads.
 *
 * Pure: it takes positions and object ids, never a scene or a store.
 */

import { APPLIANCES, appliance, type ApplianceId } from '@roomate/content';
import type { Interactable } from '../interact/interact.js';

/** Whether a named appliance is among the things in reach. */
export function applianceInReach(
  nearby: readonly Pick<Interactable, 'objectId' | 'distance'>[],
  id: ApplianceId,
): boolean {
  const def = appliance(id);
  return nearby.some(
    (entry) => entry.objectId === def.objectId && entry.distance <= def.reach,
  );
}

/** The best appliance in reach, heat first, or undefined when none is. */
export function applianceAt(
  nearby: readonly Pick<Interactable, 'objectId' | 'distance'>[],
): ApplianceId | undefined {
  const heatFirst = [...APPLIANCES].sort((a, b) => Number(b.heats) - Number(a.heats));
  return heatFirst.find((def) => applianceInReach(nearby, def.id))?.id;
}
