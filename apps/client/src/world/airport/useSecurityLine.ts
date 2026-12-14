/**
 * The terminal's walkable space with the security line closed or open, for
 * the raccoon walking it. Rechecked a few times a second, like the prompts.
 */

import { useEffect, useMemo, useState } from 'react';
import { simMinute, type Obstacles } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { useFlight } from '../../state/flight.ts';
import { SECURITY_LINE, securityHolds } from './securityBarrier.ts';

const POLL_MS = 200;

export function useSecurityLine(
  active: boolean,
  at: { readonly current: { readonly x: number } },
  base: Obstacles,
): Obstacles {
  const [closed, setClosed] = useState(active);
  useEffect(() => {
    if (!active) {
      setClosed(false);
      return;
    }
    const poll = (): void => {
      const now = simMinute(useGameStore.getState().clock);
      setClosed(securityHolds(at.current.x, useFlight.getState().ticket, now));
    };
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [active, at]);

  return useMemo(
    () =>
      closed && SECURITY_LINE !== null ? { ...base, boxes: [...base.boxes, SECURITY_LINE] } : base,
    [closed, base],
  );
}
