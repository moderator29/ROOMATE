/**
 * Which counter the raccoon is standing at, if any.
 *
 * Polled at the same eight times a second the portal prompt uses, and for
 * the same reason: walking up to a stall is a handful of events in a
 * session, and a React render on every frame of a walk would cost more than
 * the whole street does to draw.
 *
 * It works both ways round without a branch per venue: on the street it
 * measures to the counters the generator put in front of the shops, and
 * inside a venue it measures to that interior's own counter object.
 */

import { useEffect, useMemo, useState } from 'react';
import { SEED_DISTRICT, type VenueDef } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import { perfStats } from '../../perf/stats.ts';
import { COUNTER_REACH, interiorCounter, streetCounters } from './stands.ts';

export interface CounterWatch {
  readonly place: string;
  readonly layout: DistrictLayout;
  /** The raccoon, read on each poll. */
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  /** Off while a crossing runs, so a panel cannot open mid-step. */
  readonly enabled: boolean;
}

const POLL_MS = 125;

/** The nearest counter in reach, or null. */
export function useCounter({ place, layout, at, enabled }: CounterWatch): VenueDef | null {
  const [found, setFound] = useState<VenueDef | null>(null);

  const spots = useMemo<
    readonly { venue: VenueDef; x: number; z: number; door?: boolean }[]
  >(() => {
    if (place === SEED_DISTRICT) {
      /*
       * A shop with no interior is served at its counter on the pavement,
       * and its door leads there too (CITY-131: no dead doors). Standing at
       * the door offers the same counter as standing at the stand.
       */
      return streetCounters(layout).flatMap((counter) => [
        { venue: counter.venue, x: counter.stand.x, z: counter.stand.z },
        { venue: counter.venue, x: counter.entrance.x, z: counter.entrance.z, door: true },
      ]);
    }
    const inside = interiorCounter(place);
    if (inside === null) return [];
    const spot = inside.object.interactAt ?? { x: inside.object.x, z: inside.object.z };
    return [{ venue: inside.venue, x: spot.x, z: spot.z }];
  }, [place, layout]);

  useEffect(() => {
    perfStats.counters = Object.fromEntries(
      spots
        .filter((spot) => spot.door !== true)
        .map((spot) => [spot.venue.id, { x: spot.x, z: spot.z }]),
    );
  }, [spots]);

  useEffect(() => {
    if (!enabled || spots.length === 0) {
      setFound(null);
      return;
    }
    const tick = (): void => {
      const here = at.current;
      let nearest: VenueDef | null = null;
      let best = COUNTER_REACH;
      for (const spot of spots) {
        const distance = Math.hypot(spot.x - here.x, spot.z - here.z);
        if (distance <= best) {
          best = distance;
          nearest = spot.venue;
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
