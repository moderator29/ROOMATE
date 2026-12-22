/**
 * What a door is doing while a place gets ready.
 *
 * Only a drawn place opens it. Waiting longer changes what it says and what
 * it offers, never what it shows: a door that opened because a clock ran out
 * would open onto black.
 *
 * Slow and stuck are two different things. A place still arriving, a file or
 * a shader at a time, is slow, and trying again would throw away what it has.
 * It is stuck only when nothing at all has arrived for a while.
 */

import { useEffect, useState } from 'react';
import { THRESHOLD_WAIT } from '@roomate/content';
import { useWorldLoad } from '../perf/worldLoad.ts';

type Waiting = 'waiting' | 'slow' | 'stuck';
export type DoorPhase = Waiting | 'open';

/**
 * Times one wait from now: says when it is slow, when it is stuck, and when
 * something arrives after all. Returns what stops it.
 */
export function watchWait(say: (phase: Waiting) => void): () => void {
  let late = false;
  let still: ReturnType<typeof setTimeout> | undefined;
  const listen = (): void => {
    clearTimeout(still);
    const { failed } = useWorldLoad.getState();
    still = setTimeout(
      () => {
        say('stuck');
      },
      failed ? THRESHOLD_WAIT.failedMs : THRESHOLD_WAIT.stuckMs,
    );
    say(late ? 'slow' : 'waiting');
  };
  const slow = setTimeout(() => {
    late = true;
    say('slow');
  }, THRESHOLD_WAIT.slowMs);
  listen();
  const unsubscribe = useWorldLoad.subscribe((now, before) => {
    if (now.news !== before.news || now.failed !== before.failed) listen();
  });
  return () => {
    unsubscribe();
    clearTimeout(slow);
    clearTimeout(still);
  };
}

/** The phase now. `wait` names this wait: a new value starts it again, null stops it. */
export function useDoorPhase(ready: boolean, wait: string | null): DoorPhase {
  const [said, setSaid] = useState<{ wait: string; phase: Waiting } | null>(null);
  useEffect(() => {
    if (ready || wait === null) return;
    return watchWait((phase) => {
      setSaid((last) => (last?.wait === wait && last.phase === phase ? last : { wait, phase }));
    });
  }, [ready, wait]);
  if (ready) return 'open';
  return said !== null && said.wait === wait ? said.phase : 'waiting';
}
