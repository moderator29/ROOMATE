/**
 * The flight itself: from the gate desk to the landing, the player sits in
 * the airliner cabin (`world/airport/cabin/play/CabinRide.tsx`) in the seat
 * printed on his pass.
 *
 * Boarding a flight that lands somewhere starts the ride; once the cabin
 * is on screen it lasts `AIRLINER_CABIN.ride.seconds`, or ends at once on
 * "Skip to landing", and
 * then hands the pass to the trip (`state/trip.ts`), which plays the
 * landing. Nothing here moves a coin: the fare was taken at the desk.
 */

import { create } from 'zustand';
import { AIRLINER_CABIN, LANDING_PLACES } from '@roomate/content';
import { parseSeat, SEAT_LETTERS, type Ticket } from '@roomate/sim';
import { TRIP_BEAT_SECONDS, ticketDestination, useTrip } from './trip.ts';

/** A seat on the pass as a place in the cabin: row 0 at the front, seat 0 the left window. */
export function cabinSeatOf(ticket: Ticket): { readonly row: number; readonly seat: number } {
  const parsed = parseSeat(ticket.seat);
  if (parsed === null) return { row: 0, seat: 0 };
  return { row: parsed.row - 1, seat: SEAT_LETTERS.indexOf(parsed.letter) };
}

export interface CabinRideStore {
  /** The pass of the flight he is sitting on, or null on the ground. */
  readonly riding: Ticket | null;
  /** In the air, or down and under the landing card until he steps off. */
  readonly phase: 'air' | 'landed';
  /** The pass already flown, so a boarded ticket rides once. */
  readonly rode: string | null;
  /** Called when the pass changes: a boarded flight that lands somewhere takes off. */
  readonly onTicket: (ticket: Ticket | null) => void;
  /** The cabin is on screen: the flight's clock starts now, not while it loads. */
  readonly airborne: () => void;
  /** Wheels down: now, or when the ride's time is up. */
  readonly land: () => void;
}

let timer: ReturnType<typeof globalThis.setTimeout> | null = null;

export const useCabinRide = create<CabinRideStore>((set, get) => ({
  riding: null,
  phase: 'air',
  rode: null,

  onTicket: (ticket) => {
    if (ticket === null || !ticket.boarded) return;
    if (get().riding !== null || get().rode === ticket.code) return;
    const to = ticketDestination(ticket);
    if (to === null || !LANDING_PLACES.includes(to)) return;
    set({ riding: ticket, phase: 'air', rode: ticket.code });
  },

  airborne: () => {
    if (get().riding === null || get().phase !== 'air' || timer !== null) return;
    timer = globalThis.setTimeout(() => {
      timer = null;
      get().land();
    }, AIRLINER_CABIN.ride.seconds * 1000);
  },

  land: () => {
    const ticket = get().riding;
    if (ticket === null || get().phase === 'landed') return;
    if (timer !== null) globalThis.clearTimeout(timer);
    set({ phase: 'landed' });
    useTrip.getState().onLanded(ticket);
    /* The cabin stays behind the landing card until the trip has put him down. */
    timer = globalThis.setTimeout(() => {
      timer = null;
      set({ riding: null, phase: 'air' });
    }, TRIP_BEAT_SECONDS * 1000);
  },
}));
