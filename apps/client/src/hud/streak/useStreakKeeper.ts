/**
 * Counts a day played when a game day is finished in the flat (a new day
 * recap), where this device does the counting. Opening the game does not.
 *
 * It never nudges him to play, says nothing about days he was away, and
 * names no coins.
 */

import { useEffect, useRef } from 'react';
import { useDayRecap } from '../../state/dayRecap.ts';
import { useDailyStreak } from '../../state/dailyStreak.ts';

export function useStreakKeeper(): void {
  const recap = useDayRecap((s) => s.pending);
  const seenRecap = useRef(recap);

  useEffect(() => {
    if (recap === null || recap === seenRecap.current) return;
    seenRecap.current = recap;
    useDailyStreak.getState().keep();
  }, [recap]);
}
