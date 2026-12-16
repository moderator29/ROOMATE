/**
 * The one thing most worth doing right now.
 *
 * A player who opens pause because they are lost gets one sentence, never a
 * list. It reads the live flat the way `adviceFor` reads a finished day, in
 * the same order the flat punishes things: the raccoon first, then the state
 * of the place, then the money. Pure, and every threshold comes from the
 * tuning in `@roomate/content` rather than a number typed in here.
 */

import { ECONOMY, NEEDS, NEED_DISPLAY, NEED_KEYS, type NeedKey } from '@roomate/content';
import type { Needs } from '@roomate/sim';

export type NextStep =
  | { readonly kind: 'need'; readonly need: NeedKey }
  | { readonly kind: 'clean' }
  | { readonly kind: 'chores' }
  | { readonly kind: 'rent' }
  | { readonly kind: 'none' };

export interface NextStepInput {
  readonly needs: Needs;
  /** The flat, 0 to 100, higher is cleaner. */
  readonly cleanliness: number;
  /** What is in the jar, in minor units. */
  readonly balance: number;
  /** This home's weekly rent, by its tier. Left out, the shared flat's. */
  readonly rentMinor?: number;
}

/** The lowest meter, and how low it is. */
function worstNeed(needs: Needs): { readonly need: NeedKey; readonly value: number } {
  let worst: NeedKey = 'hunger';
  let value = Number.POSITIVE_INFINITY;
  for (const key of NEED_KEYS) {
    const reading = needs[key];
    if (reading < value) {
      value = reading;
      worst = key;
    }
  }
  return { need: worst, value };
}

export function nextStep(input: NextStepInput): NextStep {
  const worst = worstNeed(input.needs);
  if (worst.value < NEEDS.complainBelow) return { kind: 'need', need: worst.need };
  if (input.cleanliness < ECONOMY.grimyBelow) return { kind: 'clean' };
  if (input.cleanliness < ECONOMY.messyBelow) return { kind: 'chores' };
  if (input.balance < (input.rentMinor ?? ECONOMY.rentAmount)) return { kind: 'rent' };
  return { kind: 'none' };
}

/** What a need is called on screen, for the line that names one. */
export function needLabel(need: NeedKey): string {
  return NEED_DISPLAY[need].label;
}
