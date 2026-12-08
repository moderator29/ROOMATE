import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import styles from './Toggle.module.css';

export interface ToggleProps {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly hint?: string;
  readonly disabled?: boolean;
  readonly testId?: string;
}

/** An on/off setting. The whole row is the target, not just the switch. */
export function Toggle({
  label,
  checked,
  onChange,
  hint,
  disabled = false,
  testId,
}: ToggleProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={styles.row}
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        feedback('select');
        onChange(!checked);
      }}
      data-testid={testId}
    >
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {hint === undefined ? null : <span className={styles.hint}>{hint}</span>}
      </span>
      <span className={cx(styles.switch, checked && styles.on)} aria-hidden="true">
        <span className={styles.knob} />
      </span>
    </button>
  );
}
