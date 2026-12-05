import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import styles from './Chip.module.css';

export interface ChipProps {
  readonly children: ReactNode;
  readonly selected?: boolean;
  readonly onClick?: (() => void) | undefined;
  readonly disabled?: boolean;
  readonly icon?: ReactNode;
  readonly testId?: string;
}

/** A small pill: a filter, a tag, or one option in a picker. */
export function Chip({
  children,
  selected = false,
  onClick,
  disabled = false,
  icon,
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
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      data-testid={testId}
    >
      {icon}
      {children}
    </button>
  );
}
