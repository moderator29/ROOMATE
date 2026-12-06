import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { feedback, type FeedbackKind } from './feedback.ts';
import styles from './Chip.module.css';

export interface ChipProps {
  readonly children: ReactNode;
  readonly selected?: boolean;
  readonly onClick?: (() => void) | undefined;
  readonly disabled?: boolean;
  readonly icon?: ReactNode;
  /** What the press sounds and feels like. Defaults to a selection. */
  readonly feedback?: FeedbackKind;
  readonly testId?: string;
}

/** A small pill: a filter, a tag, or one option in a picker. */
export function Chip({
  children,
  selected = false,
  onClick,
  disabled = false,
  icon,
  feedback: kind = 'select',
  testId,
}: ChipProps): React.JSX.Element {
  const className = cx(styles.chip, selected && styles.selected, onClick && styles.pressable);

  if (!onClick) {
    return (
      <span className={className} data-testid={testId}>
        {icon}
        {children}
      </span>
    );
  }

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        feedback(kind);
        onClick();
      }}
      disabled={disabled}
      aria-pressed={selected}
      data-testid={testId}
    >
      {icon}
      {children}
    </button>
  );
}
