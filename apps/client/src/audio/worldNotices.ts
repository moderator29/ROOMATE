/**
 * The world-notice chime, for things the world tells the player without
 * being asked: rent coming into view, and rent due today.
 *
 * It plays when the world's state crosses the line, never from a button
 * (controls stay silent, `audio/events.ts`), and never on load: a player
 * opening the game three days before rent hears nothing, the player who is
 * there when the day turns hears it once.
 */

import { QUEST_COPY } from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import { playEvent } from './events.ts';

/** Whether moving from `before` to `after` days until rent is news worth a chime. */
export function rentNotice(before: number, after: number, alertDays: number): boolean {
  /*
   * One day passing, and only that: a save being restored jumps the count
   * by several days at once, and is the game loading, not the world talking.
   */
  if (before - after !== 1) return false;
  const enteredAlert = before > alertDays && after <= alertDays;
  const dueToday = before > 0 && after === 0;
  return enteredAlert || dueToday;
}

/** Starts listening. Called once by the flat; returns the stop. */
export function listenForWorldNotices(): () => void {
  return useGameStore.subscribe((state, previous) => {
    if (rentNotice(previous.daysUntilRent, state.daysUntilRent, QUEST_COPY.rentAlertDays)) {
      playEvent('world-notice');
    }
  });
}
