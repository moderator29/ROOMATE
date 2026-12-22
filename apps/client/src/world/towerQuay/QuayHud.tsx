/**
 * What a raccoon can do at Tower Quay, as the one pill in the action bar's
 * second slot: read the clock, read the coffee board, look across the
 * river, read the lettings window, go in to Tern House, walk back to the
 * Row. The pill is offered only within reach of the thing, and names it.
 */

import { useEffect, useRef, useState } from 'react';
import {
  clockLabel,
  HOME_PLACES,
  SEED_DISTRICT,
  TERN_HOUSE_PLACE,
  TOWER_QUAY_LINES,
  TOWER_QUAY_SPOTS,
  type QuaySpot,
} from '@roomate/content';
import type { Motion } from '../../scene/motion.ts';
import { HOME_DOORSTEP } from '../../state/trip.ts';
import { useToasts } from '../../state/toasts.ts';
import { Clock, Coffee, DoorOpen, Eye, Footprints, KeyRound } from '../../ui/icons/index.ts';
import { tap } from '../../ui/index.ts';
import { usePlace } from '../place/placeStore.ts';
import styles from '../venue/prompt.module.css';

const ICONS = {
  clock: Clock,
  kiosk: Coffee,
  viewer: Eye,
  lettings: KeyRound,
  'tern-house': DoorOpen,
  'way-home': Footprints,
} as const;

/** How often the pill looks for the nearest thing: a walk is slow next to this. */
const LOOK_MS = 160;

export function nearestSpot(x: number, z: number): QuaySpot | null {
  let best: QuaySpot | null = null;
  let bestDistance = Infinity;
  for (const spot of TOWER_QUAY_SPOTS) {
    const distance = Math.hypot(spot.x - x, spot.z - z);
    if (distance <= spot.reach && distance < bestDistance) {
      best = spot;
      bestDistance = distance;
    }
  }
  return best;
}

export interface QuayHudProps {
  readonly at: { readonly current: Motion };
  /** The game's minute of the day, for the clock. */
  readonly minuteOfDay: number;
}

export function QuayHud({ at, minuteOfDay }: QuayHudProps): React.JSX.Element | null {
  const [spot, setSpot] = useState<QuaySpot | null>(null);
  const turn = useRef(0);
  const push = useToasts((s) => s.push);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = nearestSpot(at.current.x, at.current.z);
      setSpot((was) => (was?.id === next?.id ? was : next));
    }, LOOK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [at]);
  if (spot === null) return null;
  const Icon = ICONS[spot.id];
  const use = (): void => {
    tap();
    if (spot.id === 'clock') {
      push(
        `The Meridian Clock says ${clockLabel(Math.floor(minuteOfDay))}. It is never wrong, only smug.`,
      );
      return;
    }
    if (spot.id === 'tern-house') {
      const lobby = HOME_PLACES.find((place) => place.id === TERN_HOUSE_PLACE);
      if (lobby !== undefined) usePlace.getState().placeAt(TERN_HOUSE_PLACE, lobby.arrival);
      return;
    }
    if (spot.id === 'way-home') {
      usePlace.getState().placeAt(SEED_DISTRICT, HOME_DOORSTEP);
      return;
    }
    const lines = TOWER_QUAY_LINES[spot.id];
    const line = lines[turn.current % lines.length];
    turn.current += 1;
    if (line !== undefined) push(line);
  };
  return (
    <button
      type="button"
      className={styles.prompt}
      data-testid="quay-prompt"
      data-spot={spot.id}
      onClick={use}
    >
      <span className={styles.icon}>
        <Icon size={20} strokeWidth={2.6} aria-hidden />
      </span>
      <span className={styles.text}>
        <span>{spot.label}</span>
        <span className={styles.note}>{spot.note}</span>
      </span>
    </button>
  );
}
