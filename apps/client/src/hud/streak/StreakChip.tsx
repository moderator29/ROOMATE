/**
 * The days on the status edge: a calendar leaf and the count, off-white on
 * glass. The leaf is ticked in gold once today counts, and the chip pops once.
 * It never empties, fades or warns: nobody loses a day by having a life.
 *
 * Not synced: the last count the server sent, with a small open dot.
 */

import { useEffect, useState } from 'react';
import { CalendarCheck, CalendarDays } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { shownCount } from '@roomate/sim';
import { cx } from '../../ui/cx.ts';
import { deviceDay, useDailyStreak } from '../../state/dailyStreak.ts';
import styles from './streak.module.css';

/** The clock is read for drawing only, once a minute. */
const TICK_MS = 60_000;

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

  const today = deviceDay(now, new Date(now).getTimezoneOffset());
  const count = shownCount(streak, today);
  if (count === 0) return null;
  const kept = streak.lastDay === today;
  const Leaf = kept ? CalendarCheck : CalendarDays;
  const label = [
    t('streak.label', { count }),
    kept ? t('streak.kept') : '',
    sync === 'unsynced' ? t('streak.unsynced') : '',
  ]
    .filter((line) => line !== '')
    .join('. ');

  return (
    <div
      key={keptSeq}
      className={cx(styles.chip, keptSeq > 0 && kept && styles.pop)}
      role="status"
      aria-label={label}
      data-testid="streak-chip"
      data-count={count}
      data-kept={kept ? 'yes' : 'no'}
    >
      <span className={styles.glyph}>
        <Leaf size={18} aria-hidden="true" />
      </span>
      <span className={styles.count}>{count}</span>
      {sync === 'unsynced' ? <span className={styles.unsynced} aria-hidden="true" /> : null}
    </div>
  );
}
