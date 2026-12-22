/**
 * A milepost of days played, the one time the count is gold (IDENTITY.md §7).
 *
 * Coins are named only when the account server answered with a ledger id: the
 * reward is already in the wallet when this says so, never before. Until
 * mileposts pay, the card is about the days and says nothing of money.
 */

import { Flame } from '../../ui/icons/index.ts';
import { formatCoins, t } from '@roomate/content';
import { Button, Sheet } from '../../ui/index.ts';
import { useDailyStreak } from '../../state/dailyStreak.ts';
import styles from './streak.module.css';

export function StreakMilestone(): React.JSX.Element {
  const milestone = useDailyStreak((s) => s.milestones[0]);
  const dismiss = useDailyStreak((s) => s.dismissMilestone);

  return (
    <Sheet
      open={milestone !== undefined}
      title={t('streak.milestone.title')}
      onClose={dismiss}
      testId="streak-milestone"
    >
      {milestone === undefined ? null : (
        <div className={styles.milestone} data-ledger={milestone.paid?.ledgerId}>
          <span className={styles.medal} aria-hidden="true">
            <svg className={styles.sweep} viewBox="0 0 96 96">
              <circle cx="48" cy="48" r="44" />
            </svg>
            <Flame size={18} strokeWidth={2} fill="currentColor" />
            <span className={styles.medalDays}>{milestone.days}</span>
          </span>
          <p className={styles.milestoneLine}>
            {t('streak.milestone.days', { count: milestone.days })}
          </p>
          {milestone.paid === null ? null : (
            <p className={styles.reward}>
              {t('streak.milestone.reward', { amount: formatCoins(milestone.paid.rewardMinor) })}
            </p>
          )}
          <Button onClick={dismiss} testId="streak-milestone-done">
            {t('streak.milestone.done')}
          </Button>
        </div>
      )}
    </Sheet>
  );
}
