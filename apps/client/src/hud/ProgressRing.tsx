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
  /**
   * Whether to print the percentage in the middle.
   *
   * Off on the action card: a quest card counting to 87% and an action ring
   * counting to 58% put two unrelated percentages on screen at once, and a
   * player cannot tell which number belongs to which. The ring still fills,
   * which is the part that reads at a glance.
   */
  readonly showValue?: boolean;
}

export function ProgressRing({
  value,
  size = 56,
  label,
  showValue = true,
}: ProgressRingProps): React.JSX.Element {
  const clamped = Math.min(1, Math.max(0, value));
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className={styles.ring} style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${String(size)} ${String(size)}`}
        role="img"
        aria-label={label ?? t('hud.action.progress')}
      >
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
      {showValue ? <span className={styles.ringLabel}>{formatPercent(clamped * 100)}</span> : null}
    </div>
  );
}
