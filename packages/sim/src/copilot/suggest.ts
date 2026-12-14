/**
 * The chips at the top of Nosy's sheet, chosen from the player's situation
 * (`docs/design/COPILOT.md` §5).
 *
 * Each chip is a question Nosy can answer, so a tap always gets a real
 * answer. The rules read only the context the player chose to share: with
 * every switch off, Nosy still offers the general chips.
 */

import {
  CLOCK,
  COPILOT_SUGGESTIONS,
  COPILOT_TUNING,
  ECONOMY,
  RENT_WARNING_DAYS,
  SHIFTS,
  type CopilotSuggestionId,
  type PlacePurposeId,
} from '@roomate/content';
import { nextRentDay } from '../economy/household.js';
import { canTakeShift, shiftStanding } from '../work/shifts.js';
import type { PlaceSource } from './places.js';
import type { CopilotContext } from './types.js';

export interface CopilotSuggestion {
  readonly id: CopilotSuggestionId;
  readonly question: string;
}

const PAYS_AT_COUNTER: readonly PlacePurposeId[] = [
  'food',
  'goods',
  'clothes',
  'tools',
  'homeware',
  'wheels',
];

/** Rent due within the warning window, and the balance short of it. */
function rentPressing(context: CopilotContext): boolean {
  const money = context.money;
  if (money === undefined) return false;
  const due = nextRentDay(Math.max(context.clock.day, money.rentPaidThroughDay + 1));
  return due - context.clock.day <= RENT_WARNING_DAYS && money.balanceMinor < ECONOMY.rentAmount;
}

/** A shift calling now that this player could work. */
function workCalling(context: CopilotContext): boolean {
  return SHIFTS.some((shift) => {
    const standing = shiftStanding(shift, context.clock);
    if (standing !== 'open' && standing !== 'late') return false;
    const work = context.work;
    if (work === undefined) return true;
    const offer = canTakeShift(shift, { ...work, clock: context.clock, place: shift.placeId });
    return offer.ok;
  });
}

/**
 * The situations worth a quiet hint outside the sheet, most pressing first.
 * The general chips (eat, earn, move) are never hints: they are not about
 * anything happening now.
 */
export function pressingSuggestions(
  context: CopilotContext,
  source: PlaceSource,
): readonly CopilotSuggestionId[] {
  const out: CopilotSuggestionId[] = [];
  const here = context.placeId === undefined ? undefined : source.byId(context.placeId);
  if (here !== undefined && PAYS_AT_COUNTER.includes(here.purpose)) out.push('pay');
  if (rentPressing(context)) out.push('rent');
  if (workCalling(context)) out.push('jobsNow');
  return out;
}

/** Up to `COPILOT_TUNING.maxSuggestions` chips, most pressing first. */
export function suggestFor(
  context: CopilotContext,
  source: PlaceSource,
): readonly CopilotSuggestion[] {
  const picked: CopilotSuggestionId[] = [];
  const add = (id: CopilotSuggestionId): void => {
    if (!picked.includes(id)) picked.push(id);
  };

  for (const id of pressingSuggestions(context, source)) add(id);
  if (context.clock.day === CLOCK.startDay) add('move');
  for (const fallback of ['eat', 'earn', 'move'] as const) add(fallback);

  return picked
    .slice(0, COPILOT_TUNING.maxSuggestions)
    .map((id) => ({ id, question: COPILOT_SUGGESTIONS[id] }));
}
