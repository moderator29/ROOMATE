/**
 * Everywhere this raccoon has been, and everywhere they have been paid for
 * finding.
 *
 * The founder's ask, in `docs/AUDIT-2026-12-10-MASTER-PROMPT.md` §10: per
 * player, per location, granted once, stored persistently. The rules are in
 * `packages/sim/src/world/discovery.ts` and the amounts in
 * `packages/content`; this store holds the record, writes it to
 * localStorage, and is the hand that moves the coins.
 *
 * **His hard rule, and how this file keeps it.** A player is never told they
 * earned money unless the transaction really happened. So the order is:
 * ask the simulation what may be granted, put it through the Jar — which
 * credits the wallet, writes a line in the Trail and moves the purse in one
 * call — and only then keep the record and hand a grant back to the screen.
 * If the Jar refuses, the visit is still remembered, nothing is marked paid,
 * and the caller gets `null`: there is no path here that announces a reward
 * without a transaction id behind it, and none that shows a number other
 * than the one that moved.
 */

import { create } from 'zustand';
import { z } from 'zod';
import {
  claimDiscovery,
  noteVisit,
  NO_DISCOVERIES,
  type DiscoveryRecord,
  type WalletClock,
} from '@roomate/sim';
import { t } from '@roomate/content';
import { discoveryRewardOf } from '../map/placePurpose.ts';
import { useJar } from './jar.ts';

const STORAGE_KEY = 'roomate.discovery.v1';

/** How many places are remembered. The world is nowhere near this big. */
const KEPT = 500;

const recordSchema = z.object({
  seen: z.array(z.string().min(1).max(200)).max(KEPT).default([]),
  rewarded: z.array(z.string().min(1).max(200)).max(KEPT).default([]),
});

export function parseDiscoveries(stored: unknown): DiscoveryRecord {
  const result = recordSchema.safeParse(stored);
  if (!result.success) return NO_DISCOVERIES;
  return { seen: result.data.seen, rewarded: result.data.rewarded };
}

function read(): DiscoveryRecord {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return NO_DISCOVERIES;
    return parseDiscoveries(JSON.parse(raw) as unknown);
  } catch {
    /* Private browsing refuses storage, and a half-written key cannot be
       parsed. An unreadable record is an empty one; it is never a crash. */
    return NO_DISCOVERIES;
  }
}

function write(record: DiscoveryRecord): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    /* Nothing to do, and nothing worth saying in front of a player. */
  }
}

/** A reward that really happened: the amount, and the ledger line proving it. */
export interface DiscoveryGrant {
  readonly placeId: string;
  /** In minor units. The exact figure that moved, never a rounded one. */
  readonly amountMinor: number;
  /** The Trail entry's id. There is no grant without one. */
  readonly txnId: number;
}

export interface DiscoveriesStore {
  readonly record: DiscoveryRecord;
  /**
   * Arriving somewhere. Remembers the visit, and pays the first-visit
   * reward if one is owed and the Jar accepts it. Null means nothing moved,
   * and nothing may be announced.
   */
  readonly arrive: (placeId: string, placeName: string, at: WalletClock) => DiscoveryGrant | null;
  readonly reset: () => void;
}

export const useDiscoveries = create<DiscoveriesStore>((set, get) => ({
  record: read(),

  arrive: (placeId, placeName, at) => {
    const before = get().record;
    const claim = claimDiscovery(before, placeId, discoveryRewardOf(placeId));
    if (!claim.ok) {
      const seen = noteVisit(before, placeId);
      if (seen !== before) {
        set({ record: seen });
        write(seen);
      }
      return null;
    }
    /*
     * The money first, the record second. `earn` is the one path that
     * credits the wallet, writes the Trail line and moves the purse
     * together; if it refuses, the place stays unclaimed and claimable, and
     * the player is told nothing.
     */
    const paid = useJar
      .getState()
      .earn(claim.amountMinor, t('discovery.note', { place: placeName }), at);
    if (!paid.ok) {
      const seen = noteVisit(before, placeId);
      set({ record: seen });
      write(seen);
      return null;
    }
    set({ record: claim.record });
    write(claim.record);
    return { placeId, amountMinor: paid.txn.amountMinor, txnId: paid.txn.id };
  },

  reset: () => {
    set({ record: NO_DISCOVERIES });
    write(NO_DISCOVERIES);
  },
}));
