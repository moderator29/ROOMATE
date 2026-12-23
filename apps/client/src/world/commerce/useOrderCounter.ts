/**
 * Which food-court counter the raccoon is standing at, if any.
 *
 * Polled eight times a second, as the venue counters are, because walking up
 * to a till is a handful of events in a session and a React render on every
 * frame of a walk would cost more than the whole hall does to draw. The spot
 * is the player's own till (`playerOrderSpot`), the second till beside the
 * queue's, so the player is served without standing in the line.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  FORKYARD_COUNTERS,
  FORKYARD_PLACE,
  greenCafeCounter,
  playerOrderSpot,
  THE_GREEN,
  type UnitSlot,
} from '@roomate/content';
import { COUNTER_REACH } from '../venue/stands.ts';

export interface OrderCounterWatch {
  readonly place: string;
  /** The raccoon, read on each poll. */
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  /** Off while a crossing runs, so a panel cannot open mid-step. */
  readonly enabled: boolean;
}

const POLL_MS = 125;

/** The counters a place takes orders at. */
export function orderCountersAt(place: string): readonly UnitSlot[] {
  if (place === THE_GREEN) return [greenCafeCounter()];
  return place === FORKYARD_PLACE ? FORKYARD_COUNTERS : [];
}

/** The nearest counter in reach, or null. */
export function useOrderCounter({ place, at, enabled }: OrderCounterWatch): UnitSlot | null {
  const [found, setFound] = useState<UnitSlot | null>(null);
  const spots = useMemo(
    () => orderCountersAt(place).map((slot) => ({ slot, ...playerOrderSpot(slot) })),
    [place],
  );

  useEffect(() => {
    if (!enabled || spots.length === 0) {
      setFound(null);
      return;
    }
    const tick = (): void => {
      const here = at.current;
      let nearest: UnitSlot | null = null;
      let best = COUNTER_REACH;
      for (const spot of spots) {
        const distance = Math.hypot(spot.x - here.x, spot.z - here.z);
        if (distance <= best) {
          best = distance;
          nearest = spot.slot;
        }
      }
      setFound((previous) => (previous?.id === nearest?.id ? previous : nearest));
    };
    tick();
    const timer = window.setInterval(tick, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [spots, at, enabled]);

  return found;
}

/**
 * The hour a commerce place is lit for: the sim clock, or in a dev build
 * `?hours=` (the same instrument the flat's screenshots use), so the signs
 * can be shot by day and by night without waiting for the clock.
 */
export function commerceHour(minuteOfDay: number): number {
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    const raw = new URLSearchParams(window.location.search).get('hours');
    const value = raw === null ? Number.NaN : Number(raw);
    if (Number.isFinite(value)) return value;
  }
  return minuteOfDay / 60;
}
