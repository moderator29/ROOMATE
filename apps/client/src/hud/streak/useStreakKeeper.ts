/**
 * Keeps the count of days played in step with the account server.
 *
 * - Signed in: the stored row is read once, so the chip shows the truth.
 * - A game day finished in the flat (a new day recap) while signed in counts
 *   today. That is the only thing that counts; opening the game does not.
 * - A reward the server paid plays the coins sound only once the answer
 *   holds its ledger id; the card is drawn by `StreakMilestone`.
 *
 * It never nudges him to play, and says nothing about days he was away.
 */

import { useEffect, useRef } from 'react';
import { formatCoins, t } from '@roomate/content';
import { playEvent } from '../../audio/events.ts';
import { useSession } from '../../auth/session.ts';
import { useDayRecap } from '../../state/dayRecap.ts';
import { useDailyStreak } from '../../state/dailyStreak.ts';
import { useNotices } from '../../state/notices.ts';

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
    if (!signedIn) return;
    void useDailyStreak
      .getState()
      .keep()
      .then((answer) => {
        if (answer === null) return;
        const now = Date.now();
        if (answer.paid.length > 0) playEvent('coins-land');
        for (const paid of answer.paid) {
          useNotices
            .getState()
            .add(
              'reward',
              t('streak.reward', { count: paid.days, amount: formatCoins(paid.rewardMinor) }),
              now,
            );
        }
      });
  }, [recap, signedIn]);
}
