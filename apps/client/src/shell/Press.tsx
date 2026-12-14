import type { ReactNode } from 'react';
import { cx } from '../ui/index.ts';
import styles from './Press.module.css';

export interface PressProps {
  readonly children?: ReactNode;
  readonly onClick: () => void;
  /** The caller's layout and surface: a row, a card, a tab, a tile. */
  readonly className?: string | undefined;
  readonly pressed?: boolean;
  /** Marks the chosen item of a set of tabs. */
  readonly current?: boolean;
  readonly disabled?: boolean;
  /**
   * A press target that is not a control of its own (the world behind a
   * sheet, which is a second way to the back key): out of the tab order and
   * hidden from screen readers.
   */
  readonly decorative?: boolean;
  readonly testId?: string;
}

/**
 * Every pressable surface on Lane 35's screens that is not a worded key, an
 * icon key or a chip: a menu row, the Home hero, a settings tab, a cast
 * tile. One `<button>` with every state (hover for pointers only, press,
 * focus, disabled) so the screens never hand-style one again.
 *
 * The seam for Lane 25's control family: when `ui/family.module.css`
 * lands, `Press.module.css` composes its base and nothing calling this
 * changes.
 */
export function Press({
  children,
  onClick,
  className,
  pressed,
  current = false,
  disabled = false,
  decorative = false,
  testId,
}: PressProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.press, className)}
      onClick={onClick}
      disabled={disabled}
      {...(pressed === undefined ? {} : { 'aria-pressed': pressed })}
      {...(current ? { 'aria-current': 'page' as const } : {})}
      {...(decorative ? { tabIndex: -1, 'aria-hidden': true } : {})}
      data-testid={testId}
    >
      {children}
    </button>
  );
}
