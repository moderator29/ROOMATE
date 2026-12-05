import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { tap } from './haptics.ts';
import styles from './SegmentedControl.module.css';

export interface SegmentOption<Id extends string = string> {
  readonly id: Id;
  readonly label: string;
  /** A Lucide glyph, sized by the caller. Optional: the label always shows. */
  readonly icon?: ReactNode;
  readonly disabled?: boolean;
}

export interface SegmentedControlProps<Id extends string = string> {
  /** Says what the group is for, for a screen reader. Not drawn. */
  readonly label: string;
  readonly options: readonly SegmentOption<Id>[];
  readonly value: Id;
  readonly onChange: (id: Id) => void;
  /** Fill the width of the container, each segment an equal share. */
  readonly block?: boolean;
  readonly testId?: string;
}

/**
 * One choice out of two to four, in a sunken night well with the chosen
 * option raised out of it on a gold key.
 *
 * A row of loose chips makes the player read every pill to find the current
 * one; here the well groups them and the raised key is visible at a glance,
 * which is what the app board does with its four category rows. Choice is
 * carried by elevation and position as well as by colour.
 */
export function SegmentedControl<Id extends string = string>({
  label,
  options,
  value,
  onChange,
  block = false,
  testId,
}: SegmentedControlProps<Id>): React.JSX.Element {
  return (
    <div
      className={cx(styles.well, block && styles.block)}
      role="group"
      aria-label={label}
      data-testid={testId}
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            className={cx(styles.segment, selected && styles.selected)}
            aria-pressed={selected}
            disabled={option.disabled ?? false}
            onClick={() => {
              if (selected) return;
              tap();
              onChange(option.id);
            }}
            data-testid={`segment-${option.id}`}
          >
            {option.icon === undefined ? null : (
              <span className={styles.icon} aria-hidden="true">
                {option.icon}
              </span>
            )}
            <span className={styles.text}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
