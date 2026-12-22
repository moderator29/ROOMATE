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
import { Html } from '@react-three/drei';
import { Vector3, type Camera, type Object3D } from 'three';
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
/** Half the widest bubble and a gutter, pixels: none runs off the side of the screen. */
const HALF_WIDTH_PX = 104;

const seenAt = new Vector3();

/** Over the speaker's head, slid in from the edge when they stand near it. */
export function bubblePlace(
  speaker: Object3D,
  camera: Camera,
  size: { readonly width: number; readonly height: number },
): [number, number] {
  seenAt.setFromMatrixPosition(speaker.matrixWorld).project(camera);
  const x = (seenAt.x * 0.5 + 0.5) * size.width;
  const y = (-seenAt.y * 0.5 + 0.5) * size.height;
  const edge = Math.min(HALF_WIDTH_PX, size.width / 2);
  return [Math.min(Math.max(x, edge), size.width - edge), y];
}

export function TalkBubbles({
  talkRef,
}: {
  readonly talkRef: { readonly current: readonly SaidNow[] };
}): React.JSX.Element {
  const [said, setSaid] = useState<readonly SaidNow[]>([]);
  const since = useRef(0);
  const shown = useRef('');
  useFrame((_, delta) => {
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
        <group key={one.key} position={[one.x, one.y, one.z]}>
          <Html
            calculatePosition={bubblePlace}
            zIndexRange={[20, 10]}
            style={{ pointerEvents: 'none' }}
          >
            <div className={styles.anchor}>
              <div className={styles.card}>
                <SpeechBubble text={one.text} tail="centre" tone={one.murmur ? 'whisper' : 'say'} />
              </div>
            </div>
          </Html>
        </group>
      ))}
    </>
  );
}
