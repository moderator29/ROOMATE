/**
 * The counters: an order at a brand's till, decided here.
 *
 * What arrives is a brand, a menu line, a count and a request id, never a
 * price. `orderAtCounter` reads the price off the brand's menu in content,
 * checks the brand is open on the room's own calendar (the same one
 * the box office sells on), and debits the wallet. Nothing is
 * written and nothing is announced until it said yes.
 */

import { orderAtCounter, type CounterReceipt, type SimClock, type Wallet } from '@roomate/sim';
import type { CounterRefusedMessage, CounterServedMessage } from '@roomate/shared';

export interface CounterInput {
  readonly wallet: Wallet;
  readonly receipts: readonly CounterReceipt[];
  readonly brandId: string;
  readonly lineId: string;
  readonly count: number;
  readonly requestId: string;
  readonly clock: SimClock;
}

export type CounterAnswer =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly receipts: readonly CounterReceipt[];
      readonly message: CounterServedMessage;
    }
  | { readonly ok: false; readonly message: CounterRefusedMessage };

/** Serve one order, or say why not. Pure: the room writes what this returns. */
export function serveOrder(input: CounterInput): CounterAnswer {
  const result = orderAtCounter(input);
  if (!result.ok) {
    return {
      ok: false,
      message: {
        requestId: input.requestId,
        brandId: input.brandId,
        code: result.code,
        reason: result.reason,
        shortByMinor: result.shortMinor,
      },
    };
  }
  return {
    ok: true,
    wallet: result.wallet,
    receipts: result.receipts,
    message: {
      requestId: result.receipt.requestId,
      brandId: result.receipt.brandId,
      lineId: result.receipt.lineId,
      count: result.receipt.count,
      paidMinor: result.receipt.paidMinor,
      leftMinor: result.wallet.balanceMinor,
    },
  };
}
