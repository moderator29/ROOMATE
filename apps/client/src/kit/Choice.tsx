import type { ReactNode } from 'react';
import { Check } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { feedback } from '../ui/feedback.ts';
import { Icon } from './Icon.tsx';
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
 * A name is never cut: under a picture it may take two lines.
 */
export function Choice({
  label,
  selected,
  onClick,
  picture,
  disabled = false,
  testId,
}: ChoiceProps): React.JSX.Element {
  const tall = picture !== undefined && picture !== null;
  return (
    <button
      type="button"
      className={cx(styles.choice, tall && styles.tall, selected && styles.on)}
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => {
        feedback('select');
        onClick();
      }}
      data-testid={testId}
    >
      {tall ? <span className={styles.picture}>{picture}</span> : null}
      {/* Chosen: gold, the one colour kept for what is the player's own. */}
      {tall && selected ? (
        <span className={styles.tick}>
          <Icon icon={Check} size="s" />
        </span>
      ) : null}
      <span className={styles.word}>{label}</span>
    </button>
  );
}
