/**
 * The player's real money, held in one place.
 *
 * Balance, stock, holdings, ledger and post, all read from the server, all
 * shared by the shop and the account screens so the two can never show
 * different balances.
 *
 * The one rule that matters here: **the balance in this store is always a
 * number the server sent.** A purchase sets `paying` to the item's id, which
 * is what the shop draws its waiting state from, and the balance does not
 * move until `buy_item` has answered with the new one. A refusal leaves the
 * balance exactly as it was and hands the server's own sentence to the
 * screen. There is no optimistic arithmetic anywhere in this file.
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import {
  buyItem,
  fetchBalance,
  fetchCatalogue,
  fetchHoldings,
  fetchLedger,
  fetchNotices,
  sellItem,
  type Holdings,
  type LedgerLine,
  type LiveItem,
  type Notice,
  type Till,
} from './economy.ts';
import type { Refusal } from './messages.ts';
import { useSession } from '../auth/session.ts';

/** Where the read stands. `failed` carries a refusal and offers a retry. */
export type WalletPhase = 'empty' | 'loading' | 'ready' | 'failed';

export interface WalletStore {
  readonly phase: WalletPhase;
  /** Minor units, as the server last stated them. Null until it has. */
  readonly balanceMinor: number | null;
  readonly catalogue: readonly LiveItem[];
  readonly holdings: Holdings;
  readonly ledger: readonly LedgerLine[];
  readonly notices: readonly Notice[];
  /** The item being paid for, or null. One at a time, on purpose. */
  readonly paying: string | null;
  /** The item being sold back, or null. */
  readonly selling: string | null;
  /** The last refusal, from a read or from the till. */
  readonly refusal: Refusal | null;
  readonly load: () => Promise<void>;
  /** Buys one. Answers with the till's row, or null when it was refused. */
  readonly buy: (itemId: string) => Promise<Till | null>;
  readonly sell: (itemId: string) => Promise<Till | null>;
  readonly clearRefusal: () => void;
  /** Forgets everything. Called the moment a player signs out. */
  readonly clear: () => void;
}

const EMPTY = {
  phase: 'empty',
  balanceMinor: null,
  catalogue: [],
  holdings: {},
  ledger: [],
  notices: [],
  paying: null,
  selling: null,
  refusal: null,
} as const;

export const useWallet = create<WalletStore>((set, get) => ({
  ...EMPTY,

  load: async () => {
    if (get().phase === 'loading') return;
    set({ phase: 'loading', refusal: null });
    const [balance, catalogue, holdings, ledger, notices] = await Promise.all([
      fetchBalance(),
      fetchCatalogue(),
      fetchHoldings(),
      fetchLedger(),
      fetchNotices(),
    ]);
    if (!balance.ok) {
      set({ phase: 'failed', refusal: balance.refusal });
      return;
    }
    /*
     * The balance is the one read that has to succeed: a wallet screen with
     * no balance on it is not a wallet screen. The other four are each
     * allowed to come back empty and say so in their own empty state, which
     * is better than one slow list taking the balance down with it.
     */
    set({
      phase: 'ready',
      balanceMinor: balance.value,
      catalogue: catalogue.ok ? catalogue.value : [],
      holdings: holdings.ok ? holdings.value : {},
      ledger: ledger.ok ? ledger.value : [],
      notices: notices.ok ? notices.value : [],
      refusal: null,
    });
  },

  buy: async (itemId) => {
    if (get().paying !== null) return null;
    set({ paying: itemId, refusal: null });
    const done = await buyItem(itemId);
    if (!done.ok) {
      set({ paying: null, refusal: done.refusal });
      return null;
    }
    const holdings = { ...get().holdings, [itemId]: done.value.ownedCount };
    set({ paying: null, balanceMinor: done.value.balanceMinor, holdings });
    /* The ledger has a new line and the post may have one. Read them again. */
    void refreshHistory(set);
    return done.value;
  },

  sell: async (itemId) => {
    if (get().selling !== null) return null;
    set({ selling: itemId, refusal: null });
    const done = await sellItem(itemId);
    if (!done.ok) {
      set({ selling: null, refusal: done.refusal });
      return null;
    }
    const holdings = { ...get().holdings };
    if (done.value.ownedCount === 0) delete holdings[itemId];
    else holdings[itemId] = done.value.ownedCount;
    set({ selling: null, balanceMinor: done.value.balanceMinor, holdings });
    void refreshHistory(set);
    return done.value;
  },

  clearRefusal: () => {
    if (get().refusal === null) return;
    set({ refusal: null });
  },

  clear: () => {
    set({ ...EMPTY });
  },
}));

type Setter = (partial: Partial<WalletStore>) => void;

/** Re-reads the two append-only lists after money has moved. */
async function refreshHistory(set: Setter): Promise<void> {
  const [ledger, notices] = await Promise.all([fetchLedger(), fetchNotices()]);
  if (ledger.ok) set({ ledger: ledger.value });
  if (notices.ok) set({ notices: notices.value });
}

/**
 * Keeps the wallet in step with who is signed in.
 *
 * Called by every screen that shows real money. Reading starts when a
 * session appears and everything is forgotten the moment one goes, so a
 * shared phone never shows the last player's balance to the next one.
 */
export function useWalletInStep(): void {
  const status = useSession((s) => s.status);
  const phase = useWallet((s) => s.phase);
  const load = useWallet((s) => s.load);
  const clear = useWallet((s) => s.clear);

  useEffect(() => {
    if (status === 'signedIn') {
      if (phase === 'empty') void load();
      return;
    }
    if (status === 'guest' && phase !== 'empty') clear();
  }, [status, phase, load, clear]);
}
