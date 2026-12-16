/**
 * Ordering at a brand's counter: Forkyard's eight, and every café after them.
 *
 * The till is the server's whenever there is one. In a live flat the order
 * goes up as an intent (`orderAtCounter`: names, a count, a request id, never
 * a price) and this store waits; the receipt, the till sound and the toast
 * come only with `counterServed`. A refusal comes back with the words to
 * show. Nothing is announced before the money has moved.
 *
 * Solo, there is no server to ask, so the same pure rule (`orderAtCounter`
 * in the sim) runs here against the profile purse, exactly as the garage
 * does: the rule settles first, and only then does the coin leave the purse.
 *
 * **One balance, not two.** Solo, `profile.coinsMinor` is the purse and this
 * applies what the rule says moved. In a live flat the room's wallet is the
 * truth and the HUD reads it from the room; the profile is not touched.
 */

import { create } from 'zustand';
import { t } from '@roomate/content';
import { orderAtCounter, openWallet, type CounterReceipt, type SimClock } from '@roomate/sim';
import type { CounterRefusal, OrderAtCounterIntent } from '@roomate/shared';
import { useProfile } from './profile.ts';

/** What the till said about one order. */
export type CounterAnswer =
  | {
      readonly ok: true;
      readonly requestId: string;
      readonly brandId: string;
      readonly lineId: string;
      readonly count: number;
      readonly paidMinor: number;
    }
  | {
      readonly ok: false;
      readonly requestId: string;
      readonly brandId: string;
      readonly code: CounterRefusal;
      readonly reason: string;
      readonly shortByMinor: number;
    };

/** Sends an intent to the live room. Registered by the net layer while connected. */
export type CounterSender = (intent: OrderAtCounterIntent) => void;

export interface CounterOrderStore {
  /** The order waiting on the room, if any. One at a time: a till serves in turn. */
  readonly waiting: string | null;
  /** The last answer, until the panel reads it. */
  readonly answer: CounterAnswer | null;
  /** Solo receipts, so a repeat tap here buys once too. */
  readonly receipts: readonly CounterReceipt[];
  readonly sender: CounterSender | null;
  /** Place an order. Returns its request id, or null while another is waiting. */
  readonly place: (
    order: { readonly brandId: string; readonly lineId: string; readonly count: number },
    clock: SimClock,
    requestId?: string,
  ) => string | null;
  /** The room answered. */
  readonly settle: (answer: CounterAnswer) => void;
  /** The panel has shown the answer. */
  readonly clear: () => void;
  readonly setSender: (sender: CounterSender | null) => void;
}

export const useCounterOrder = create<CounterOrderStore>((set, get) => ({
  waiting: null,
  answer: null,
  receipts: [],
  sender: null,

  place: (order, clock, requestId = crypto.randomUUID()) => {
    if (get().waiting !== null) return null;
    const sender = get().sender;
    if (sender !== null) {
      set({ waiting: requestId, answer: null });
      sender({ ...order, requestId });
      return requestId;
    }
    const profile = useProfile.getState();
    const wallet = openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
    const done = orderAtCounter({ wallet, receipts: get().receipts, ...order, requestId, clock });
    if (!done.ok) {
      set({
        answer: {
          ok: false,
          requestId,
          brandId: order.brandId,
          code: done.code,
          reason: done.reason,
          shortByMinor: done.shortMinor,
        },
      });
      return requestId;
    }
    // A repeat moved nothing: the coins came off the first time.
    if (!done.repeat) profile.addCoins(-done.receipt.paidMinor, t('jar.note.order'));
    set({
      receipts: done.receipts,
      answer: {
        ok: true,
        requestId,
        brandId: done.receipt.brandId,
        lineId: done.receipt.lineId,
        count: done.receipt.count,
        paidMinor: done.receipt.paidMinor,
      },
    });
    return requestId;
  },

  settle: (answer) => {
    if (answer.requestId !== get().waiting) return;
    set({ waiting: null, answer });
  },

  clear: () => set({ answer: null }),

  setSender: (sender) => set(sender === null ? { sender, waiting: null } : { sender }),
}));
