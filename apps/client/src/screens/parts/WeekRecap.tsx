import { useEffect, useState } from 'react';
import { Brush, CalendarCheck, Coins, Medal } from '../../ui/icons/index.ts';
import { formatCoinsFull, t, type DayGrade } from '@roomate/content';
import { Button, cx, feedback, useCountUp, useReducedMotion, vars } from '../../ui/index.ts';
import type { WeekSummary } from '../../state/dayRecap.ts';
import styles from './DayRecap.module.css';

const GRADE_TONE: Record<DayGrade, string> = {
  S: 'gold',
  A: 'jade',
  B: 'jade',
  C: 'gold',
  D: 'coral',
};

const STAGE_MS = 420;
const STAGES = 3;

export interface WeekRecapProps {
  readonly week: WeekSummary;
  /** Closes the report card and goes back to the flat. */
  readonly onContinue: () => void;
  /** Closes it and leaves for the shell. */
  readonly onLeave: () => void;
}

/**
 * The lease report card, shown once a week when the rent falls due.
 *
 * It is built only from recaps that have already been shown, so it cannot
 * disagree with them: the week's grade is the mean of its days, the totals
 * are those days added up, and rent is reported as the sim settled it.
 */
export function WeekRecap({ week, onContinue, onLeave }: WeekRecapProps): React.JSX.Element {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState(reduced ? STAGES : 0);
  const score = useCountUp(stage > 0 ? week.score : 0);
  const earned = useCountUp(stage > 1 ? week.purseEarned : 0);

  useEffect(() => {
    feedback(week.rentPaid ? 'goal' : 'warning');
  }, [week.rentPaid]);

  useEffect(() => {
    if (reduced) {
      setStage(STAGES);
      return;
    }
    const timers = Array.from({ length: STAGES }, (_, index) =>
      window.setTimeout(
        () => {
          setStage(index + 1);
        },
        STAGE_MS * (index + 1),
      ),
    );
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [reduced]);

  return (
    <div className={styles.scrim} data-testid="week-recap">
      <section
        className={styles.card}
        role="dialog"
        aria-modal="true"
        aria-label={t('week.title.n', { day: week.endDay })}
      >
        <header className={styles.head}>
          <div className={styles.headText}>
            <span className={styles.day}>{t('week.title')}</span>
            <span className={styles.sub}>{t('week.sub')}</span>
          </div>
          <div
            className={cx(styles.grade, stage > 0 && styles.gradeIn)}
            style={vars({ '--grade-tone': `var(--c-${GRADE_TONE[week.grade]})` })}
            data-testid="week-grade"
          >
            <span className={styles.gradeLetter}>{week.grade}</span>
            <span className={styles.gradeScore}>{score}</span>
          </div>
        </header>

        <p className={cx(styles.line, stage > 0 && styles.visible)}>
          {week.rentPaid ? t('week.rent.paid') : t('week.rent.missed')}
        </p>

        <div className={styles.bands}>
          <div className={cx(styles.band, stage > 1 && styles.visible)}>
            <span className={styles.bandTitle}>{t('week.grade')}</span>
            <div className={styles.row}>
              <span className={styles.rowIcon} aria-hidden="true">
                <CalendarCheck size={18} strokeWidth={2.4} />
              </span>
              <span className={styles.rowLabel}>{t('week.days')}</span>
              <span className={styles.rowValue}>{week.days.length}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.rowIcon} aria-hidden="true">
                <Brush size={18} strokeWidth={2.4} />
              </span>
              <span className={styles.rowLabel}>{t('week.chores')}</span>
              <span className={styles.rowValue}>{week.choresDone}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.rowIcon} aria-hidden="true">
                <Coins size={18} strokeWidth={2.4} />
              </span>
              <span className={styles.rowLabel}>{t('week.earned')}</span>
              <span className={styles.rowValue}>
                <img className={styles.coin} src="/brand/coin.svg" alt="" width={18} height={18} />
                {formatCoinsFull(earned)}
              </span>
            </div>
            {week.best === null ? null : (
              <div className={styles.row}>
                <span className={styles.rowIcon} aria-hidden="true">
                  <Medal size={18} strokeWidth={2.4} />
                </span>
                <span className={styles.rowLabel}>{t('week.best')}</span>
                <span className={styles.rowValue}>
                  {t('events.day.n', { day: week.best.day })} · {week.best.grade}
                </span>
              </div>
            )}
          </div>

          <div className={cx(styles.band, stage > 2 && styles.visible)}>
            <span className={styles.bandTitle}>{t('week.days.heading')}</span>
            {week.days.map((day) => (
              <div key={day.day} className={styles.row} data-testid={`week-day-${String(day.day)}`}>
                <span className={styles.rowIcon} aria-hidden="true">
                  <Medal size={18} strokeWidth={2.4} />
                </span>
                <span className={styles.rowLabel}>{t('events.day.n', { day: day.day })}</span>
                <span className={styles.rowValue}>
                  {day.grade} · {day.score}
                </span>
              </div>
            ))}
          </div>
        </div>

        <footer className={styles.foot}>
          <Button block variant="gold" onClick={onContinue} testId="week-continue">
            {t('week.continue')}
          </Button>
          <Button variant="secondary" block onClick={onLeave} testId="week-leave">
            {t('recap.leave')}
          </Button>
        </footer>
      </section>
    </div>
  );
}
