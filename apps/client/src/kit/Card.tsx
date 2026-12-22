import type { ReactNode } from 'react';
import { Check } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { feedback } from '../ui/feedback.ts';
import { Icon } from './Icon.tsx';
import styles from './Card.module.css';

export interface CardProps {
  readonly children: ReactNode;
  /** Given, the whole card is one button. */
  readonly onClick?: (() => void) | undefined;
  /** The picked one of a set: an ink ring and a tick. */
  readonly selected?: boolean | undefined;
  readonly disabled?: boolean;
  /** raised stands on the ground; sunken is set into it. */
  readonly tone?: 'raised' | 'sunken';
  /** No padding: for a card whose picture runs to its edges. */
  readonly flush?: boolean;
  readonly ariaLabel?: string | undefined;
  readonly className?: string | undefined;
  readonly testId?: string | undefined;
}

/**
 * A thing you can pick or read as one: an item, an outfit, a job. Told from
 * its ground by a lighter fill and soft light, never by a frame.
 */
export function Card({
  children,
  onClick,
  selected,
  disabled = false,
  tone = 'raised',
  flush = false,
  ariaLabel,
  className,
  testId,
}: CardProps): React.JSX.Element {
  const classes = cx(
    styles.card,
    styles[tone],
    flush && styles.flush,
    selected === true && styles.selected,
    className,
  );
  const tick =
    selected === true ? (
      <span className={styles.tick}>
        <Icon icon={Check} size="s" />
      </span>
    ) : null;

  if (onClick === undefined) {
    return (
      <div className={classes} aria-label={ariaLabel} data-testid={testId}>
        {children}
        {tick}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={cx(classes, styles.pressable)}
      onClick={() => {
        feedback('tap');
        onClick();
      }}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={ariaLabel}
      data-testid={testId}
    >
      {children}
      {tick}
    </button>
  );
}
