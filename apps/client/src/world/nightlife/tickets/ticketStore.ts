/**
 * The player's tickets for nights out, and the one way to buy one.
 *
 * The garage's pattern exactly (`state/garage.ts`), as the coordinator
 * ruled: this store owns no rule.
 *
 * - **Offline**, the sim's `buyTicket` runs against the profile wallet and
 *   the store applies what it says moved. A refusal moves nothing.
 * - **Online in a flat**, the press goes to the server as the `buyTicket`
 *   intent (a night id and a request id, never a price). Nothing changes
 *   here until `ticketBought` comes back; then the ticket is held, and the
 *   room's own `coinsMinor` is the balance. No second reconciliation.
 *
 * Either way the ticket appears only after the sale succeeded, and a press
 * carries its own request id so a double tap buys one.
 */

import { create } from 'zustand';
import { t } from '@roomate/content';
import { z } from 'zod';
import {
  buyTicket,
  openWallet,
  type NightEvent,
  type NightTicket,
  type SimClock,
} from '@roomate/sim';
import type { TicketBoughtMessage, TicketRefusedMessage } from '@roomate/shared';
import { useProfile } from '../../../state/profile.ts';
import { ticketWire } from './ticketWire.ts';

const STORAGE_KEY = 'roomate.tickets.v1';

const ticketSchema = z.object({
  eventId: z.string().min(3).max(48),
  day: z.number().int().min(0),
  paidMinor: z.number().int().min(0),
  requestId: z.string().min(1).max(64),
});
const ticketsSchema = z.array(ticketSchema).max(64);

export function parseTickets(stored: unknown): readonly NightTicket[] {
  const result = ticketsSchema.safeParse(stored);
  return result.success ? result.data : [];
}

function read(): readonly NightTicket[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? [] : parseTickets(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or a half-written key: no tickets, never a crash. */
    return [];
  }
}

function write(tickets: readonly NightTicket[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    /* Nothing to do, and nothing worth saying in front of a player. */
  }
}

/** What the box office last said about one night, for the sheet to show. */
export type BoxOfficeAnswer =
  | { readonly kind: 'waiting'; readonly requestId: string }
  | { readonly kind: 'bought'; readonly paidMinor: number; readonly leftMinor: number }
  | { readonly kind: 'refused'; readonly reason: string; readonly shortByMinor: number };

export interface TicketStore {
  readonly tickets: readonly NightTicket[];
  /** By night id. */
  readonly answers: Readonly<Record<string, BoxOfficeAnswer>>;
  readonly buy: (event: NightEvent, clock: SimClock, requestId: string) => void;
  /** The server's answer to a press, through `net/connection.ts`. */
  readonly receiveBought: (message: TicketBoughtMessage) => void;
  readonly receiveRefused: (message: TicketRefusedMessage) => void;
  readonly reset: () => void;
}

function dayOf(eventId: string): number {
  const day = Number(eventId.slice(eventId.lastIndexOf(':') + 1));
  return Number.isInteger(day) && day >= 0 ? day : 0;
}

/**
 * How long a press waits for the server before the button comes back. The
 * room answers in one round trip; this only matters when it never does.
 */
const BOX_OFFICE_WAIT_MS = 8000;

/** Night id to the request id of a press still unanswered, reused on the next press. */
const unanswered = new Map<string, string>();

export const useTickets = create<TicketStore>((set, get) => ({
  tickets: read(),
  answers: {},

  buy: (event, clock, requestId) => {
    const answers = get().answers;
    if (answers[event.id]?.kind === 'waiting') return;
    if (ticketWire.online()) {
      /*
       * A press the server never answered (dropped by its rate limit, or
       * the link went mid-request) is sent again under its first request
       * id: the server sells once per id, so a late first answer can never
       * become a second ticket.
       */
      const id = unanswered.get(event.id) ?? requestId;
      unanswered.set(event.id, id);
      set({ answers: { ...answers, [event.id]: { kind: 'waiting', requestId: id } } });
      ticketWire.send(event.id, id);
      setTimeout(() => {
        const now = get().answers[event.id];
        if (now?.kind !== 'waiting' || now.requestId !== id) return;
        const { [event.id]: _stalled, ...rest } = get().answers;
        set({ answers: rest });
      }, BOX_OFFICE_WAIT_MS);
      return;
    }
    const profile = useProfile.getState();
    const wallet = openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
    const sale = buyTicket({
      wallet,
      tickets: get().tickets,
      event,
      clock,
      requestId,
      soldToPlayers: 0,
    });
    if (!sale.ok) {
      set({
        answers: {
          ...answers,
          [event.id]: { kind: 'refused', reason: sale.reason, shortByMinor: sale.shortMinor },
        },
      });
      return;
    }
    /* A repeat moved nothing: the coins came off the first time. */
    if (!sale.repeat) {
      profile.addCoins(-sale.ticket.paidMinor, t('jar.note.ticket'));
      write(sale.tickets);
    }
    set({
      tickets: sale.tickets,
      answers: {
        ...answers,
        [event.id]: {
          kind: 'bought',
          paidMinor: sale.ticket.paidMinor,
          leftMinor: sale.wallet.balanceMinor,
        },
      },
    });
  },

  receiveBought: (message) => {
    unanswered.delete(message.eventId);
    const tickets = get().tickets;
    const already = tickets.some((ticket) => ticket.requestId === message.requestId);
    const next = already
      ? tickets
      : [
          ...tickets,
          {
            eventId: message.eventId,
            day: dayOf(message.eventId),
            paidMinor: message.paidMinor,
            requestId: message.requestId,
          },
        ];
    if (!already) write(next);
    set({
      tickets: next,
      answers: {
        ...get().answers,
        [message.eventId]: {
          kind: 'bought',
          paidMinor: message.paidMinor,
          leftMinor: message.leftMinor,
        },
      },
    });
  },

  receiveRefused: (message) => {
    unanswered.delete(message.eventId);
    set({
      answers: {
        ...get().answers,
        [message.eventId]: {
          kind: 'refused',
          reason: message.reason,
          shortByMinor: message.shortByMinor,
        },
      },
    });
  },

  reset: () => {
    unanswered.clear();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Storage refused. The record below is still cleared. */
    }
    set({ tickets: [], answers: {} });
  },
}));
