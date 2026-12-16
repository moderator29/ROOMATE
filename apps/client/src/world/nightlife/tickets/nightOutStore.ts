/**
 * A night out at the venue: the queue, the door and the bar.
 *
 * The box office's pattern (`ticketStore.ts`), which is the garage's: this
 * store owns no rule.
 *
 * - **Alone**, the door is the sim's `admitGuest` (`checkEntry`, then the
 *   door price through the wallet, once a night) and the bar is
 *   `orderAtBar`, both on the profile purse; the store applies only what
 *   the sim says moved.
 * - **Online in a flat**, a press goes to the server as `enterVenue` or
 *   `orderDrink` (names and a request id, never a price) and nothing
 *   changes here until the answer: then the room's `coinsMinor` is the
 *   balance.
 *
 * A drink's restores (`NightMenuLine.restores`) are applied through the
 * sim's `applyNeedDeltas` once it is served, either way. The queue is the
 * sim's `queueWait` over `occupancyAt`.
 */

import { create } from 'zustand';
import { nightMenuLine, nightVenueById, type NightVenue, t } from '@roomate/content';
import {
  admitGuest,
  applyNeedDeltas,
  occupancyAt,
  openWallet,
  orderAtBar,
  queueWait,
  venueNightAt,
  type NightGuest,
  type NightQueue,
  type SimClock,
} from '@roomate/sim';
import type {
  DrinkRefusedMessage,
  DrinkServedMessage,
  VenueEnteredMessage,
  VenueRefusedMessage,
} from '@roomate/shared';
import { useGameStore } from '../../../game/store.ts';
import { useProfile } from '../../../state/profile.ts';
import { ticketWire } from './ticketWire.ts';

export type DoorAnswer =
  | { readonly kind: 'waiting'; readonly requestId: string }
  | { readonly kind: 'in'; readonly line: string; readonly paidMinor: number }
  | { readonly kind: 'refused'; readonly line: string; readonly shortByMinor: number };

export type BarAnswer =
  | { readonly kind: 'waiting'; readonly requestId: string }
  | {
      readonly kind: 'served';
      readonly name: string;
      readonly paidMinor: number;
      readonly leftMinor: number;
    }
  | { readonly kind: 'refused'; readonly reason: string; readonly shortByMinor: number };

export interface NightOutStore {
  /** `venue:night` keys the door let this player in on, alone. Online the room keeps them. */
  readonly admissions: readonly string[];
  /** The queue as it was when the player joined it, by venue. */
  readonly queues: Readonly<Record<string, NightQueue>>;
  readonly door: Readonly<Record<string, DoorAnswer>>;
  readonly bar: Readonly<Record<string, BarAnswer>>;
  readonly joinQueue: (venueId: string, clock: SimClock, seed: number) => NightQueue;
  readonly atDoor: (
    venueId: string,
    guest: NightGuest,
    clock: SimClock,
    seed: number,
    requestId: string,
  ) => void;
  readonly order: (venueId: string, lineId: string, clock: SimClock, requestId: string) => void;
  readonly receiveEntered: (message: VenueEnteredMessage) => void;
  readonly receiveRefused: (message: VenueRefusedMessage) => void;
  readonly receiveServed: (message: DrinkServedMessage) => void;
  readonly receiveDrinkRefused: (message: DrinkRefusedMessage) => void;
  readonly reset: () => void;
}

function wallet() {
  const profile = useProfile.getState();
  return openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
}

/** The queue outside a venue now, from how full it is. */
export function queueNow(venue: NightVenue, clock: SimClock, seed: number): NightQueue {
  const night = venueNightAt(venue.id, clock, seed);
  const inside = occupancyAt(venue, clock, night?.event !== undefined);
  return queueWait(venue, inside, clock);
}

/** A served drink does to the raccoon what the menu says, through the sim. */
function drink(lineId: string): void {
  const restores = nightMenuLine(lineId)?.line.restores;
  if (restores === undefined || Object.keys(restores).length === 0) return;
  const store = useGameStore.getState();
  store.patch({ needs: applyNeedDeltas(store.needs, restores) });
}

export const useNightOut = create<NightOutStore>((set, get) => ({
  admissions: [],
  queues: {},
  door: {},
  bar: {},

  joinQueue: (venueId, clock, seed) => {
    const venue = nightVenueById(venueId);
    const queue =
      venue === undefined
        ? { length: 0, minutes: 0, atLimit: false }
        : queueNow(venue, clock, seed);
    set({ queues: { ...get().queues, [venueId]: queue } });
    return queue;
  },

  atDoor: (venueId, guest, clock, seed, requestId) => {
    if (get().door[venueId]?.kind === 'waiting') return;
    if (ticketWire.online()) {
      set({ door: { ...get().door, [venueId]: { kind: 'waiting', requestId } } });
      ticketWire.enter(venueId, requestId, guest.wearing);
      return;
    }
    const venue = nightVenueById(venueId);
    if (venue === undefined) return;
    const night = venueNightAt(venueId, clock, seed);
    const result = admitGuest({
      venue,
      guest,
      wallet: wallet(),
      admissions: get().admissions,
      clock,
      night,
      occupancy: occupancyAt(venue, clock, night?.event !== undefined),
    });
    if (!result.ok) {
      const shortByMinor = result.code === 'short' ? result.shortMinor : 0;
      set({
        door: { ...get().door, [venueId]: { kind: 'refused', line: result.line, shortByMinor } },
      });
      return;
    }
    if (result.paidMinor > 0) {
      useProfile.getState().addCoins(-result.paidMinor, t('jar.note.door'));
    }
    set({
      admissions: result.admissions,
      door: {
        ...get().door,
        [venueId]: { kind: 'in', line: result.line, paidMinor: result.paidMinor },
      },
    });
  },

  order: (venueId, lineId, clock, requestId) => {
    if (get().bar[venueId]?.kind === 'waiting') return;
    if (ticketWire.online()) {
      set({ bar: { ...get().bar, [venueId]: { kind: 'waiting', requestId } } });
      ticketWire.order(venueId, lineId, requestId);
      return;
    }
    const venue = nightVenueById(venueId);
    if (venue === undefined) return;
    const result = orderAtBar(wallet(), venue, lineId, clock);
    if (!result.ok) {
      set({
        bar: {
          ...get().bar,
          [venueId]: { kind: 'refused', reason: result.reason, shortByMinor: result.shortMinor },
        },
      });
      return;
    }
    useProfile.getState().addCoins(-result.line.priceMinor, t('jar.note.bar'));
    drink(lineId);
    set({
      bar: {
        ...get().bar,
        [venueId]: {
          kind: 'served',
          name: result.line.name,
          paidMinor: result.line.priceMinor,
          leftMinor: result.wallet.balanceMinor,
        },
      },
    });
  },

  receiveEntered: (message) => {
    set({
      door: {
        ...get().door,
        [message.venueId]: { kind: 'in', line: message.line, paidMinor: message.paidMinor },
      },
    });
  },

  receiveRefused: (message) => {
    set({
      door: {
        ...get().door,
        [message.venueId]: {
          kind: 'refused',
          line: message.line,
          shortByMinor: message.shortByMinor,
        },
      },
    });
  },

  receiveServed: (message) => {
    drink(message.lineId);
    set({
      bar: {
        ...get().bar,
        [message.venueId]: {
          kind: 'served',
          name: nightMenuLine(message.lineId)?.line.name ?? '',
          paidMinor: message.paidMinor,
          leftMinor: message.leftMinor,
        },
      },
    });
  },

  receiveDrinkRefused: (message) => {
    set({
      bar: {
        ...get().bar,
        [message.venueId]: {
          kind: 'refused',
          reason: message.reason,
          shortByMinor: message.shortByMinor,
        },
      },
    });
  },

  reset: () => set({ admissions: [], queues: {}, door: {}, bar: {} }),
}));
