/**
 * The garage: every vehicle in this raccoon's name.
 *
 * The founder's journey is "buy it, see it recorded in the garage, retrieve
 * it, drive it", and `docs/VEHICLE-CONTRACT.md` is the seam it crosses: this
 * store owns no rule at all. It holds the record, hands it to
 * `buyVehicle` in `packages/sim/src/transit/owning.ts`, and keeps whatever
 * comes back.
 *
 * Three promises, which are the founder's three acceptance criteria:
 *
 * 1. **A player cannot buy what they cannot afford.** The sim refuses with a
 *    sentence and how far short they are; nothing here compares a price with
 *    a balance.
 * 2. **A double press cannot charge twice.** Every press carries its own
 *    request id. The id is written into the vehicle record, so a repeat
 *    finds the purchase that already happened — across a reload as well,
 *    because the record is what is saved.
 * 3. **Ownership survives leaving and coming back.** The garage is persisted
 *    under its own key, validated on the way in, and cleared by `wipeSave`
 *    like every other save.
 *
 * **One balance, not two.** `profile.coinsMinor` stays the purse the whole
 * app reads. This never subtracts a price from it: it passes the wallet to
 * the sim and applies the amount the sim says moved.
 */

import { create } from 'zustand';
import { t } from '@roomate/content';
import { z } from 'zod';
import {
  EMPTY_GARAGE,
  buyVehicle,
  emptyInventory,
  openWallet,
  sellVehicle,
  type Garage,
  type OwnedVehicle,
  type VehiclePurchaseResult,
  type WalletClock,
} from '@roomate/sim';
import { useProfile } from './profile.ts';

const STORAGE_KEY = 'roomate.garage.v1';

const vehicleSchema = z.object({
  id: z.string().min(1).max(40),
  kindId: z.string().min(1).max(40),
  colour: z.string().min(1).max(40),
  boughtOnDay: z.number().int().min(0),
  paidMinor: z.number().int().min(0),
  keptAt: z.literal('home-kerb'),
  requestId: z.string().max(80),
});

const garageSchema = z.object({
  vehicles: z.array(vehicleSchema).max(32).default([]),
  nextId: z.number().int().min(1).default(1),
});

export function parseGarage(stored: unknown): Garage {
  const result = garageSchema.safeParse(stored);
  if (!result.success) return EMPTY_GARAGE;
  return {
    vehicles: result.data.vehicles as readonly OwnedVehicle[],
    nextId: result.data.nextId,
  };
}

function read(): Garage {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return EMPTY_GARAGE;
    return parseGarage(JSON.parse(raw) as unknown);
  } catch {
    /* Private browsing refuses storage, and a half-written key cannot be
       parsed. An unreadable garage is an empty one; it is never a crash. */
    return EMPTY_GARAGE;
  }
}

function write(garage: Garage): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(garage));
  } catch {
    /* Nothing to do and nothing worth saying in front of a player. */
  }
}

/**
 * What selling one back answers with. The sim's own return type rather than
 * a copy of it: a refusal there has no gap to report, so it is a narrower
 * shape than a purchase's, and writing it out here would be a second
 * version of the truth.
 */
export type VehicleSaleResult = ReturnType<typeof sellVehicle>;

export interface GarageStore {
  readonly garage: Garage;
  /**
   * Buy one. `requestId` is this press's own id: the same id twice returns
   * the first purchase and charges nothing.
   */
  readonly buy: (kindId: string, at: WalletClock, requestId: string) => VehiclePurchaseResult;
  /**
   * Sell one back for the dealer's share of what it cost.
   *
   * There is no request id here and there does not need to be: a vehicle
   * can only be sold while it is still in the garage, and the first sale
   * takes it out. A second press has nothing left to sell.
   */
  readonly sell: (vehicleId: string, at: WalletClock) => VehicleSaleResult;
  readonly reset: () => void;
}

export const useGarage = create<GarageStore>((set, get) => ({
  garage: read(),

  buy: (kindId, at, requestId) => {
    const profile = useProfile.getState();
    const wallet = openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
    /* A vehicle never enters a bag — the inventory is passed because the
       purchase path shares one holdings shape, and comes back untouched. */
    const done = buyVehicle(
      { wallet, inventory: emptyInventory() },
      get().garage,
      kindId,
      at,
      requestId,
    );
    if (!done.ok) return done;
    /* A repeat moved nothing: the coins came off the first time, and taking
       them again is exactly the bug the request id exists to stop. */
    if (!done.repeat) {
      profile.addCoins(-done.paidMinor, t('jar.note.garage'));
      write(done.garage);
      set({ garage: done.garage });
    }
    return done;
  },

  sell: (vehicleId, at) => {
    const profile = useProfile.getState();
    const wallet = openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
    const done = sellVehicle({ wallet, inventory: emptyInventory() }, get().garage, vehicleId, at);
    if (!done.ok) return done;
    /* `paidMinor` is what the dealer paid *you*, so it goes on rather than
       off: the sim worked out the share, this only applies it. */
    profile.addCoins(done.paidMinor);
    write(done.garage);
    set({ garage: done.garage });
    return done;
  },

  reset: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Storage refused. The record below is still cleared. */
    }
    set({ garage: EMPTY_GARAGE });
  },
}));
