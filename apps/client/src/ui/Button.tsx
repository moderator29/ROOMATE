import type { ReactNode } from 'react';
import { Spinner } from './Spinner.tsx';
import { cx } from './cx.ts';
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
      onClick={onClick}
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
