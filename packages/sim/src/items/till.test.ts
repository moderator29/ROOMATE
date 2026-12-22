/**
 * One intent, one charge: the rule a double tap, a retry and a reload lean on.
 */

import { describe, expect, it, vi } from 'vitest';
import type * as Content from '@roomate/content';
import { BRANDS, MARKET_ROW_MARKET, SHOP_ITEMS, TILL, buyable } from '@roomate/content';
import { unitLines } from '../mall/browse.js';
import { ledgerBalances, openWallet, type WalletClock } from '../economy/wallet.js';
import { countOf, emptyInventory } from './owned.js';
import { priceAt, priceOf, scaledPriceMinor } from './price.js';
import {
  buyOnce,
  isIntentId,
  ownedOnce,
  reviewPurchase,
  type PurchaseIntent,
  type Till,
} from './till.js';

/*
 * These tests are about the till's own rules, not about what is on a shelf today, and
 * they need things to buy that no shop sells yet (nothing worn has a fitted
 * model). So every catalogue thing is treated as on sale here; the sale rule
 * itself is tested in `packages/sim/src/items/tillSale.test.ts`.
 */
vi.mock('@roomate/content', async (importOriginal) => ({
  ...(await importOriginal<typeof Content>()),
  onSale: () => true,
}));

const AT: WalletClock = { day: 2, minuteOfDay: 600 };
const FOOD = 'instant-noodles';
const CAP = 'flat-cap';
const LAMP = 'desk-lamp';

function till(balance = 100_000): Till {
  return {
    holdings: { wallet: openWallet('ada', balance, AT), inventory: emptyInventory() },
    receipts: [],
  };
}

function intent(id: string, itemId: string, count = 1): PurchaseIntent {
  return { id, itemId, count };
}

function price(itemId: string): number {
  const item = buyable(itemId);
  if (item === undefined) throw new Error(`No such item: ${itemId}`);
  return item.priceMinor;
}

describe('an intent id', () => {
  it('is a short plain token and nothing else', () => {
    expect(isIntentId('buy-0001-abcd')).toBe(true);
    expect(isIntentId('short')).toBe(false);
    expect(isIntentId('has spaces in it')).toBe(false);
    expect(isIntentId('x'.repeat(TILL.intentIdMax + 1))).toBe(false);
    expect(isIntentId('x'.repeat(TILL.intentIdMax))).toBe(true);
    expect(isIntentId('x'.repeat(TILL.intentIdMin))).toBe(true);
  });
});

describe('buying once', () => {
  it('charges, writes the line and leaves a receipt that matches the ledger', () => {
    const start = till();
    const done = buyOnce(start, intent('intent-0001', CAP), AT);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.replayed).toBe(false);
    expect(done.receipt.paidMinor).toBe(price(CAP));
    expect(done.till.holdings.wallet.balanceMinor).toBe(100_000 - price(CAP));
    expect(done.receipt.leftMinor).toBe(done.till.holdings.wallet.balanceMinor);
    expect(countOf(done.till.holdings.inventory, CAP)).toBe(1);
    expect(done.till.holdings.wallet.ledger.at(-1)?.id).toBe(done.receipt.txnId);
    expect(ledgerBalances(done.till.holdings.wallet)).toBe(true);
  });

  it('a second tap with the same intent charges nothing and returns the same receipt', () => {
    const first = buyOnce(till(), intent('intent-0001', FOOD), AT);
    if (!first.ok) throw new Error(first.reason);
    const again = buyOnce(first.till, intent('intent-0001', FOOD), { day: 9, minuteOfDay: 1 });
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.replayed).toBe(true);
    expect(again.receipt).toEqual(first.receipt);
    expect(again.till).toBe(first.till);
    expect(countOf(again.till.holdings.inventory, FOOD)).toBe(1);
  });

  it('ten replays after a reload still come to one charge', () => {
    let book = till();
    for (let i = 0; i < 10; i += 1) {
      /* A reload is the stored value read back: a structural copy. */
      book = JSON.parse(JSON.stringify(book)) as Till;
      const done = buyOnce(book, intent('intent-0001', FOOD), AT);
      if (!done.ok) throw new Error(done.reason);
      book = done.till;
    }
    expect(book.holdings.wallet.balanceMinor).toBe(100_000 - price(FOOD));
    expect(book.receipts).toHaveLength(1);
  });

  it('a new intent for food buys another', () => {
    const first = buyOnce(till(), intent('intent-0001', FOOD), AT);
    if (!first.ok) throw new Error(first.reason);
    const second = buyOnce(first.till, intent('intent-0002', FOOD), AT);
    if (!second.ok) throw new Error(second.reason);
    expect(countOf(second.till.holdings.inventory, FOOD)).toBe(2);
    expect(second.till.holdings.wallet.balanceMinor).toBe(100_000 - 2 * price(FOOD));
  });

  it('refuses an id reused for a different thing, and moves nothing', () => {
    const first = buyOnce(till(), intent('intent-0001', FOOD), AT);
    if (!first.ok) throw new Error(first.reason);
    const forged = buyOnce(first.till, intent('intent-0001', LAMP), AT);
    expect(forged.ok).toBe(false);
    if (forged.ok) return;
    expect(forged.code).toBe('mismatch');
  });

  it('refuses a malformed intent before looking at anything else', () => {
    const done = buyOnce(till(), intent('no', FOOD), AT);
    expect(done.ok ? '' : done.code).toBe('invalid');
  });

  it('says how many coins short, and leaves the till exactly as it was', () => {
    const poor = till(price(CAP) - 700);
    const done = buyOnce(poor, intent('intent-0001', CAP), AT);
    expect(done.ok).toBe(false);
    if (done.ok) return;
    expect(done.code).toBe('short');
    expect(done.shortByMinor).toBe(700);
    expect(poor.receipts).toHaveLength(0);
    expect(poor.holdings.wallet.ledger).toHaveLength(1);
  });

  it('will not sell a worn thing twice, under a fresh intent', () => {
    const first = buyOnce(till(), intent('intent-0001', CAP), AT);
    if (!first.ok) throw new Error(first.reason);
    const second = buyOnce(first.till, intent('intent-0002', CAP), AT);
    expect(second.ok ? '' : second.code).toBe('owned');
    expect(first.till.holdings.wallet.balanceMinor).toBe(100_000 - price(CAP));
  });

  it('will not sell two of a worn thing in one go', () => {
    const done = buyOnce(till(), intent('intent-0001', CAP, 2), AT);
    expect(done.ok ? '' : done.code).toBe('owned');
  });

  it('sells a second lamp: furniture is not owned once', () => {
    const first = buyOnce(till(), intent('intent-0001', LAMP), AT);
    if (!first.ok) throw new Error(first.reason);
    const second = buyOnce(first.till, intent('intent-0002', LAMP), AT);
    expect(second.ok).toBe(true);
  });

  it('refuses a thing nobody sells', () => {
    const done = buyOnce(till(), intent('intent-0001', 'a-yacht'), AT);
    expect(done.ok ? '' : done.code).toBe('unknown');
  });

  it('charges the price it is handed, never one from the intent', () => {
    const done = buyOnce(till(), intent('intent-0001', FOOD), AT, price(FOOD) + 500);
    if (!done.ok) throw new Error(done.reason);
    expect(done.receipt.paidMinor).toBe(price(FOOD) + 500);
  });

  it('keeps only so many receipts, newest last', () => {
    let book = till(100_000_000);
    for (let i = 0; i < TILL.receiptsKept + 5; i += 1) {
      const done = buyOnce(book, intent(`intent-${String(i).padStart(4, '0')}`, FOOD), AT);
      if (!done.ok) throw new Error(done.reason);
      book = done.till;
    }
    expect(book.receipts).toHaveLength(TILL.receiptsKept);
    expect(book.receipts.at(-1)?.intentId).toBe(
      `intent-${String(TILL.receiptsKept + 4).padStart(4, '0')}`,
    );
  });
});

describe('the review a screen draws its button from', () => {
  it('agrees with the purchase', () => {
    const book = till(price(FOOD));
    expect(reviewPurchase(book.holdings, FOOD).ok).toBe(true);
    expect(reviewPurchase(book.holdings, CAP).ok).toBe(false);
  });

  it('knows what is owned once', () => {
    const cap = buyable(CAP);
    const lamp = buyable(LAMP);
    const food = buyable(FOOD);
    if (cap === undefined || lamp === undefined || food === undefined) throw new Error('catalogue');
    expect(ownedOnce(cap)).toBe(true);
    expect(ownedOnce(lamp)).toBe(false);
    expect(ownedOnce(food)).toBe(false);
  });
});

describe('one price', () => {
  it('the shelf card, the till and the receipt agree for every thing the corner shop sells', () => {
    for (const item of SHOP_ITEMS) {
      const shown = priceOf(item.id);
      /* The card prints `item.price`; the till prints `priceOf`. */
      expect(shown, item.id).toBe(item.price);
      const done = buyOnce(till(10_000_000), intent(`price-${item.id}`, item.id), AT, shown);
      if (!done.ok) throw new Error(`${item.id}: ${done.reason}`);
      expect(done.receipt.paidMinor, item.id).toBe(shown);
      expect(done.receipt.unitPriceMinor, item.id).toBe(shown);
    }
  });

  it('a multiplier rounds to a whole coin and never under one', () => {
    expect(scaledPriceMinor(3_500, 1)).toBe(3_500);
    expect(scaledPriceMinor(3_500, 0.72)).toBe(2_500);
    expect(scaledPriceMinor(3_500, 1.28)).toBe(4_500);
    expect(scaledPriceMinor(100, 0.1)).toBe(100);
    expect(priceOf('a-yacht')).toBeUndefined();
  });
});

describe('one price path for every seller', () => {
  it('a brand shelf tag is the price the path gives', () => {
    let checked = 0;
    for (const brand of BRANDS) {
      if (brand.shelves === undefined) continue;
      for (const line of unitLines(brand)) {
        if (line.kind !== 'shelf') continue;
        expect(priceAt(line.id, { kind: 'brand', id: brand.id }), `${brand.id} ${line.id}`).toBe(
          line.priceMinor,
        );
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('a market stall prices by its own multiplier and the market index', () => {
    for (const stall of MARKET_ROW_MARKET.stalls) {
      for (const itemId of stall.itemIds) {
        const base = buyable(itemId)?.priceMinor;
        if (base === undefined) continue;
        expect(priceAt(itemId, { kind: 'stall', id: stall.id }), `${stall.id} ${itemId}`).toBe(
          scaledPriceMinor(base, stall.priceMultiplier * MARKET_ROW_MARKET.priceIndex),
        );
      }
    }
  });

  it('the corner shop is the catalogue price, and an unknown seller has no price', () => {
    expect(priceAt(FOOD, { kind: 'shop' })).toBe(price(FOOD));
    expect(priceAt(FOOD, { kind: 'venue', id: 'no-such-venue' })).toBeUndefined();
    expect(priceAt(FOOD, { kind: 'brand', id: 'no-such-brand' })).toBeUndefined();
    expect(priceAt(FOOD, { kind: 'stall', id: 'no-such-stall' })).toBeUndefined();
  });
});
