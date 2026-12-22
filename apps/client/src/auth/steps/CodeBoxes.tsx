import { useEffect, useRef, useState } from 'react';
import { t } from '@roomate/content';
import { cx } from '../../ui/cx.ts';
import styles from '../account.module.css';

export interface CodeBoxesProps {
  /** Called once all four digits are in. */
  readonly onComplete: (code: string) => void;
  /** Changing this clears the boxes (a wrong code, a new code). */
  readonly round: number;
  readonly disabled?: boolean;
  readonly invalid?: boolean;
}

const DIGITS = 4;

/**
 * Four big boxes for the emailed code.
 *
 * One real input under four drawn boxes, which is what makes the phone's
 * own "from Messages / Mail" suggestion (`autocomplete="one-time-code"`),
 * a paste of the whole code and a backspace all just work: the boxes are a
 * picture of that one input's value, and the lit box is where the next
 * digit lands. Anything that is not a digit is dropped as it is typed.
 */
export function CodeBoxes({
  onComplete,
  round,
  disabled = false,
  invalid = false,
}: CodeBoxesProps): React.JSX.Element {
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setValue('');
    input.current?.focus({ preventScroll: true });
  }, [round]);

  const take = (raw: string): void => {
    const digits = raw.replace(/\D/g, '').slice(0, DIGITS);
    setValue(digits);
    if (digits.length === DIGITS) onComplete(digits);
  };

  return (
    <div className={cx(styles.codeBoxes, invalid && styles.codeInvalid)}>
      <input
        ref={input}
        className={styles.codeInput}
        value={value}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        enterKeyHint="go"
        maxLength={DIGITS * 2}
        disabled={disabled}
        aria-label={t('account.code.label')}
        aria-invalid={invalid}
        autoFocus
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        onChange={(event) => {
          take(event.target.value);
        }}
        onPaste={(event) => {
          event.preventDefault();
          take(event.clipboardData.getData('text'));
        }}
        data-testid="account-code"
      />
      {Array.from({ length: DIGITS }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cx(
            styles.codeBox,
            value[i] !== undefined && styles.codeFilled,
            focused && !disabled && i === Math.min(value.length, DIGITS - 1) && styles.codeActive,
          )}
          data-testid={`account-code-box-${String(i)}`}
        >
          {value[i] ?? ''}
        </span>
      ))}
    </div>
  );
}
