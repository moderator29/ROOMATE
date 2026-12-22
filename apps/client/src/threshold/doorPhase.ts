/**
 * What a door is doing while a place gets ready.
 *
 * Only a drawn place opens it. Waiting longer changes what it says and what
 * it offers, never what it shows: a door that opened because a clock ran out
 * would open onto black.
 */

import { useEffect, useState } from 'react';
import { THRESHOLD_WAIT } from '@roomate/content';

export type DoorPhase = 'waiting' | 'slow' | 'stuck' | 'open';

export function doorPhase(ready: boolean, waitedMs: number): DoorPhase {
  if (ready) return 'open';
  if (waitedMs >= THRESHOLD_WAIT.stuckMs) return 'stuck';
  return waitedMs >= THRESHOLD_WAIT.slowMs ? 'slow' : 'waiting';
}

/** The phase now. `wait` names this wait: a new value starts the clock again, null stops it. */
export function useDoorPhase(ready: boolean, wait: string | null): DoorPhase {
  const [waited, setWaited] = useState(0);
  useEffect(() => {
    setWaited(0);
    if (wait === null || ready) return;
    const timers = [THRESHOLD_WAIT.slowMs, THRESHOLD_WAIT.stuckMs].map((ms) =>
      window.setTimeout(() => {
        setWaited(ms);
      }, ms),
    );
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [ready, wait]);
  return doorPhase(ready, waited);
}
