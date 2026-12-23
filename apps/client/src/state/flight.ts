/**
 * The player's flight: the ticket bought at the desk, the bag on the belt,
 * the pass through security and the walk down the bridge.
 *
 * Every rule is in `packages/sim/src/flight/`; this keeps the one ticket
 * the player holds, saves it so a reload does not lose a seat, and moves
 * the coins through the wallet. The ticket exists only after the wallet
 * took the fare: a boarding pass is never printed for a charge that did
 * not happen.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { AIRPORT_FLIGHT_COPY, FLIGHTS, type CabinId } from '@roomate/content';
import {
  TICKET_LINE_IDS,
  boardFlight,
  buyAtDesk,
  createRng,
  dropBag,
  moveTicket,
  passSecurity,
  type FlightDeparture,
  type RngState,
  type Ticket,
  type WalletClock,
} from '@roomate/sim';
import { useProfile } from './profile.ts';
import { spendThroughJar } from './spendThroughJar.ts';

const STORAGE_KEY = 'roomate.flight.v1';

const ticketSchema = z.object({
  code: z.string().regex(/^[A-Z2-9]{6}$/),
  flightId: z.string().max(60),
  label: z.string().max(40),
  toName: z.string().max(40),
  cabin: z.enum(['economy', 'comfort', 'business']),
  seat: z.string().max(4),
  gate: z.string().max(4),
  group: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  departsAt: z.number().int().min(0),
  holdBag: z.boolean(),
  lines: z
    .array(
      z.object({
        id: z.enum(TICKET_LINE_IDS),
        amountMinor: z.number().int().min(0),
      }),
    )
    .max(TICKET_LINE_IDS.length),
  paidMinor: z.number().int().min(0),
  cleared: z.boolean(),
  bagDropped: z.boolean(),
  boarded: z.boolean(),
});

const savedSchema = z.object({
  ticket: ticketSchema.nullable(),
  rng: z.object({ seed: z.number().int().min(0) }),
});

interface Saved {
  readonly ticket: Ticket | null;
  readonly rng: RngState;
}

const FRESH: Saved = { ticket: null, rng: createRng(0x74696b) };

export function parseFlight(stored: unknown): Saved {
  const result = savedSchema.safeParse(stored);
  return result.success ? { ticket: result.data.ticket, rng: result.data.rng } : FRESH;
}

function read(): Saved {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? FRESH : parseFlight(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or a half-written key: no ticket, never a crash. */
    return FRESH;
  }
}

function write(saved: Saved): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    /* Nothing worth saying in front of a player. */
  }
}

export type FlightAnswer = { readonly ok: boolean; readonly line: string };

export interface FlightStore {
  readonly ticket: Ticket | null;
  readonly rng: RngState;
  /** Buy a seat on this departure at the desk, through the wallet. */
  readonly buy: (
    departure: FlightDeparture,
    cabin: CabinId,
    holdBag: boolean,
    /** A seat picked off the map, which costs the seat fee; null lets the desk choose. */
    seat: string | null,
    nowMinute: number,
    at: WalletClock,
  ) => FlightAnswer;
  /** Move a missed ticket to the next flight there, for the change fee, through the wallet. */
  readonly move: (nowMinute: number, at: WalletClock) => FlightAnswer;
  /** Put the hold bag on the belt. */
  readonly dropBag: (nowMinute: number) => FlightAnswer;
  /** Scan the pass at the security gates. */
  readonly clear: (nowMinute: number) => FlightAnswer;
  /** Hand the pass over at this gate's desk and walk on. */
  readonly board: (nowMinute: number, atGate: string) => FlightAnswer;
  readonly reset: () => void;
}

const COPY = AIRPORT_FLIGHT_COPY;

export const useFlight = create<FlightStore>((set, get) => {
  const keep = (next: Saved): void => {
    write(next);
    set({ ticket: next.ticket, rng: next.rng });
  };

  return {
    ...read(),

    buy: (departure, cabin, holdBag, seat, nowMinute, at) => {
      const profile = useProfile.getState();
      const done = buyAtDesk({
        departure,
        cabin,
        holdBag,
        now: nowMinute,
        purseMinor: profile.coinsMinor,
        rng: get().rng,
        current: get().ticket,
        seat,
        seed: FLIGHTS.scheduleSeed,
      });
      if (!done.ok) return { ok: false, line: COPY.refusal[done.reason] };
      /* The ticket is kept only once the Jar has taken the fare. */
      const spent = spendThroughJar(done.chargeMinor, `${COPY.receipt} ${departure.label}`, at);
      if (!spent.ok) return { ok: false, line: spent.reason };
      keep({ ticket: done.ticket, rng: done.rng });
      return { ok: true, line: COPY.sold };
    },

    move: (nowMinute, at) => {
      const done = moveTicket({
        ticket: get().ticket,
        now: nowMinute,
        purseMinor: useProfile.getState().coinsMinor,
        rng: get().rng,
        seed: FLIGHTS.scheduleSeed,
      });
      if (!done.ok) return { ok: false, line: COPY.moveRefusal[done.reason] };
      /* The new ticket takes the old one's place only once the Jar has taken the fee. */
      if (done.chargeMinor > 0) {
        const spent = spendThroughJar(done.chargeMinor, `${COPY.change} ${done.ticket.label}`, at);
        if (!spent.ok) return { ok: false, line: spent.reason };
      }
      keep({ ticket: done.ticket, rng: done.rng });
      return { ok: true, line: COPY.moved };
    },

    dropBag: (nowMinute) => {
      const done = dropBag(get().ticket, nowMinute);
      if (!done.ok) return { ok: false, line: COPY.bagRefusal[done.reason] };
      keep({ ticket: done.ticket, rng: get().rng });
      return { ok: true, line: COPY.bagTagged };
    },

    clear: (nowMinute) => {
      const done = passSecurity(get().ticket, nowMinute);
      if (!done.ok) return { ok: false, line: COPY.securityRefusal[done.reason] };
      keep({ ticket: done.ticket, rng: get().rng });
      return { ok: true, line: COPY.cleared };
    },

    board: (nowMinute, atGate) => {
      const done = boardFlight(get().ticket, nowMinute, atGate);
      if (!done.ok) return { ok: false, line: COPY.boardRefusal[done.reason] };
      keep({ ticket: done.ticket, rng: get().rng });
      return { ok: true, line: COPY.boarded };
    },

    reset: () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* Storage refused. The record below is still cleared. */
      }
      set({ ticket: FRESH.ticket, rng: FRESH.rng });
    },
  };
});
