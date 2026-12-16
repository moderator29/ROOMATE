/**
 * The flight itself: from the jet bridge to the jet bridge, the player
 * boards the airliner cabin (`world/airport/cabin/play/CabinRide.tsx`),
 * walks to the seat printed on his pass, sits, belts up and flies
 * (`flightRideAt` in the sim times every beat).
 *
 * Boarding a flight that lands somewhere starts the ride; its clock runs
 * on the cabin's drawn frames, so loading never eats the flight. "Skip to
 * landing" jumps to the wheels touching; once down, skipping again (or the
 * walk off the plane ending) hands the pass to the trip (`state/trip.ts`),
 * which plays the landing. Nothing here moves a coin: the fare was taken
 * at the desk.
 */

import { create } from 'zustand';
import { LANDING_PLACES } from '@roomate/content';
import {
  flightRideBeats,
  flightRideSeconds,
  parseSeat,
  SEAT_LETTERS,
  type Ticket,
} from '@roomate/sim';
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
  /** Seconds into the ride, counted on the cabin's drawn frames. */
  readonly seconds: number;
  /** Called when the pass changes: a boarded flight that lands somewhere takes off. */
  readonly onTicket: (ticket: Ticket | null) => void;
  /** One drawn frame of the cabin: the ride moves on, and ends when he is off the plane. */
  readonly advance: (deltaSeconds: number) => void;
  /** In the air: straight to the touchdown. Down: off the plane now. */
  readonly skip: () => void;
  /** Off the plane: the trip takes over. */
  readonly land: () => void;
}

let timer: ReturnType<typeof globalThis.setTimeout> | null = null;
/** The longest frame the ride will spend in one go (a tab coming back). */
const LONGEST_FRAME_S = 0.25;
/** A skip lands this long before the wheels touch, so the touchdown is seen. */
const SKIP_LEAD_S = 0.6;

export const useCabinRide = create<CabinRideStore>((set, get) => ({
  riding: null,
  phase: 'air',
  rode: null,
  seconds: 0,

  onTicket: (ticket) => {
    if (ticket === null || !ticket.boarded) return;
    if (get().riding !== null || get().rode === ticket.code) return;
    const to = ticketDestination(ticket);
    if (to === null || !LANDING_PLACES.includes(to)) return;
    set({ riding: ticket, phase: 'air', rode: ticket.code, seconds: 0 });
  },

  advance: (deltaSeconds) => {
    const ticket = get().riding;
    if (ticket === null || get().phase !== 'air') return;
    const { row, seat } = cabinSeatOf(ticket);
    const seconds = get().seconds + Math.min(LONGEST_FRAME_S, Math.max(0, deltaSeconds));
    set({ seconds });
    if (seconds >= flightRideSeconds(row, seat)) get().land();
  },

  skip: () => {
    const ticket = get().riding;
    if (ticket === null || get().phase !== 'air') return;
    const { row, seat } = cabinSeatOf(ticket);
    const touchdown = flightRideBeats(row, seat).touchdown;
    if (get().seconds < touchdown - SKIP_LEAD_S) set({ seconds: touchdown - SKIP_LEAD_S });
    else get().land();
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
      set({ riding: null, phase: 'air', seconds: 0 });
    }, TRIP_BEAT_SECONDS * 1000);
  },
}));
