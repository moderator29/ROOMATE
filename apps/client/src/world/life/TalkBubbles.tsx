/**
 * What the people talking on the pavement are saying: a short bubble over
 * whoever has the floor, a line from `CONVERSATION.lines` or, more often
 * than not, only a murmur. Only over talkers near the player, and never
 * more than `CONVERSATION.bubbleMax` at once, so the street reads as
 * chatter and never as a wall of text over the game.
 *
 * `Crowd.tsx` writes what is being said into `talkRef` every frame; this
 * reads it a few times a second, which is as often as a bubble changes.
 */

import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { OverHead } from '../../scene/OverHead.tsx';
import { SpeechBubble } from '../../ui/SpeechBubble.tsx';
import styles from './TalkBubbles.module.css';

export interface SaidNow {
  /** A new key for every new turn, so a new line eases in. */
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly text: string;
  readonly murmur: boolean;
}

const EVERY_S = 0.25;
const AT_HEAD = [0, 0, 0] as const;

export function TalkBubbles({
  talkRef,
}: {
  readonly talkRef: { readonly current: readonly SaidNow[] };
}): React.JSX.Element {
  const [said, setSaid] = useState<readonly SaidNow[]>([]);
  const since = useRef(0);
  const shown = useRef('');
  const heads = useRef(new Map<string, Group>());
  useFrame((_, delta) => {
    /* A bubble goes along with whoever is saying it. */
    for (const one of talkRef.current)
      heads.current.get(one.key)?.position.set(one.x, one.y, one.z);
    since.current += delta;
    if (since.current < EVERY_S) return;
    since.current = 0;
    const now = talkRef.current;
    const keys = now.map((one) => one.key).join('|');
    if (keys === shown.current) return;
    shown.current = keys;
    setSaid(now);
  });
  return (
    <>
      {said.map((one) => (
        <group
          key={one.key}
          position={[one.x, one.y, one.z]}
          ref={(head) => {
            if (head === null) heads.current.delete(one.key);
            else heads.current.set(one.key, head);
          }}
        >
          <OverHead position={AT_HEAD}>
            <div className={styles.card}>
              <SpeechBubble text={one.text} tail="centre" tone={one.murmur ? 'whisper' : 'say'} />
            </div>
          </OverHead>
        </group>
      ))}
    </>
  );
}
