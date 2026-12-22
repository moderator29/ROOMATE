import { cx } from '../ui/cx.ts';
import { vars } from '../ui/style.ts';
import styles from './DayBar.module.css';

const DAY_MINUTES = 1440;

/** 07:05 from minutes since midnight, wrapping past either end of the day. */
export function clockText(minutes: number): string {
  const day = ((Math.floor(minutes) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return `${String(Math.floor(day / 60)).padStart(2, '0')}:${String(day % 60).padStart(2, '0')}`;
}

export interface DayBarProps {
  /** Minutes since midnight on the game's clock. */
  readonly minutes: number;
  /** What this hour is: "Good morning", "Rent day", "Quiet hours". */
  readonly label?: string | undefined;
  /** The hour as a huge figure, for a screen whose moment is the time. */
  readonly size?: 'bar' | 'hero';
  readonly testId?: string | undefined;
}

/**
 * ROOMATE's signature: the day as a line of light with the sun on it, and
 * the hour set wide beside it. The same piece the landing page docks at its
 * foot, so the site and the game tell the time the same way.
 */
export function DayBar({ minutes, label, size = 'bar', testId }: DayBarProps): React.JSX.Element {
  const at = (((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES) / DAY_MINUTES;
  const clock = clockText(minutes);
  return (
    <div
      className={cx(styles.day, styles[size])}
      role="img"
      aria-label={label === undefined ? clock : `${clock}, ${label}`}
      data-testid={testId}
    >
      <div className={styles.now} aria-hidden="true">
        <time className={size === 'hero' ? styles.clockHero : styles.clock}>{clock}</time>
        {label === undefined ? null : <span className={styles.label}>{label}</span>}
      </div>
      <div className={styles.line} style={vars({ '--rm-at': at.toFixed(4) })} aria-hidden="true">
        <span className={styles.hours}>
          <i className={styles.night} />
          <i className={styles.morning} />
          <i className={styles.noon} />
          <i className={styles.afternoon} />
          <i className={styles.dusk} />
          <i className={styles.evening} />
        </span>
        <span className={styles.sun} />
      </div>
    </div>
  );
}
