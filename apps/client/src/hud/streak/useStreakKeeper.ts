/**
 * Counts days played, and keeps the count in step with a server's.
 *
 * - A game day finished in the flat (a new day recap) counts today, signed
 *   in or not. That is the only thing that counts; opening the game does not.
 * - Signed in: what the server holds is read once, and taken if it is more.
 *
 * It never nudges him to play, says nothing about days he was away, and
 * names no coins: the game server pays the prizes and says so itself.
 */

import { useEffect, useRef } from 'react';
import { useSession } from '../../auth/session.ts';
import { useDayRecap } from '../../state/dayRecap.ts';
import { useDailyStreak } from '../../state/dailyStreak.ts';

export function useStreakKeeper(): void {
  const signedIn = useSession((s) => s.status === 'signedIn');
  const recap = useDayRecap((s) => s.pending);
  const seenRecap = useRef(recap);

  useEffect(() => {
    if (signedIn) void useDailyStreak.getState().refresh();
  }, [signedIn]);

  useEffect(() => {
    if (recap === null || recap === seenRecap.current) return;
    seenRecap.current = recap;
    useDailyStreak.getState().keep();
  }, [recap]);
}
