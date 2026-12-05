import { useId } from 'react';
import { cx } from './cx.ts';
import styles from './Field.module.css';

export interface FieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  /** A friendly line shown in coral under the input. Null when valid. */
  readonly error?: string | null;
  /** Shown while there is no error. */
  readonly hint?: string;
  readonly maxLength?: number;
  readonly showCount?: boolean;
  readonly disabled?: boolean;
  readonly testId?: string;
}

/** A labelled text input with inline validation. */
export function Field({
  label,
  value,
  onChange,
  placeholder,
  error = null,
  hint,
  maxLength,
  showCount = false,
  disabled = false,
  testId,
}: FieldProps): React.JSX.Element {
  const id = useId();
  const messageId = `${id}-message`;

  return (
    <div className={cx(styles.field, error !== null && styles.invalid)}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={styles.input}
        type="text"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        aria-invalid={error !== null}
        aria-describedby={messageId}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        data-testid={testId}
      />
      <div className={styles.footer} id={messageId}>
        {error !== null ? (
          <span className={styles.error}>{error}</span>
        ) : hint === undefined ? null : (
          <span className={styles.hint}>{hint}</span>
        )}
        {showCount && maxLength !== undefined ? (
          <span className={styles.count}>
            {value.length}/{maxLength}
          </span>
        ) : null}
      </div>
    </div>
  );
}
