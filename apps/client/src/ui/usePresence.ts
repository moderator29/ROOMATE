import { useEffect, useRef, useState } from 'react';
import { useLeaving } from './leaving.ts';
import { prefersReducedMotion } from './useReducedMotion.ts';

export type PresenceState = 'entering' | 'leaving';

export interface Presence {
  /** Keep rendering: either it is open, or it is still animating out. */
  readonly mounted: boolean;
  /** Which half of the transition we are in. Drives the exit class. */
  readonly state: PresenceState;
}

/**
 * Lets something animate out before it unmounts.
 *
 * A panel that disappears the instant `open` goes false pops, which
 * CLAUDE.md section 6 forbids: every dismiss has to ease. React has no
 * built-in way to delay an unmount, so this holds the element for the length
 * of its exit animation and reports which half of the transition it is in.
 *
 * Reduced motion skips the wait entirely rather than animating at zero
 * duration, so nothing lingers on screen for no reason.
 */
export function usePresence(asked: boolean, exitMs: number): Presence {
  /* Drawn over the whole page, so it goes as soon as its screen is left, not after it. */
  const leaving = useLeaving();
  const open = asked && !leaving;
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<PresenceState>(open ? 'entering' : 'leaving');
  const timer = useRef(0);

  useEffect(() => {
    window.clearTimeout(timer.current);

    if (open) {
      setMounted(true);
      setState('entering');
      return;
    }

    setState('leaving');
    if (prefersReducedMotion() || exitMs <= 0) {
      setMounted(false);
      return;
    }

    timer.current = window.setTimeout(() => {
      setMounted(false);
    }, exitMs);

    return () => {
      window.clearTimeout(timer.current);
    };
  }, [open, exitMs]);

  return { mounted, state };
}
