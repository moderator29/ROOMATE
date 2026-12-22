import type { ReactNode } from 'react';
import { t } from '@roomate/content';
import type { IconComponent } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { feedback, type FeedbackKind } from '../ui/feedback.ts';
import { Icon } from './Icon.tsx';
import { Spinner } from './Spinner.tsx';
import styles from './Button.module.css';

/**
 * primary      gold: the one important action on a screen. One per view.
 * secondary    the solid control: ink on daylight, white on ink.
 * quiet        a tint of the ground: anything that is not the point.
 * glass        see-through ink: a key that stands over a stage or a picture.
 * destructive  red: it deletes, leaves or spends for good.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'glass' | 'destructive';

/** s is 36 to the eye and still 44 to the thumb; m is 44; l is 52. */
export type ButtonSize = 's' | 'm' | 'l';

export interface ButtonProps {
  readonly children: ReactNode;
  readonly onClick?: (() => void) | undefined;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  /** Fill the width of the container. */
  readonly block?: boolean;
  readonly disabled?: boolean;
  /** Shows a spinner, keeps the word and blocks the press. */
  readonly loading?: boolean;
  /** What it is doing while it waits: "Saving", "Moving in". */
  readonly loadingLabel?: string | undefined;
  /** A glyph from `ui/icons`, before the word. The kit sizes it. */
  readonly icon?: IconComponent | undefined;
  /** A glyph after the word: an arrow on a way forward. */
  readonly iconEnd?: IconComponent | undefined;
  readonly type?: 'button' | 'submit';
  readonly ariaLabel?: string | undefined;
  /** The haptic the press gives. Controls make no sound. */
  readonly feedback?: FeedbackKind;
  readonly testId?: string | undefined;
  /** Gallery only: draws a pointer state without a pointer. */
  readonly force?: 'hover' | 'pressed' | 'focus' | undefined;
}

export function Button({
  children,
  onClick,
  variant = 'secondary',
  size = 'm',
  block = false,
  disabled = false,
  loading = false,
  loadingLabel,
  icon,
  iconEnd,
  type = 'button',
  ariaLabel,
  feedback: kind = 'tap',
  testId,
  force,
}: ButtonProps): React.JSX.Element {
  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      className={cx(
        styles.button,
        styles[variant],
        styles[size],
        block && styles.block,
        loading && styles.loading,
      )}
      onClick={() => {
        if (onClick !== undefined || type === 'submit') feedback(kind);
        onClick?.();
      }}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      data-force={force}
      data-testid={testId}
    >
      {loading ? (
        <Spinner size={size === 's' ? 's' : 'm'} label={loadingLabel ?? t('kit.button.working')} />
      ) : icon === undefined ? null : (
        <Icon icon={icon} size={size === 's' ? 's' : 'm'} />
      )}
      <span className={styles.word}>{loading ? (loadingLabel ?? children) : children}</span>
      {iconEnd === undefined || loading ? null : (
        <Icon icon={iconEnd} size={size === 's' ? 's' : 'm'} />
      )}
    </button>
  );
}
