import type { ReactNode } from 'react';
import { cx } from '../ui/cx.ts';
import { feedback } from '../ui/feedback.ts';
import styles from './Choice.module.css';

export interface ChoiceProps {
  readonly label: string;
  readonly selected: boolean;
  readonly onClick: () => void;
  /** Above the word: a `Portrait`, a `Thumb`. With it the choice is a tall key. */
  readonly picture?: ReactNode;
  readonly disabled?: boolean;
  readonly testId?: string | undefined;
}

/**
 * One of several things to pick, as a key you press: a word, or a picture
 * over a word. Off it is quiet; on it is the solid control. For picking who
 * to be, what to wear, how to be: anywhere a form would have used a select.
 */
export function Choice({
  label,
  selected,
  onClick,
  picture,
  disabled = false,
  testId,
}: ChoiceProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(
        styles.choice,
        picture !== undefined && picture !== null && styles.tall,
        selected && styles.on,
      )}
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => {
        feedback('select');
        onClick();
      }}
      data-testid={testId}
    >
      {picture === undefined || picture === null ? null : (
        <span className={styles.picture}>{picture}</span>
      )}
      <span className={styles.word}>{label}</span>
    </button>
  );
}
