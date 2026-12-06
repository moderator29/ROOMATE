/**
 * The ring that fills while a timed interaction runs.
 *
 * It eases towards the new value rather than stepping, because the sim only
 * pushes a few times a second and a stepping ring reads as a stutter.
 */

import { formatPercent, t } from '@roomate/content';
import styles from './hud.module.css';

export interface ProgressRingProps {
  /** 0 to 1. */
  readonly value: number;
  readonly size?: number;
  /** What the ring is counting, for a screen reader. */
  readonly label?: string;
}

export function ProgressRing({ value, size = 56, label }: ProgressRingProps): React.JSX.Element {
  const clamped = Math.min(1, Math.max(0, value));
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className={styles.ring} style={{ width: size, height: size }}>
      <svg width={size} height={size} role="img" aria-label={label ?? t('hud.action.progress')}>
        <circle
          className={styles.ringTrack}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className={styles.ringFill}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className={styles.ringLabel}>{formatPercent(clamped * 100)}</span>
    </div>
  );
}
