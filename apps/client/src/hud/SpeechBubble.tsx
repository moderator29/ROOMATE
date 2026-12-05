/**
 * A line somebody in the flat just said: white, rounded, with a tail, as the
 * HUD board draws it.
 *
 * **Stand-in.** Agent A1 owns `apps/client/src/ui`; when a `SpeechBubble`
 * lands there with these props, delete this file and change the import.
 */

import { cx } from '../ui/cx.ts';
import styles from './hud.module.css';

export interface SpeechBubbleProps {
  readonly text: string;
  /** True once the line is on its way out, for the fade. */
  readonly leaving?: boolean;
}

export function SpeechBubble({ text, leaving = false }: SpeechBubbleProps): React.JSX.Element {
  return (
    <span className={cx(styles.bubble, leaving && styles.bubbleOut)} data-testid="speech-bubble">
      {text}
      <span className={styles.bubbleTail} aria-hidden />
    </span>
  );
}
