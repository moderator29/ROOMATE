import type { ReactNode } from 'react';
import { Spinner } from './Spinner.tsx';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 's' | 'm' | 'l';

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
  const classes = [styles.button, styles[variant], styles[size]];
  if (block) classes.push(styles.block);
  if (loading) classes.push(styles.loading);

  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      className={classes.join(' ')}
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
          <Spinner size={20} />
        </span>
      ) : null}
    </button>
  );
}
