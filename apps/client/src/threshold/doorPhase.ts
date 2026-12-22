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

export type DoorPhase = 'waiting' | 'slow' | 'stuck' | 'open';

/** How long nothing may arrive before the door offers a way out, in milliseconds. */
export function stillAllowed(failed: boolean): number {
  return failed ? THRESHOLD_WAIT.failedMs : THRESHOLD_WAIT.stuckMs;
}

export function doorPhase(ready: boolean, late: boolean, still: boolean): DoorPhase {
  if (ready) return 'open';
  if (still) return 'stuck';
  return late ? 'slow' : 'waiting';
}

/** Whether `ms` have passed since `since` last changed. Null stops the clock. */
function usePassed(ms: number, since: string | null): boolean {
  const [passed, setPassed] = useState<string | null>(null);
  useEffect(() => {
    if (since === null) return;
    const timer = window.setTimeout(() => {
      setPassed(since);
    }, ms);
    return () => {
      window.clearTimeout(timer);
    };
  }, [ms, since]);
  return since !== null && passed === since;
}

/** The phase now. `wait` names this wait: a new value starts both clocks again, null stops them. */
export function useDoorPhase(ready: boolean, wait: string | null): DoorPhase {
  const news = useWorldLoad((s) => s.news);
  const failed = useWorldLoad((s) => s.failed);
  const waiting = ready ? null : wait;
  const late = usePassed(THRESHOLD_WAIT.slowMs, waiting);
  const still = usePassed(
    stillAllowed(failed),
    waiting === null ? null : `${waiting} ${String(news)}`,
  );
  return doorPhase(ready, late, still);
}
