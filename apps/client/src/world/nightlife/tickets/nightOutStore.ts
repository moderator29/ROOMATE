/**
 * A night out at the venue: the queue, the door and the bar.
 *
 * The garage's pattern again: this store owns no rule. The queue is the
 * sim's `queueWait` over its `occupancyAt`; the door is `admitGuest`
 * (`checkEntry`, then the door price through the wallet, charged once a
 * night); the bar is `orderAtBar`. Each runs on the profile purse and the
 * store applies only what the sim says moved: a refusal moves nothing.
 */

import { create } from 'zustand';
import { nightVenueById, type NightVenue } from '@roomate/content';
import {
  admitGuest,
  occupancyAt,
  openWallet,
  orderAtBar,
  queueWait,
  venueNightAt,
  type NightGuest,
  type NightQueue,
  type SimClock,
} from '@roomate/sim';
import { useProfile } from '../../../state/profile.ts';

export type DoorAnswer =
  | { readonly ok: true; readonly line: string; readonly paidMinor: number }
  | { readonly ok: false; readonly line: string; readonly shortByMinor: number };

export type BarAnswer =
  | {
      readonly ok: true;
      readonly name: string;
      readonly paidMinor: number;
      readonly leftMinor: number;
    }
  | { readonly ok: false; readonly reason: string; readonly shortByMinor: number };

export interface NightOutStore {
  /** `venue:night` keys the door has let this player in on. */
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
  ) => DoorAnswer;
  readonly order: (venueId: string, lineId: string, clock: SimClock) => BarAnswer | null;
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

  atDoor: (venueId, guest, clock, seed) => {
    const venue = nightVenueById(venueId);
    if (venue === undefined) return { ok: false, line: '', shortByMinor: 0 };
    const night = venueNightAt(venueId, clock, seed);
    const inside = occupancyAt(venue, clock, night?.event !== undefined);
    const result = admitGuest({
      venue,
      guest,
      wallet: wallet(),
      admissions: get().admissions,
      clock,
      night,
      occupancy: inside,
    });
    let answer: DoorAnswer;
    if (result.ok) {
      if (result.paidMinor > 0) useProfile.getState().addCoins(-result.paidMinor);
      answer = { ok: true, line: result.line, paidMinor: result.paidMinor };
      set({ admissions: result.admissions });
    } else {
      answer = {
        ok: false,
        line: result.line,
        shortByMinor: result.code === 'short' ? result.shortMinor : 0,
      };
    }
    set({ door: { ...get().door, [venueId]: answer } });
    return answer;
  },

  order: (venueId, lineId, clock) => {
    const venue = nightVenueById(venueId);
    if (venue === undefined) return null;
    const result = orderAtBar(wallet(), venue, lineId, clock);
    let answer: BarAnswer;
    if (result.ok) {
      useProfile.getState().addCoins(-result.line.priceMinor);
      answer = {
        ok: true,
        name: result.line.name,
        paidMinor: result.line.priceMinor,
        leftMinor: result.wallet.balanceMinor,
      };
    } else {
      answer = { ok: false, reason: result.reason, shortByMinor: result.shortMinor };
    }
    set({ bar: { ...get().bar, [venueId]: answer } });
    return answer;
  },

  reset: () => set({ admissions: [], queues: {}, door: {}, bar: {} }),
}));
