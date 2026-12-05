/**
 * The bubble queue.
 *
 * A line appears, holds, and fades. The queue is the flat's voice: a need
 * crossing a threshold, an event resolving, a chore finishing and a refused
 * interaction all end up here, which is what stops the flat reading as a
 * silent diorama.
 *
 * The local raccoon's lines sit over the middle of the screen, clear of both
 * thumbs. Lines from other raccoons hang over their heads, which is the net
 * layer's job once there are other raccoons to hang them over.
 */

import { useEffect, useState } from 'react';
import { SPEECH_TIMING } from '@roomate/content';
import { SpeechBubble } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

/** How long before the end of a bubble's life the fade starts. */
const FADE_MS = 400;

export function SpeechLayer(): React.JSX.Element | null {
  const bubbles = useGameStore((s) => s.bubbles);
  const [leaving, setLeaving] = useState<readonly number[]>([]);

  useEffect(() => {
    const timers = bubbles.map((bubble) =>
      window.setTimeout(
        () => {
          setLeaving((current) => [...current, bubble.id]);
        },
        Math.max(0, SPEECH_TIMING.holdSeconds * 1000 - FADE_MS),
      ),
    );
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [bubbles]);

  if (bubbles.length === 0) return null;

  return (
    <div className={styles.selfBubbles} data-testid="speech-layer">
      {bubbles.map((bubble) => (
        <span
          key={bubble.id}
          className={cx(styles.bubbleSlot, leaving.includes(bubble.id) && styles.bubbleOut)}
        >
          <SpeechBubble text={bubble.text} />
        </span>
      ))}
    </div>
  );
}
