/**
 * The streak on the status edge (IDENTITY.md §7): Flame and the count,
 * off-white on glass, never gold just for being there.
 *
 * - At risk (the player's evening, today not kept, a streak to lose): a thin
 *   ring around the glyph in the place accent, emptying toward midnight.
 * - Kept today: the glyph fills and the chip pops once. No sound.
 * - Broken: the count fades to zero. Never red.
 * - Not synced: the last count the server sent, marked as such.
 */

import { useEffect, useState } from 'react';
import { Flame } from '../../ui/icons/index.ts';
import { DAILY_STREAK, t } from '@roomate/content';
import { shownCount, streakAtRisk } from '@roomate/sim';
import { cx } from '../../ui/cx.ts';
import { deviceDay, deviceMinute, useDailyStreak } from '../../state/dailyStreak.ts';
import styles from './streak.module.css';

/** The clock is read for drawing only, once a minute. */
const TICK_MS = 60_000;
const RING_R = 12;
const RING_LENGTH = 2 * Math.PI * RING_R;

function useMinuteClock(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return now;
}

export function StreakChip(): React.JSX.Element | null {
  const streak = useDailyStreak((s) => s.streak);
  const sync = useDailyStreak((s) => s.sync);
  const keptSeq = useDailyStreak((s) => s.keptSeq);
  const now = useMinuteClock();
  if (streak.lastDay < 0) return null;

  const offset = new Date(now).getTimezoneOffset();
  const today = deviceDay(now, offset);
  const minute = deviceMinute(now, offset);
  const count = shownCount(streak, today);
  const kept = streak.lastDay === today;
  const atRisk = streakAtRisk(streak, today, minute);
  /* What is left of the evening, from the at-risk minute to midnight. */
  const left = atRisk ? (1440 - minute) / (1440 - DAILY_STREAK.atRiskFromMinute) : 0;
  const label = [
    t('streak.label', { count }),
    kept ? t('streak.kept') : atRisk ? t('streak.atRisk') : '',
    sync === 'unsynced' ? t('streak.unsynced') : '',
  ]
    .filter((line) => line !== '')
    .join('. ');

  return (
    <div
      key={keptSeq}
      className={cx(styles.chip, keptSeq > 0 && kept && styles.pop, count === 0 && styles.gone)}
      role="status"
      aria-label={label}
      data-testid="streak-chip"
      data-count={count}
      data-kept={kept ? 'yes' : 'no'}
      data-risk={atRisk ? 'yes' : 'no'}
    >
      <span className={styles.glyph}>
        {atRisk ? (
          <svg className={styles.ring} viewBox="0 0 28 28" aria-hidden="true">
            <circle
              cx="14"
              cy="14"
              r={RING_R}
              strokeDasharray={`${String(RING_LENGTH * left)} ${String(RING_LENGTH)}`}
            />
          </svg>
        ) : null}
        <Flame size={18} strokeWidth={2} fill={kept ? 'currentColor' : 'none'} aria-hidden="true" />
      </span>
      <span className={styles.count}>{count}</span>
      {sync === 'unsynced' ? <span className={styles.unsynced} aria-hidden="true" /> : null}
    </div>
  );
}
