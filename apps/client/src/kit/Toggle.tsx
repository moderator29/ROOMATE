import { cx } from '../ui/cx.ts';
import { feedback } from '../ui/feedback.ts';
import styles from './Toggle.module.css';

export interface ToggleProps {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  /** One quieter line under the label. */
  readonly detail?: string | undefined;
  readonly disabled?: boolean;
  readonly testId?: string | undefined;
}

/** A setting that is on or off. The whole line is the target. */
export function Toggle({
  label,
  checked,
  onChange,
  detail,
  disabled = false,
  testId,
}: ToggleProps): React.JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      className={cx(styles.toggle, checked && styles.on)}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        feedback('tap');
        onChange(!checked);
      }}
      data-testid={testId}
    >
      <span className={styles.words}>
        <span className={styles.label}>{label}</span>
        {detail === undefined ? null : <span className={styles.detail}>{detail}</span>}
      </span>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </button>
  );
}
