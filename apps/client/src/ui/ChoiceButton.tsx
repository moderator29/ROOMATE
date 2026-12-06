import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import styles from './ChoiceButton.module.css';

export interface ChoiceButtonProps {
  /** Counting from one. Drawn in the numbered key on the left. */
  readonly index: number;
  /** What the raccoon would say or do. One short line. */
  readonly children: string;
  readonly onClick: () => void;
  /** A consequence worth warning about: the coral key. */
  readonly risky?: boolean;
  /** Refused, with the reason shown in the hint line. */
  readonly disabled?: boolean;
  /** Why it is refused, or what it costs. One short line. */
  readonly hint?: string;
  readonly testId?: string;
}

/**
 * One numbered answer in a conversation: "1. Give it back", "2. Share it",
 * "3. Ignore him" — the three-choice panel from both concept boards.
 *
 * The number is a key on the left rather than part of the sentence, so the
 * line stays readable at any length and the choices scan as a stack.
 */
export function ChoiceButton({
  index,
  children,
  onClick,
  risky = false,
  disabled = false,
  hint,
  testId,
}: ChoiceButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.choice, risky && styles.risky)}
      disabled={disabled}
      onClick={() => {
        feedback(risky ? 'warning' : 'tap');
        onClick();
      }}
      data-testid={testId}
    >
      <span className={styles.key} aria-hidden="true">
        {index}
      </span>
      <span className={styles.text}>
        <span className={styles.line}>{children}</span>
        {hint === undefined ? null : <span className={styles.hint}>{hint}</span>}
      </span>
    </button>
  );
}
