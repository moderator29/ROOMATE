/**
 * The player's hotel stays and the roof bar's tab: what the desk sold, the
 * key card it cut, and whether the raccoon is asleep in the bed.
 *
 * Every rule is in `packages/sim/src/stay`: the sim prices the stay, picks
 * the room and says yes or no. The money then moves through the one purse,
 * `useJar.spend` (`docs/DECISIONS.md`: every spend goes through the Jar),
 * which writes the Trail line with it. The key card is granted, and the
 * order poured, only after that spend succeeded. The server answers the
 * same intents (`apps/server/src/rooms/hotelDesk.ts`) from its own wallet
 * when the flat is online.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { THE_OVERNIGHT } from '@roomate/content';
import {
  checkIn,
  keyOpens,
  liveStayAt,
  pourAtHotelBar,
  type BarOrderResult,
  type CheckInResult,
  type HotelStay,
  type WalletClock,
} from '@roomate/sim';
import { useJar } from './jar.ts';
import { useProfile } from './profile.ts';

const STORAGE_KEY = 'roomate.stays.v1';

const staySchema = z.object({
  ref: z.string().max(120),
  requestId: z.string().max(80),
  hotelId: z.literal('the-overnight'),
  roomType: z.enum(['double', 'corner-suite']),
  roomNumber: z.string().max(8),
  fromDay: z.number().int(),
  nights: z.number().int().min(1).max(14),
  paidMinor: z.number().int().min(0),
});

const savedSchema = z.object({
  stays: z.array(staySchema).max(32).default([]),
  served: z.array(z.string().max(80)).max(64).default([]),
});

interface Saved {
  readonly stays: readonly HotelStay[];
  readonly served: readonly string[];
}

const FRESH: Saved = { stays: [], served: [] };

export function parseStays(stored: unknown): Saved {
  const result = savedSchema.safeParse(stored);
  return result.success ? { stays: result.data.stays, served: result.data.served } : FRESH;
}

function read(): Saved {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? FRESH : parseStays(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or a half-written key: no stays, never a crash. */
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

/**
 * The Jar's own wallet, so the sim judges the purse the player really has.
 * Anything that moved the purse outside the Jar is written into its Trail
 * first (`sync`), so the wallet and the purse agree before a spend.
 */
function purse(at: WalletClock): ReturnType<typeof useJar.getState>['wallet'] {
  useJar.getState().sync(useProfile.getState().coinsMinor, at);
  return useJar.getState().wallet;
}

/** The answer when the sim said yes and the Jar then refused the spend. */
function refusedBySpend(reason: string): {
  ok: false;
  code: 'short';
  reason: string;
  shortMinor: number;
} {
  return { ok: false, code: 'short', reason, shortMinor: 0 };
}

export interface StayStore {
  readonly stays: readonly HotelStay[];
  readonly served: readonly string[];
  /** True while the raccoon is lying in the hotel bed. Never saved. */
  readonly asleep: boolean;
  readonly checkIn: (
    roomType: string,
    nights: number,
    at: WalletClock,
    requestId: string,
  ) => CheckInResult;
  readonly order: (itemId: string, at: WalletClock, requestId: string) => BarOrderResult;
  readonly opens: (roomNumber: string, at: WalletClock) => boolean;
  readonly live: (at: WalletClock) => HotelStay | null;
  readonly setAsleep: (asleep: boolean) => void;
  readonly reset: () => void;
}

export const useStay = create<StayStore>((set, get) => {
  const keep = (next: Saved): void => {
    write(next);
    set({ stays: next.stays, served: next.served });
  };

  return {
    ...read(),
    asleep: false,

    checkIn: (roomType, nights, at, requestId) => {
      const done = checkIn({
        wallet: purse(at),
        stays: get().stays,
        /* Offline, the only guest whose stays this device knows is the player. */
        hotelStays: get().stays,
        hotelId: THE_OVERNIGHT.id,
        roomType,
        nights,
        at,
        requestId,
      });
      if (!done.ok || done.repeat) return done;
      /* The money moves through the Jar; the card is cut only if it did. */
      const spent = useJar
        .getState()
        .spend(done.stay.paidMinor, `${THE_OVERNIGHT.name}, room ${done.stay.roomNumber}`, at);
      if (!spent.ok) return refusedBySpend(spent.reason);
      keep({ stays: done.stays, served: get().served });
      return done;
    },

    order: (itemId, at, requestId) => {
      const done = pourAtHotelBar({
        wallet: purse(at),
        hotelId: THE_OVERNIGHT.id,
        itemId,
        at,
        requestId,
        served: get().served,
      });
      if (!done.ok || done.repeat) return done;
      const spent = useJar.getState().spend(done.paidMinor, done.item.name, at);
      if (!spent.ok) return refusedBySpend(spent.reason);
      keep({ stays: get().stays, served: [...get().served, requestId].slice(-64) });
      return done;
    },

    opens: (roomNumber, at) => keyOpens(get().stays, THE_OVERNIGHT.id, roomNumber, at),

    live: (at) => liveStayAt(get().stays, THE_OVERNIGHT.id, at),

    setAsleep: (asleep) => {
      set({ asleep });
    },

    reset: () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* Storage refused. The record below is still cleared. */
      }
      set({ ...FRESH, asleep: false });
    },
  };
});
