/**
 * The player's hotel stays and the roof bar's tab: what the desk sold, the
 * key card it cut, and whether the raccoon is asleep in the bed.
 *
 * Every rule is in `packages/sim/src/stay`; this keeps the stays, saves
 * them so a reload keeps the key card, and moves coins through the wallet.
 * A check-in or an order is announced only after the sim said the money
 * moved, and the server answers the same intents (`apps/server/src/rooms/
 * hotelDesk.ts`) from its own wallet when the flat is online.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { THE_OVERNIGHT } from '@roomate/content';
import {
  checkIn,
  keyOpens,
  liveStayAt,
  openWallet,
  pourAtHotelBar,
  type BarOrderResult,
  type CheckInResult,
  type HotelStay,
  type WalletClock,
} from '@roomate/sim';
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

/** A wallet opened on the purse the whole app reads, so the sim can debit it. */
function purse(): ReturnType<typeof openWallet> {
  const profile = useProfile.getState();
  return openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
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
        wallet: purse(),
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
      /* Only now, with the sim's answer in hand, does the purse move. */
      useProfile.getState().addCoins(-done.stay.paidMinor);
      keep({ stays: done.stays, served: get().served });
      return done;
    },

    order: (itemId, at, requestId) => {
      const done = pourAtHotelBar({
        wallet: purse(),
        hotelId: THE_OVERNIGHT.id,
        itemId,
        at,
        requestId,
        served: get().served,
      });
      if (!done.ok || done.repeat) return done;
      useProfile.getState().addCoins(-done.paidMinor);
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
