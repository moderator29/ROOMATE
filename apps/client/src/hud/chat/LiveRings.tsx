/**
 * The speaking ring over your own raccoon: the plainest reminder there is
 * that your microphone is open, ringing out while your voice is going out.
 *
 * Everybody else's ring hangs off their nameplate (`net/Nameplate.tsx`), so
 * it can never sit on a name. Your own raccoon wears no plate, so its ring
 * floats over the ears on its own.
 */

import { useCallback } from 'react';
import { Mic } from '../../ui/icons/index.ts';
import { cx } from '../../ui/cx.ts';
import { clearAnchor, setAnchor } from '../../game/anchors.ts';
import { useNetStore } from '../../net/store.ts';
import { useChatStore } from './chatStore.ts';
import { useLiveVoiceOn } from './livePrefs.ts';
import styles from './chat.module.css';

/** Just over the ears, under where a bubble hangs. */
const RING_HEIGHT = 1.75;
const KEY = 'live-self';

export interface LiveRingsProps {
  readonly selfAt: { readonly current: readonly [number, number, number] };
}

export function LiveRings({ selfAt }: LiveRingsProps): React.JSX.Element | null {
  const you = useNetStore((s) => s.roommates.find((mate) => mate.isYou));
  const speaking = useChatStore((s) => s.speaking);
  const enabled = useLiveVoiceOn();

  const anchor = useCallback(
    (element: HTMLDivElement | null) => {
      if (element === null) {
        clearAnchor(KEY);
        return;
      }
      setAnchor(KEY, element, () => [selfAt.current[0], RING_HEIGHT, selfAt.current[2]]);
    },
    [selfAt],
  );

  if (!enabled || you === undefined || !you.liveMic) return null;
  const live = speaking.includes(you.sessionId);

  return (
    <div className={styles.worldLayer}>
      <div
        className={styles.ringAnchor}
        ref={anchor}
        data-testid="live-ring-self"
        data-speaking={live ? 'true' : 'false'}
        aria-hidden="true"
      >
        <span className={cx(styles.ring, live && styles.ringLive)}>
          <Mic size={14} strokeWidth={2.6} />
        </span>
      </div>
    </div>
  );
}
