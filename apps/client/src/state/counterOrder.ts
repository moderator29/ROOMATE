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
 * **What was paid for is eaten.** The moment an order settles, and only the
 * first time it does, he is fed what he bought (`feed`), whether or not the
 * panel is still open to say so.
 *
 * **One balance, not two.** Solo, `profile.coinsMinor` is the purse and this
 * applies what the rule says moved. In a live flat the room's wallet is the
 * truth and the HUD reads it from the room; the profile is not touched.
 */

import { create } from 'zustand';
import { brandById, nourishmentOf, t, type NeedKey } from '@roomate/content';
import { orderAtCounter, type CounterReceipt, type SimClock } from '@roomate/sim';
import type { CounterRefusal, OrderAtCounterIntent } from '@roomate/shared';
import { feed } from './feed.ts';
import { settleTill, tillWallet } from './jar.ts';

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
  /**
   * The order the room was sent and has not answered. Kept through a cut and
   * asked again under its own id when the line is back: the room answers a
   * repeat from its receipt and charges nothing, so he is fed what he paid
   * for, once, whichever side of the till the line went down.
   */
  readonly unanswered: OrderAtCounterIntent | null;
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

/** He eats what he paid for: every one of them, off the brand's own menu. */
function serve(order: {
  readonly brandId: string;
  readonly lineId: string;
  readonly count: number;
}): void {
  const each = nourishmentOf(brandById(order.brandId), order.lineId);
  const all = Object.entries(each).map(
    ([need, by]) => [need as NeedKey, by * order.count] as const,
  );
  feed(Object.fromEntries(all));
}

export const useCounterOrder = create<CounterOrderStore>((set, get) => ({
  waiting: null,
  answer: null,
  receipts: [],
  unanswered: null,
  sender: null,

  place: (order, clock, requestId = crypto.randomUUID()) => {
    if (get().waiting !== null) return null;
    const sender = get().sender;
    if (sender !== null) {
      const intent = { ...order, requestId };
      set({ waiting: requestId, unanswered: intent, answer: null });
      sender(intent);
      return requestId;
    }
    const wallet = tillWallet(clock);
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
    // A repeat moved nothing: the coins came off, and he ate, the first time.
    if (!done.repeat) {
      settleTill(done.wallet, -done.receipt.paidMinor, t('jar.note.order'));
      serve(done.receipt);
    }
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
    set({ waiting: null, unanswered: null, answer });
    if (answer.ok) serve(answer);
  },

  clear: () => set({ answer: null }),

  setSender: (sender) => {
    const again = get().unanswered;
    if (sender === null || again === null) {
      /* The till is free while the line is down; what it owes is remembered. */
      set(sender === null ? { sender, waiting: null } : { sender });
      return;
    }
    set({ sender, waiting: again.requestId });
    sender(again);
  },
}));
