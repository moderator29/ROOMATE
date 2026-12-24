/**
 * The minutes a journey promised, lived when it is over: his needs, the house
 * and the hour. The one way any journey spends them, whoever booked it.
 */

import { advanceMinutes, clockPhase, createClock } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { flatRunning, passInFlat } from '../state/feed.ts';
import { dayBegun, spendMinutes } from '../state/oneClock.ts';

/**
 * The clock a journey starts from.
 *
 * The flat's loop owns the clock while it is running, and it is the only
 * thing that runs it. Before a player has walked in, the store still holds
 * the opening minute of day one, which is not a time of day, so a journey
 * taken from the shell starts from the hour the flat itself would start at.
 */
export function clockNow(): { day: number; minuteOfDay: number } {
  const clock = useGameStore.getState().clock;
  if (clock.day === 1 && clock.minuteOfDay === 0) return createClock();
  return clock;
}

/** He was hungry on the way too: a journey is lived like any other minutes. */
export function spendJourney(minutes: number): void {
  if (flatRunning()) passInFlat(minutes);
  else if (dayBegun()) spendMinutes(minutes);
  else {
    const { day, minuteOfDay } = clockNow();
    const clock = advanceMinutes({ day, minuteOfDay }, minutes);
    useGameStore.getState().patch({ clock, phase: clockPhase(clock) });
  }
}
