/**
 * When Nosy may raise one quiet hint beside its key
 * (`docs/design/COPILOT.md` §5): "do not constantly interrupt the player".
 *
 * Pure. The client supplies how long the player has been still, what else is
 * on screen and what was hinted already; this says yes or no and which one.
 */

import { COPILOT_TUNING, type CopilotSuggestionId } from '@roomate/content';
import type { SimClock } from '../clock/clock.js';

export interface HintLedger {
  /** Sim day and minute of the last hint, or null if there has been none. */
  readonly last: { readonly day: number; readonly minuteOfDay: number } | null;
  /** Hints already shown on `day`. */
  readonly shownToday: readonly CopilotSuggestionId[];
  /** The day `shownToday` belongs to. */
  readonly day: number;
}

export interface HintMoment {
  readonly clock: SimClock;
  /** The player's own "Hints" switch. */
  readonly hintsOn: boolean;
  /** Real seconds since the player last touched a control. */
  readonly stillSeconds: number;
  /** Anything else on screen: a toast, a prompt, a sheet, a speech line. */
  readonly busy: boolean;
  /** What is pressing now, most pressing first. */
  readonly pressing: readonly CopilotSuggestionId[];
}

const MINUTES_PER_DAY = 1440;

function minutesBetween(
  from: { readonly day: number; readonly minuteOfDay: number },
  to: SimClock,
): number {
  return (to.day - from.day) * MINUTES_PER_DAY + (to.minuteOfDay - from.minuteOfDay);
}

/** The hint to show now, or null. Never the same hint twice in one day. */
export function hintNow(moment: HintMoment, ledger: HintLedger): CopilotSuggestionId | null {
  if (!moment.hintsOn || moment.busy) return null;
  if (moment.stillSeconds < COPILOT_TUNING.hintAfterStillSeconds) return null;
  if (
    ledger.last !== null &&
    minutesBetween(ledger.last, moment.clock) < COPILOT_TUNING.hintGapSimMinutes
  ) {
    return null;
  }
  const shown = ledger.day === moment.clock.day ? ledger.shownToday : [];
  return moment.pressing.find((id) => !shown.includes(id)) ?? null;
}

/** The ledger after a hint was shown. */
export function recordHint(
  ledger: HintLedger,
  id: CopilotSuggestionId,
  clock: SimClock,
): HintLedger {
  const sameDay = ledger.day === clock.day;
  return {
    last: { day: clock.day, minuteOfDay: clock.minuteOfDay },
    day: clock.day,
    shownToday: [...(sameDay ? ledger.shownToday : []), id],
  };
}

export const EMPTY_HINT_LEDGER: HintLedger = { last: null, shownToday: [], day: 0 };
