import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import type { StyleWithVars } from './style.ts';
import styles from './Meter.module.css';

export type MeterTone = 'gold' | 'jade' | 'coral' | 'violet';

const TONE_COLOUR: Record<MeterTone, string> = {
  gold: 'var(--c-gold)',
  jade: 'var(--c-jade)',
  coral: 'var(--c-coral)',
  violet: 'var(--c-violet)',
};

export interface MeterProps {
  readonly label: string;
  /** 0 to 1. Anything outside is clamped. */
  readonly value: number;
  readonly tone?: MeterTone;
  readonly icon?: ReactNode;
  /** Show the percentage on the right of the label row. */
  readonly showValue?: boolean;
  /** Thinner track with no label row, for the XP bar in the top bar. */
  readonly slim?: boolean;
  readonly testId?: string;
}

/** A need bar, an XP bar, any 0-to-1 quantity. */
export function Meter({
  label,
  value,
  tone = 'gold',
  icon,
  showValue = false,
  slim = false,
  testId,
}: MeterProps): React.JSX.Element {
  const clamped = Math.min(1, Math.max(0, value));
  const percent = Math.round(clamped * 100);

  return (
    <div className={cx(styles.meter, slim && styles.slim)} data-testid={testId}>
      {slim ? null : (
        <div className={styles.top}>
          <span className={styles.name}>
            {icon}
            {label}
          </span>
          {showValue ? <span className={styles.value}>{percent}%</span> : null}
        </div>
      )}
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={styles.fill}
          style={
            { width: `${percent}%`, '--meter-colour': TONE_COLOUR[tone] } satisfies StyleWithVars
          }
        />
      </div>
    </div>
  );
}
