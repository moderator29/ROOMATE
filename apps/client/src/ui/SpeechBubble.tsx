import { cx } from './cx.ts';
import styles from './SpeechBubble.module.css';

export interface SpeechBubbleProps {
  readonly text: string;
  /** Shown as a small gold line above the text. */
  readonly speaker?: string;
  /** Which side the tail sits on. */
  readonly tail?: 'left' | 'right';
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
      className={cx(styles.bubble, tail === 'right' ? styles.right : styles.left)}
      role="note"
      data-testid={testId}
    >
      {speaker === undefined ? null : <span className={styles.speaker}>{speaker}</span>}
      {text}
    </div>
  );
}
