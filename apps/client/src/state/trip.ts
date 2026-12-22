/**
 * The holiday: a flight to Saltmere Coast lands, and the player is at Gull
 * Point; the flight home puts him back on his own street.
 *
 * A destination hook on the flight the player already holds
 * (`state/flight.ts`), not a travel system of its own: boarding a flight
 * whose route ends at `saltmere-coast` rides in the cabin
 * (`state/cabinRide.ts`), then plays a short landing beat and puts
 * him on the halt at Gull Point (`world/coast/play/`). Nothing here buys,
 * charges or refunds anything; the fare was paid at the desk. The trip is
 * for this session only: a reload is home, the way every session starts,
 * unless it was the coast's own door that loaded the page again.
 */

import { create } from 'zustand';
import {
  COAST_ARRIVAL,
  ROUTES,
  SECOND_CITY,
  SEED_DISTRICT,
  type AirportId,
} from '@roomate/content';
import type { Ticket } from '@roomate/sim';
import { usePlace } from '../world/place/placeStore.ts';
import { useFlight } from './flight.ts';

/** The one destination with a place to land in so far. */
export const COAST_AIRPORT: AirportId = 'saltmere-coast';

/** Where the flight home leaves him: on the pavement outside Number 14, facing the street. */
export const HOME_DOORSTEP = { x: -18.32, z: 19.2, facing: 0 } as const;

/** The seconds a landing or a flight home holds its card. */
export const TRIP_BEAT_SECONDS = 3.2;

/** Where a ticket's flight lands: its route, from the flight's own id. */
export function ticketDestination(ticket: Ticket): AirportId | null {
  const route = ROUTES.find((r) => ticket.flightId.startsWith(`${r.id}-d`));
  return route?.to ?? null;
}

export type TripBeat = 'landing' | 'home';

export interface TripStore {
  /** Where he is on holiday, or null at home. */
  readonly away: 'gull-point' | null;
  /** The card on screen while a flight lands, or null. */
  readonly beat: TripBeat | null;
  /** The pass already flown, so a boarded ticket lands once. */
  readonly flown: string | null;
  /** Home from the coast with the sunburn to show for it, until the game is next opened. */
  readonly sunburnt: boolean;
  /** Called when a flight in the cabin lands (`state/cabinRide.ts`): one to the coast puts him there. */
  readonly onLanded: (ticket: Ticket | null) => void;
  /** Fly home from Gull Point. */
  readonly flyHome: () => void;
}

export const useTrip = create<TripStore>((set, get) => {
  const after = (then: () => void): void => {
    globalThis.setTimeout(then, TRIP_BEAT_SECONDS * 1000);
  };
  return {
    /* A page loaded again at the coast's own door is still at the coast. */
    away: usePlace.getState().place === SECOND_CITY ? 'gull-point' : null,
    beat: null,
    flown: null,
    sunburnt: false,

    onLanded: (ticket) => {
      if (ticket === null || !ticket.boarded || get().flown === ticket.code) return;
      if (ticketDestination(ticket) !== COAST_AIRPORT) return;
      set({ beat: 'landing', flown: ticket.code });
      after(() => {
        /* Off the plane: the pass is spent, and he is on the halt. */
        useFlight.getState().reset();
        usePlace.getState().placeAt(SECOND_CITY, COAST_ARRIVAL);
        set({ away: 'gull-point', beat: null });
      });
    },

    flyHome: () => {
      if (get().away === null || get().beat !== null) return;
      set({ beat: 'home' });
      after(() => {
        usePlace.getState().placeAt(SEED_DISTRICT, HOME_DOORSTEP);
        set({ away: null, beat: null, sunburnt: true });
      });
    },
  };
});

/* Turned back at the coast's own door, he is not at the coast. */
usePlace.subscribe((now) => {
  if (now.place !== SECOND_CITY && useTrip.getState().away !== null)
    useTrip.setState({ away: null });
});
