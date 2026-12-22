import { useId, type ReactNode } from 'react';
import type { IconComponent } from '../ui/icons/index.ts';
import { CircleAlert } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { Icon } from './Icon.tsx';
import styles from './Field.module.css';

export interface FieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly type?: 'text' | 'email' | 'password' | 'search';
  readonly placeholder?: string | undefined;
  /** Help under the field. Replaced by the error when there is one. */
  readonly hint?: string | undefined;
  /** What is wrong, in plain words. Turns the field red and is read out. */
  readonly error?: string | undefined;
  readonly icon?: IconComponent | undefined;
  /** Inside the field at its end: a show-password key, a tick, a spinner. */
  readonly trailing?: ReactNode;
  readonly maxLength?: number | undefined;
  readonly autoComplete?: string | undefined;
  readonly inputMode?: 'text' | 'email' | 'numeric' | 'search' | undefined;
  readonly disabled?: boolean;
  readonly onEnter?: (() => void) | undefined;
  readonly testId?: string | undefined;
}

/** One thing to type, with its name above it and its trouble below it. */
export function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  hint,
  error,
  icon,
  trailing,
  maxLength,
  autoComplete,
  inputMode,
  disabled = false,
  onEnter,
  testId,
}: FieldProps): React.JSX.Element {
  const id = useId();
  const noteId = `${id}-note`;
  const failed = error !== undefined && error.length > 0;
  const note = failed ? error : hint;

  return (
    <div className={cx(styles.field, failed && styles.failed, disabled && styles.off)}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.box}>
        {icon === undefined ? null : <Icon icon={icon} size="m" className={styles.lead} />}
        <input
          id={id}
          className={styles.input}
          type={type}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete={autoComplete}
          inputMode={inputMode}
          disabled={disabled}
          aria-invalid={failed || undefined}
          aria-describedby={note === undefined ? undefined : noteId}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') onEnter?.();
          }}
          data-testid={testId}
        />
        {trailing === undefined || trailing === null ? null : (
          <span className={styles.trailing}>{trailing}</span>
        )}
      </div>
      {note === undefined ? null : (
        <p className={styles.note} id={noteId} role={failed ? 'alert' : undefined}>
          {failed ? <Icon icon={CircleAlert} size="s" /> : null}
          {note}
        </p>
      )}
    </div>
  );
}
