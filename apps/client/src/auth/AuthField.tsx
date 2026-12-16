import { useId, useState, type ReactNode } from 'react';
import { Eye, EyeOff } from '../ui/icons/index.ts';
import { t } from '@roomate/content';
import { cx } from '../ui/cx.ts';
import styles from './account.module.css';

/**
 * `password` draws the reveal paddle; `email` brings up the address keyboard
 * on a phone; `username` and `identifier` are typed exactly as they are,
 * with no capital letter added and no autocorrect, which would otherwise
 * mangle a name or an address.
 */
export type AuthFieldKind = 'text' | 'email' | 'password' | 'username' | 'identifier';

export interface AuthFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly kind?: AuthFieldKind;
  /** A friendly line under the input. Null while the field is fine. */
  readonly error?: string | null;
  readonly hint?: string;
  /** Draws the hint as good news. */
  readonly hintTone?: 'soft' | 'good';
  /** What the browser's own password manager should fill in. */
  readonly autoComplete?: string;
  readonly maxLength?: number;
  readonly disabled?: boolean;
  readonly autoFocus?: boolean;
  /** Something drawn inside the box at its end: a tick, a spinner. */
  readonly trailing?: ReactNode;
  /** Extra content under the message line: the strength bar. */
  readonly below?: ReactNode;
  readonly testId?: string;
}

/**
 * The account form's input.
 *
 * The kit's `Field` is built for a name or an amount: it is always
 * `type="text"`, it capitalises words, and it has nowhere to put a reveal
 * paddle. A password box that capitalises the first letter and cannot be
 * read back is a sign-in nobody completes, so the account screens have their
 * own, on the same tokens, the same 44px floor and the same error line.
 */
export function AuthField({
  label,
  value,
  onChange,
  kind = 'text',
  error = null,
  hint,
  hintTone = 'soft',
  autoComplete,
  maxLength,
  disabled = false,
  autoFocus = false,
  trailing,
  below,
  testId,
}: AuthFieldProps): React.JSX.Element {
  const id = useId();
  const messageId = `${id}-message`;
  const [shown, setShown] = useState(false);
  const password = kind === 'password';

  return (
    <div className={cx(styles.field, error !== null && styles.invalid)}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.inputRow}>
        <div className={styles.inputWrap}>
          <input
            id={id}
            className={cx(styles.input, trailing !== undefined && styles.inputTrailing)}
            type={password && !shown ? 'password' : 'text'}
            inputMode={kind === 'email' ? 'email' : 'text'}
            enterKeyHint="go"
            value={value}
            maxLength={maxLength}
            disabled={disabled}
            autoComplete={autoComplete}
            autoCapitalize={kind === 'text' ? 'words' : 'none'}
            autoCorrect="off"
            autoFocus={autoFocus}
            spellCheck={false}
            aria-invalid={error !== null}
            aria-describedby={messageId}
            onChange={(event) => {
              onChange(event.target.value);
            }}
            data-testid={testId}
          />
          {trailing === undefined ? null : <span className={styles.trailing}>{trailing}</span>}
        </div>
        {password ? (
          <button
            type="button"
            className={styles.reveal}
            onClick={() => {
              setShown(!shown);
            }}
            aria-label={shown ? t('account.password.hide') : t('account.password.show')}
            aria-pressed={shown}
            data-testid={testId === undefined ? undefined : `${testId}-reveal`}
          >
            {shown ? <EyeOff size={18} strokeWidth={2.4} /> : <Eye size={18} strokeWidth={2.4} />}
          </button>
        ) : null}
      </div>
      <div className={styles.message} id={messageId} aria-live="polite">
        {error !== null ? (
          <span className={styles.error}>{error}</span>
        ) : hint === undefined ? null : (
          <span className={hintTone === 'good' ? styles.goodHint : styles.hint}>{hint}</span>
        )}
      </div>
      {below}
    </div>
  );
}
