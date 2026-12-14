import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { vars } from './style.ts';
import styles from './Slider.module.css';

export interface SliderProps {
  readonly label: string;
  /** 0 to 1. */
  readonly value: number;
  readonly onChange: (value: number) => void;
  /**
   * Once, when the thumb or the key lets go, with the value it settled on.
   * For a setting that wants to show its result once rather than on every
   * step of the drag.
   */
  readonly onRelease?: (value: number) => void;
  readonly icon?: ReactNode;
  /** What the two ends mean, in a word each: "Shorter" and "Taller". */
  readonly minLabel?: string;
  readonly maxLabel?: string;
  /** Overrides the percentage echo, for a setting that is not a percentage. */
  readonly readout?: string;
  /** Sits beside the readout: a reset control, usually. */
  readonly action?: ReactNode;
  /** How many of the 100 positions one nudge moves. 5 by default. */
  readonly step?: number;
  readonly disabled?: boolean;
  readonly testId?: string;
}

/** The keys that step a range input; only these end a keyboard "drag". */
const MOVING_KEYS: ReadonlySet<string> = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

/** A 0-to-1 setting: how loud the sound is, how tall the raccoon is. */
export function Slider({
  label,
  value,
  onChange,
  onRelease,
  icon,
  minLabel,
  maxLabel,
  readout,
  action,
  step = 5,
  disabled = false,
  testId,
}: SliderProps): React.JSX.Element {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  const poles = minLabel !== undefined && maxLabel !== undefined;

  return (
    <div className={cx(styles.slider, disabled && styles.disabled)}>
      <div className={styles.top}>
        <span className={styles.label}>
          {icon}
          {label}
        </span>
        <span className={styles.echo}>
          <span className={styles.value}>{readout ?? `${String(percent)}%`}</span>
          {action}
        </span>
      </div>
      <input
        className={styles.input}
        type="range"
        min={0}
        max={100}
        step={step}
        value={percent}
        disabled={disabled}
        aria-label={label}
        style={vars({ '--fill': `${String(percent)}%` })}
        onChange={(event) => {
          onChange(Number(event.target.value) / 100);
        }}
        onPointerUp={(event) => {
          onRelease?.(Number(event.currentTarget.value) / 100);
        }}
        onKeyUp={(event) => {
          // Only the keys that move a range: tabbing onto it is not a release.
          if (!MOVING_KEYS.has(event.key)) return;
          onRelease?.(Number(event.currentTarget.value) / 100);
        }}
        data-testid={testId}
      />
      {poles ? (
        <div className={styles.poles} aria-hidden="true">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      ) : null}
    </div>
  );
}
