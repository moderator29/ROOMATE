import type { IconComponent } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { feedback, type FeedbackKind } from '../ui/feedback.ts';
import { Icon } from './Icon.tsx';
import styles from './IconButton.module.css';

export interface IconButtonProps {
  readonly icon: IconComponent;
  /** What it does, for a screen reader and a long press. Always given. */
  readonly label: string;
  readonly onClick?: (() => void) | undefined;
  /** quiet is the default: most icon buttons are not the point. glass stands over a stage. */
  readonly variant?: 'primary' | 'secondary' | 'quiet' | 'glass';
  /** s is 36 to the eye and still 44 to the thumb. */
  readonly size?: 's' | 'm';
  readonly disabled?: boolean;
  /** For a control that stays on: mute, a filter, a pinned thing. */
  readonly pressed?: boolean | undefined;
  /** An unread count. Zero draws nothing; past 9 it reads 9+. */
  readonly count?: number | undefined;
  readonly feedback?: FeedbackKind;
  readonly testId?: string | undefined;
  /** Gallery only: draws a pointer state without a pointer. */
  readonly force?: 'hover' | 'pressed' | 'focus' | undefined;
}

export function IconButton({
  icon,
  label,
  onClick,
  variant = 'quiet',
  size = 'm',
  disabled = false,
  pressed,
  count,
  feedback: kind = 'tap',
  testId,
  force,
}: IconButtonProps): React.JSX.Element {
  const unread = count !== undefined && count > 0;
  return (
    <button
      type="button"
      className={cx(styles.key, styles[variant], styles[size], pressed === true && styles.on)}
      onClick={() => {
        if (onClick !== undefined) feedback(kind);
        onClick?.();
      }}
      disabled={disabled}
      aria-label={unread ? `${label}, ${String(count)}` : label}
      aria-pressed={pressed}
      title={label}
      data-force={force}
      data-testid={testId}
    >
      <Icon icon={icon} size="m" />
      {unread ? (
        <span className={styles.count} aria-hidden="true">
          {count > 9 ? '9+' : String(count)}
        </span>
      ) : null}
    </button>
  );
}
