import type { ReactNode } from 'react';
import type { IconComponent } from '../ui/icons/index.ts';
import { ChevronRight } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { feedback } from '../ui/feedback.ts';
import { Icon } from './Icon.tsx';
import styles from './Row.module.css';

export interface RowProps {
  readonly title: string;
  /** One quieter line under the title. */
  readonly detail?: string | undefined;
  readonly icon?: IconComponent | undefined;
  /** A picture where there is one: a `Thumb`, a `Portrait`. Wins over `icon`. */
  readonly leading?: ReactNode;
  /** At the far end: a Price, a count, a Toggle. */
  readonly trailing?: ReactNode;
  /** Given, the whole row is one button and draws a chevron. */
  readonly onClick?: (() => void) | undefined;
  readonly disabled?: boolean;
  readonly selected?: boolean | undefined;
  readonly testId?: string | undefined;
}

/** One line of a list. A list is read; a card is chosen. */
export function Row({
  title,
  detail,
  icon,
  leading,
  trailing,
  onClick,
  disabled = false,
  selected,
  testId,
}: RowProps): React.JSX.Element {
  const inner = (
    <>
      {leading ??
        (icon === undefined ? null : (
          <span className={styles.mark}>
            <Icon icon={icon} size="l" />
          </span>
        ))}
      <span className={styles.words}>
        <span className={styles.title}>{title}</span>
        {detail === undefined ? null : <span className={styles.detail}>{detail}</span>}
      </span>
      {trailing === undefined || trailing === null ? null : (
        <span className={styles.trailing}>{trailing}</span>
      )}
      {onClick === undefined ? null : (
        <span className={styles.chevron}>
          <Icon icon={ChevronRight} size="m" />
        </span>
      )}
    </>
  );

  if (onClick === undefined) {
    return (
      <div className={cx(styles.row, selected === true && styles.selected)} data-testid={testId}>
        {inner}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={cx(styles.row, styles.pressable, selected === true && styles.selected)}
      onClick={() => {
        feedback('tap');
        onClick();
      }}
      disabled={disabled}
      aria-current={selected === true ? 'true' : undefined}
      data-testid={testId}
    >
      {inner}
    </button>
  );
}

export interface ListProps {
  readonly children: ReactNode;
  /** Names the list for a screen reader. */
  readonly label?: string | undefined;
  readonly testId?: string | undefined;
}

/** Rows on one raised surface, a quiet line between each. */
export function List({ children, label, testId }: ListProps): React.JSX.Element {
  return (
    <div className={styles.list} role="group" aria-label={label} data-testid={testId}>
      {children}
    </div>
  );
}
