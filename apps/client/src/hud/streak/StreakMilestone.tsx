/**
 * A milepost of days played, the one time the count is gold (IDENTITY.md §7):
 * the day, and a line about it. It never says coins came or are coming. The
 * game server pays the prizes, and nothing here knows whether it has.
 */

import { Flame } from '../../ui/icons/index.ts';
import { MILEPOST_LINES, t } from '@roomate/content';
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
        <div className={styles.milestone}>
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
          <p className={styles.line}>{MILEPOST_LINES[milestone.days]}</p>
          <Button onClick={dismiss} testId="streak-milestone-done">
            {t('streak.milestone.done')}
          </Button>
        </div>
      )}
    </Sheet>
  );
}
