import type { ReactNode } from 'react';
import { Spinner } from './Spinner.tsx';
import { cx } from './cx.ts';
import { feedback, type FeedbackKind } from './feedback.ts';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'calm';
export type ButtonSize = 's' | 'm' | 'l' | 'xl';

export interface ButtonProps {
  readonly children: ReactNode;
  readonly onClick?: (() => void) | undefined;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  /** Fill the width of the container. */
  readonly block?: boolean;
  readonly disabled?: boolean;
  /** Shows a spinner, blanks the label and blocks the press. */
  readonly loading?: boolean;
  /** A Lucide icon, already sized by the caller. */
  readonly icon?: ReactNode;
  readonly type?: 'button' | 'submit';
  readonly ariaLabel?: string;
  /**
   * What the press sounds and feels like. Defaults to the plain tap: a
   * button that completes something passes 'confirm', one that backs out
   * passes 'cancel', and a control inside an already-noisy interaction
   * passes 'none'.
   */
  readonly feedback?: FeedbackKind;
  readonly testId?: string;
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'm',
  block = false,
  disabled = false,
  loading = false,
  icon,
  type = 'button',
  ariaLabel,
  feedback: kind = 'tap',
  testId,
}: ButtonProps): React.JSX.Element {
  const className = cx(
    styles.button,
    styles[variant],
    styles[size],
    block && styles.block,
    loading && styles.loading,
  );

  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      className={className}
      onClick={() => {
        // A button with nothing wired to it and no form to submit is a
        // placeholder; it should not chirp as though something happened.
        if (onClick !== undefined || type === 'submit') feedback(kind);
        onClick?.();
      }}
      disabled={disabled || loading}
      aria-busy={loading}
      aria-label={ariaLabel}
      data-testid={testId}
    >
      <span className={styles.label}>
        {icon}
        {children}
      </span>
      {loading ? (
        <span className={styles.spinnerSlot}>
          <Spinner size={20} tone="current" />
        </span>
      ) : null}
    </button>
  );
}
