import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { vars } from './style.ts';
import styles from './NeedBar.module.css';

export type NeedTone = 'health' | 'hunger' | 'sanity' | 'energy';

const TONE_COLOUR: Record<NeedTone, string> = {
  health: 'var(--c-coral)',
  hunger: 'var(--c-gold)',
  sanity: '#49b6f0',
  energy: 'var(--c-jade)',
};

/** Below this the bar starts to throb, as on the HUD board. */
export const NEED_CRITICAL = 0.2;

export interface NeedBarProps {
  readonly label: string;
  /** 0 to 1. */
  readonly value: number;
  readonly tone: NeedTone;
  readonly icon: ReactNode;
  readonly testId?: string;
}

/** One labelled need: dark track, bright fill, a pulse when it runs out. */
export function NeedBar({ label, value, tone, icon, testId }: NeedBarProps): React.JSX.Element {
  const clamped = Math.min(1, Math.max(0, value));
  const percent = Math.round(clamped * 100);

  return (
    <div
      className={cx(styles.need, clamped <= NEED_CRITICAL && styles.critical)}
      style={vars({ '--need-colour': TONE_COLOUR[tone] })}
      data-testid={testId}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.label}>{label}</span>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
