/**
 * The player's Tailway tickets, and the one way to buy one.
 *
 * The garage's pattern (`state/garage.ts`) and Lane 13's ticket store: this
 * store owns no rule.
 *
 * - **Offline**, the sim's `sellTailwayTicket` runs against the profile
 *   wallet and the store applies what it says moved. A refusal moves nothing.
 * - **Online in a flat**, the press goes to the server as the `railBuy`
 *   intent (two stop ids, a class and a request id, never a price). Nothing
 *   changes here until `railTicketBought` comes back; then the ticket is
 *   held, and the room's own `coinsMinor` is the balance.
 *
 * Either way the ticket appears only after the sale succeeded, a press
 * carries its own request id so a double tap buys one, and the tickets are
 * kept in Papers, validated on the way in.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { openWallet, sellTailwayTicket, type TailwayTicket, type WalletClock } from '@roomate/sim';
import {
  railTicketSchema,
  type RailBuyIntent,
  type RailTicketBoughtMessage,
  type RailTicketRefusedMessage,
} from '@roomate/shared';
import { useProfile } from '../../../state/profile.ts';
import { railWire } from './railWire.ts';

const STORAGE_KEY = 'roomate.railTickets.v1';
const ticketsSchema = z.array(railTicketSchema).max(64);

export function parseRailTickets(stored: unknown): readonly TailwayTicket[] {
  const result = ticketsSchema.safeParse(stored);
  return result.success ? result.data : [];
}

function read(): readonly TailwayTicket[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? [] : parseRailTickets(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or a half-written key: no tickets, never a crash. */
    return [];
  }
}

function write(tickets: readonly TailwayTicket[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    /* Nothing to do, and nothing worth saying in front of a player. */
  }
}

/** What the office last said about a press, for the sheet to show. */
export type RailOfficeAnswer =
  | { readonly kind: 'waiting'; readonly requestId: string }
  | {
      readonly kind: 'bought';
      readonly requestId: string;
      readonly ticket: TailwayTicket;
      readonly leftMinor: number;
    }
  | {
      readonly kind: 'refused';
      readonly requestId: string;
      readonly reason: string;
      readonly shortByMinor: number;
    };

export interface RailTicketStore {
  readonly tickets: readonly TailwayTicket[];
  readonly answer: RailOfficeAnswer | null;
  readonly buy: (intent: RailBuyIntent, clock: WalletClock) => void;
  readonly receiveBought: (message: RailTicketBoughtMessage) => void;
  readonly receiveRefused: (message: RailTicketRefusedMessage) => void;
  readonly reset: () => void;
}

export const useRailTickets = create<RailTicketStore>((set, get) => ({
  tickets: read(),
  answer: null,

  buy: (intent, clock) => {
    if (get().answer?.kind === 'waiting') return;
    if (railWire.online()) {
      set({ answer: { kind: 'waiting', requestId: intent.requestId } });
      railWire.send(intent);
      return;
    }
    const profile = useProfile.getState();
    const wallet = openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
    const sale = sellTailwayTicket({
      wallet,
      tickets: get().tickets,
      fromStop: intent.fromStop,
      toStop: intent.toStop,
      cls: intent.cls,
      clock,
      requestId: intent.requestId,
    });
    if (!sale.ok) {
      set({
        answer: {
          kind: 'refused',
          requestId: intent.requestId,
          reason: sale.reason,
          shortByMinor: sale.shortMinor,
        },
      });
      return;
    }
    /* A repeat moved nothing: the coins came off the first time. */
    if (!sale.repeat) {
      if (sale.ticket.priceMinor > 0) profile.addCoins(-sale.ticket.priceMinor);
      write(sale.tickets);
    }
    set({
      tickets: sale.tickets,
      answer: {
        kind: 'bought',
        requestId: intent.requestId,
        ticket: sale.ticket,
        leftMinor: sale.wallet.balanceMinor,
      },
    });
  },

  receiveBought: (message) => {
    const tickets = get().tickets;
    const already = tickets.some((ticket) => ticket.requestId === message.requestId);
    const next = already ? tickets : [...tickets, message.ticket];
    if (!already) write(next);
    set({
      tickets: next,
      answer: {
        kind: 'bought',
        requestId: message.requestId,
        ticket: message.ticket,
        leftMinor: message.leftMinor,
      },
    });
  },

  receiveRefused: (message) => {
    set({
      answer: {
        kind: 'refused',
        requestId: message.requestId,
        reason: message.reason,
        shortByMinor: message.shortByMinor,
      },
    });
  },

  reset: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Storage refused. The record below is still cleared. */
    }
    set({ tickets: [], answer: null });
  },
}));
