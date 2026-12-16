/**
 * The one strongest real reason to come back tomorrow (`RETURN_HOOKS`), read
 * off the real state. Pure: a rent hook only when rent really is close, a
 * streak hook only when there is a streak to keep.
 */

import { DAILY_STREAK, RETURN_HOOKS, type ReturnHookId } from '@roomate/content';

export interface ReturnState {
  /** A prank a friend or roommate has left in the flat, not yet seen. */
  readonly prankWaiting: boolean;
  /** Real days until rent is due, or null when none is owed. */
  readonly rentDueInDays: number | null;
  /** The real streak as it stands today. */
  readonly streak: number;
  /** Whether today has already been kept. */
  readonly keptToday: boolean;
}

export interface ReturnHook {
  readonly id: ReturnHookId;
  /** For `streak`: the count tomorrow would reach; for `rent-soon`: the days left. */
  readonly value: number | null;
}

export function returnHook(state: ReturnState): ReturnHook {
  if (state.prankWaiting) return { id: 'prank-waiting', value: null };
  if (
    state.rentDueInDays !== null &&
    state.rentDueInDays >= 0 &&
    state.rentDueInDays <= RETURN_HOOKS.rentSoonDays
  ) {
    return { id: 'rent-soon', value: state.rentDueInDays };
  }
  /* Tomorrow's count: one on from today's if today is kept, else today's own. */
  const tomorrow = state.keptToday ? state.streak + 1 : state.streak;
  const milestone = DAILY_STREAK.milestones.some((m) => m.days === tomorrow);
  if (tomorrow > 1 && (milestone || state.streak >= RETURN_HOOKS.streakWorthSaving)) {
    return { id: 'streak', value: tomorrow };
  }
  return { id: 'daily-gag', value: null };
}
