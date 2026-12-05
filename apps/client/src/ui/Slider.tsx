import type { ReactNode } from 'react';
import { vars } from './style.ts';
import styles from './Slider.module.css';

export interface SliderProps {
  readonly label: string;
  /** 0 to 1. */
  readonly value: number;
  readonly onChange: (value: number) => void;
  readonly icon?: ReactNode;
  readonly disabled?: boolean;
  readonly testId?: string;
}

/** A 0-to-1 setting: how loud the sound is, how loud the music is. */
export function Slider({
  label,
  value,
  onChange,
  icon,
  disabled = false,
  testId,
}: SliderProps): React.JSX.Element {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);

  return (
    <div className={styles.slider}>
      <div className={styles.top}>
        <span className={styles.label}>
          {icon}
          {label}
        </span>
        <span className={styles.value}>{percent}%</span>
      </div>
      <input
        className={styles.input}
        type="range"
        min={0}
        max={100}
        step={5}
        value={percent}
        disabled={disabled}
        aria-label={label}
        style={vars({ '--fill': `${percent}%` })}
        onChange={(event) => {
          onChange(Number(event.target.value) / 100);
        }}
        data-testid={testId}
      />
    </div>
  );
}
