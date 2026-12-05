/**
 * The bubble queue.
 *
 * A line appears, holds, and fades. The queue is the flat's voice: needs
 * crossing a threshold, an event resolving, a chore finishing and a refused
 * interaction all end up here, which is what stops the flat feeling like a
 * silent diorama.
 *
 * The local player's own lines sit over the middle of the screen, clear of
 * both thumbs; lines from other raccoons hang over their heads, which is the
 * net layer's job once there are other raccoons.
 */

import { useEffect, useState } from 'react';
import { SPEECH_TIMING } from '@roomate/content';
import { SpeechBubble } from './SpeechBubble.tsx';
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
        <SpeechBubble key={bubble.id} text={bubble.text} leaving={leaving.includes(bubble.id)} />
      ))}
    </div>
  );
}
