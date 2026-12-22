/**
 * Keeps the days played up to date.
 *
 * - Signed in: the server's figure is read once.
 * - A game day finished in the flat (a new day recap) counts today. That is
 *   the only thing that counts; opening the game does not.
 *
 * It never nudges him to play, says nothing about days he was away, and
 * names no coins.
 */

import { useEffect, useRef } from 'react';
import { useSession } from '../../auth/session.ts';
import { useDayRecap } from '../../state/dayRecap.ts';
import { useDailyStreak } from '../../state/dailyStreak.ts';

export function useStreakKeeper(): void {
  const account = useSession((s) => s.player?.id);
  const recap = useDayRecap((s) => s.pending);
  const seenRecap = useRef(recap);

  useEffect(() => {
    if (account !== undefined) void useDailyStreak.getState().refresh();
  }, [account]);

  useEffect(() => {
    if (recap === null || recap === seenRecap.current) return;
    seenRecap.current = recap;
    void useDailyStreak.getState().keep();
  }, [recap]);
}
