/**
 * Which parts of the HUD a new player has yet (`HUD_FIRST_MINUTE`). Pure: the
 * hook under it (`useFirstMinute.ts`) writes the answer on the page, and the
 * stylesheet does the rest.
 */

import { HUD_FIRST_MINUTE } from '@roomate/content';
import type { WelcomeStepId } from '../state/welcomeSteps.ts';

/** In the order they come in. An element's `data-due` names its own. */
export const HUD_PARTS = ['act', 'self', 'errand', 'phone', 'all'] as const;

export type HudPart = (typeof HUD_PARTS)[number];

/** The parts that are in once the tour stands at a step. No step, no tour: all of them. */
const IN_AT: Readonly<Partial<Record<WelcomeStepId, number>>> = {
  move: 0,
  interact: 1,
  needs: 2,
  quest: 3,
  interface: 4,
};

/** The parts still to come, in order: empty once the HUD is whole. */
export function partsToCome(step: WelcomeStepId | null, seconds: number): readonly HudPart[] {
  const taught = step === null ? HUD_PARTS.length : (IN_AT[step] ?? HUD_PARTS.length);
  const waited = HUD_PARTS.filter((part) => seconds >= HUD_FIRST_MINUTE[part]).length;
  return HUD_PARTS.slice(Math.max(taught, waited));
}
