import { cx } from './cx.ts';
import styles from './SpeechBubble.module.css';

export interface SpeechBubbleProps {
  readonly text: string;
  /** Shown as a small gold line above the text. */
  readonly speaker?: string;
  /**
   * Which side the tail sits on. `centre` is for a bubble hanging over the
   * head of whoever is speaking: the point sits under the middle of the
   * bubble and aims straight down at him.
   */
  readonly tail?: 'left' | 'right' | 'centre';
  readonly testId?: string;
}

/** What a raccoon just said, floating over its head. */
export function SpeechBubble({
  text,
  speaker,
  tail = 'left',
  testId,
}: SpeechBubbleProps): React.JSX.Element {
  return (
    <div
      className={cx(styles.bubble, styles[tail])}
      role="note"
      data-testid={testId}
    >
      {speaker === undefined ? null : <span className={styles.speaker}>{speaker}</span>}
      {text}
    </div>
  );
}
