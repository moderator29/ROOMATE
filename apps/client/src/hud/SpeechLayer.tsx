/**
 * The bubble queue.
 *
 * A line appears, holds, and fades. The queue is the flat's voice: a need
 * crossing a threshold, an event resolving, a chore finishing, a greeting
 * and a refused interaction all end up here, which is what stops the flat
 * reading as a silent diorama.
 *
 * Two places a line can land. Your own raccoon talks over the middle of the
 * screen, clear of both thumbs, because the camera is already looking at
 * him. A roommate talks over his own head: his bubble is world-anchored the
 * same way his nameplate is, with the tail pointing down at him, so in a
 * room with three raccoons in it you can tell who said what. If two of them
 * speak at once the projector steps the second bubble up rather than letting
 * them land on each other.
 */

import { useCallback, useEffect, useState } from 'react';
import { SPEECH_TIMING, type CharacterId } from '@roomate/content';
import { SpeechBubble } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { clearAnchor, setAnchor } from '../game/anchors.ts';
import { useGameStore, type Bubble } from '../game/store.ts';
import styles from './hud.module.css';

/** How long before the end of a bubble's life the fade starts. */
const FADE_MS = 400;

/** How far above a raccoon's feet his bubble floats, in metres. */
const BUBBLE_HEIGHT = 2.15;

/** The actor id the simulation gives the player's own lines. */
const LOCAL = 'local';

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

  const anchor = useCallback(
    (bubble: Bubble) => (element: HTMLDivElement | null) => {
      const key = `say-${String(bubble.id)}`;
      if (!element) {
        clearAnchor(key);
        return;
      }
      setAnchor(key, element, () => {
        const agent = useGameStore.getState().agents.find((a) => a.id === bubble.actorId);
        return [agent?.x ?? 0, BUBBLE_HEIGHT, agent?.z ?? 0];
      });
    },
    [],
  );

  if (bubbles.length === 0) return null;

  const mine = bubbles.filter((bubble) => bubble.actorId === LOCAL);
  const theirs = bubbles.filter((bubble) => bubble.actorId !== LOCAL);

  return (
    <>
      {mine.length === 0 ? null : (
        <div className={styles.selfBubbles} data-testid="speech-layer">
          {mine.map((bubble) => (
            <span
              key={bubble.id}
              className={cx(styles.bubbleSlot, leaving.includes(bubble.id) && styles.bubbleOut)}
            >
              <SpeechBubble text={bubble.text} />
            </span>
          ))}
        </div>
      )}

      {theirs.length === 0 ? null : (
        <div className={styles.sayLayer} data-testid="speech-world">
          {theirs.map((bubble) => (
            <div
              key={bubble.id}
              className={cx(
                styles.worldAnchor,
                styles.sayAnchor,
                leaving.includes(bubble.id) && styles.bubbleOut,
              )}
              ref={anchor(bubble)}
              data-testid={`say-${bubble.actorId}`}
            >
              <SpeechBubble
                text={bubble.text}
                tail="centre"
                {...speakerOf(bubble.actorId)}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/**
 * The roommate's own name, so a bubble is attributable even mid-crowd.
 *
 * Returned as props to spread rather than as a value, because the kit's
 * `speaker` is optional and `exactOptionalPropertyTypes` will not take an
 * explicit undefined for it.
 */
function speakerOf(actorId: string): { speaker?: string } {
  const roommate = useGameStore
    .getState()
    .roommates.find((r) => r.id === (actorId as CharacterId));
  return roommate === undefined ? {} : { speaker: roommate.name };
}
