/**
 * Keeps the real-day streak in step with the account server.
 *
 * - Signed in: the stored row is read once, so the chip shows the truth.
 * - A game day finished in the flat (a new day recap) while signed in keeps
 *   today. That is the only thing that counts; opening the game does not.
 * - A milestone the server paid plays the coins sound only once the answer
 *   holds its ledger id; the card is drawn by `StreakMilestone`.
 * - A streak that broke says so once, kindly.
 * - In the player's evening, an unkept day with a streak to lose gets one
 *   notice a day, unless the reminder is off in Settings.
 */

import { useEffect, useRef } from 'react';
import { formatCoins, t } from '@roomate/content';
import { streakAtRisk } from '@roomate/sim';
import { playEvent } from '../../audio/events.ts';
import { useSession } from '../../auth/session.ts';
import { useDayRecap } from '../../state/dayRecap.ts';
import { deviceDay, deviceMinute, useDailyStreak } from '../../state/dailyStreak.ts';
import { useProfile } from '../../state/profile.ts';
import { useNotices } from '../../state/notices.ts';
import { useToasts } from '../../state/toasts.ts';

/** How often the evening check looks at the clock. */
const REMIND_CHECK_MS = 60_000;

export function useStreakKeeper(): void {
  const signedIn = useSession((s) => s.status === 'signedIn');
  const recap = useDayRecap((s) => s.pending);
  const seenRecap = useRef(recap);
  const reminded = useRef(-1);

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
        const line = answer.broke ? t('streak.broke') : answer.rested ? t('streak.rested') : '';
        if (answer.broke) useDailyStreak.getState().acknowledgeBreak();
        if (line !== '') {
          useToasts.getState().push(line);
          useNotices.getState().add('streak', line, now);
        }
      });
  }, [recap, signedIn]);

  useEffect(() => {
    if (!signedIn) return;
    const check = (): void => {
      if (!useProfile.getState().settings.streakReminder) return;
      const now = Date.now();
      const offset = new Date(now).getTimezoneOffset();
      const today = deviceDay(now, offset);
      if (reminded.current === today) return;
      const { streak } = useDailyStreak.getState();
      if (!streakAtRisk(streak, today, deviceMinute(now, offset))) return;
      reminded.current = today;
      const line = t('streak.remind', { count: streak.current });
      useToasts.getState().push(line);
      useNotices.getState().add('streak', line, now);
    };
    check();
    const timer = setInterval(check, REMIND_CHECK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [signedIn]);
}
