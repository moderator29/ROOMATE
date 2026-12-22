/**
 * What a door is doing while a place gets ready.
 *
 * Only a drawn place opens it. Waiting longer changes what it says and what
 * it offers, never what it shows: a door that opened because a clock ran out
 * would open onto black.
 *
 * Slow and stuck are two different things. A place still arriving, a file or
 * a shader at a time, is slow, and trying again would throw away what it has.
 * It is stuck only when nothing at all has moved for a while: no file in, no
 * shader built, no texture sent, no batch drawn.
 */

import { useEffect, useState } from 'react';
import { THRESHOLD_WAIT } from '@roomate/content';
import { useWorldLoad } from '../perf/worldLoad.ts';

/** How often the clock looks. */
const TICK_MS = 1_000;

type Waiting = 'waiting' | 'slow' | 'stuck';
export type DoorPhase = Waiting | 'open';

/**
 * Times one wait from now: says when it is slow, when it is stuck, and when
 * something arrives after all. Returns what stops it.
 *
 * It counts seconds the page was awake. A graphics driver building a shader
 * can hold a slow phone still for longer than any allowance; that is work,
 * and when the page wakes it is one tick, not a reason to say it is stuck.
 */
export function watchWait(say: (phase: Waiting) => void): () => void {
  let late = false;
  let still: ReturnType<typeof setInterval> | undefined;
  const listen = (): void => {
    clearInterval(still);
    const { failed, lost } = useWorldLoad.getState();
    if (lost) {
      say('stuck');
      return;
    }
    let left = (failed ? THRESHOLD_WAIT.failedMs : THRESHOLD_WAIT.stuckMs) / TICK_MS;
    still = setInterval(() => {
      left -= 1;
      if (left > 0) return;
      clearInterval(still);
      say('stuck');
    }, TICK_MS);
    say(late ? 'slow' : 'waiting');
  };
  const slow = setTimeout(() => {
    late = true;
    if (!useWorldLoad.getState().lost) say('slow');
  }, THRESHOLD_WAIT.slowMs);
  listen();
  const unsubscribe = useWorldLoad.subscribe((now, before) => {
    if (now.news !== before.news || now.failed !== before.failed || now.lost !== before.lost)
      listen();
  });
  return () => {
    unsubscribe();
    clearTimeout(slow);
    clearInterval(still);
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
