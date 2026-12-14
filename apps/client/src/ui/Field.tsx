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
  /**
   * `numeric` brings up the digit keypad on a phone and stops the browser
   * capitalising what is typed. A money amount is not a name.
   */
  readonly mode?: 'text' | 'numeric';
  readonly showCount?: boolean;
  readonly disabled?: boolean;
  /**
   * Above one, a box for a few sentences rather than one line: a help
   * request's detail, a staff reply. Capitalises sentences, not words.
   */
  readonly lines?: number;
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
  mode = 'text',
  showCount = false,
  disabled = false,
  lines = 1,
  testId,
}: FieldProps): React.JSX.Element {
  const id = useId();
  const messageId = `${id}-message`;

  return (
    <div className={cx(styles.field, error !== null && styles.invalid)}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {lines > 1 ? (
        <textarea
          id={id}
          className={cx(styles.input, styles.area)}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          rows={lines}
          autoCapitalize="sentences"
          aria-invalid={error !== null}
          aria-describedby={messageId}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          data-testid={testId}
        />
      ) : (
        <input
          id={id}
          className={styles.input}
          type="text"
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          autoComplete="off"
          inputMode={mode}
          autoCapitalize={mode === 'numeric' ? 'off' : 'words'}
          spellCheck={false}
          aria-invalid={error !== null}
          aria-describedby={messageId}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          data-testid={testId}
        />
      )}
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
