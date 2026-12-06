import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { feedback, type FeedbackKind } from './feedback.ts';
import styles from './IconButton.module.css';

export type IconButtonTone = 'plain' | 'gold' | 'danger';

export interface IconButtonProps {
  /** The Lucide glyph. Never a letter, never an emoji. */
  readonly icon: ReactNode;
  /** Read out by screen readers and shown as the title on a pointer. */
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly tone?: IconButtonTone;
  /** What the press sounds and feels like. Defaults to the plain tap. */
  readonly feedback?: FeedbackKind;
  readonly testId?: string;
}

/**
 * A round 44px control that carries only an icon: undo, randomise, reset.
 *
 * It is never the only way to do something — every action it offers also has
 * a worded route — so an icon alone is a shortcut, not a riddle.
 */
export function IconButton({
  icon,
  label,
  onClick,
  disabled = false,
  tone = 'plain',
  feedback: kind = 'tap',
  testId,
}: IconButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.button, tone !== 'plain' && styles[tone])}
      onClick={() => {
        feedback(kind);
        onClick();
      }}
      disabled={disabled}
      aria-label={label}
      title={label}
      data-testid={testId}
    >
      {icon}
    </button>
  );
}
