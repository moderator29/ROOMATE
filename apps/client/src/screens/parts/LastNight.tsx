import { ChevronRight } from '../../ui/icons/index.ts';
import { NEED_DISPLAY, t, type CopyId } from '@roomate/content';
import { cx, vars } from '../../ui/index.ts';
import { adviceFor, useDayRecap, type DayAdvice } from '../../state/dayRecap.ts';
import styles from './LastNight.module.css';

const ADVICE_LINE: Record<DayAdvice, CopyId> = {
  chores: 'home.lastnight.fix.chores',
  clean: 'home.lastnight.fix.clean',
  need: 'home.lastnight.fix.need',
  rent: 'home.lastnight.fix.rent',
  none: 'home.lastnight.fix.none',
};

/** The grade colours, the same five the recap uses. */
const GRADE_TONE: Record<string, string> = {
  S: 'gold',
  A: 'jade',
  B: 'jade',
  C: 'gold',
  D: 'coral',
};

export interface LastNightProps {
  /** Where the card goes when tapped: the week, in full. */
  readonly onOpen: () => void;
}

/**
 * Yesterday in one line, on the home screen.
 *
 * It draws nothing until a day has actually been finished, and everything on
 * it is read from the stored recap: the grade the day earned, the line that
 * came with it, and the single weakest thing to put right today.
 */
export function LastNight({ onOpen }: LastNightProps): React.JSX.Element | null {
  const latest = useDayRecap((s) => s.history[0]);
  if (latest === undefined) return null;

  const advice = adviceFor(latest);
  const need = NEED_DISPLAY[latest.lowestNeed].label;

  return (
    <button
      type="button"
      className={styles.card}
      style={vars({ '--grade-tone': `var(--c-${GRADE_TONE[latest.grade] ?? 'gold'})` })}
      onClick={onOpen}
      data-testid="last-night"
    >
      <span className={styles.grade} aria-hidden="true">
        {latest.grade}
      </span>
      <span className={styles.text}>
        <span className={styles.heading}>
          {t('home.lastnight.heading')} · {t('events.day')} {latest.day}
        </span>
        <span className={styles.line}>{latest.line}</span>
        <span className={cx(styles.today)}>
          {t('home.lastnight.today')}: {advice === 'need' ? `${need}. ` : ''}
          {t(ADVICE_LINE[advice])}
        </span>
      </span>
      <span className={styles.chevron} aria-hidden="true">
        <ChevronRight size={20} strokeWidth={2.6} />
      </span>
      <span className={styles.reader}>{t('home.lastnight.action')}</span>
    </button>
  );
}
