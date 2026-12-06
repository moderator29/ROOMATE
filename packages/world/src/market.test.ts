import { describe, expect, it } from 'vitest';
import { MARKET_REFUSAL, MARKET_ROW_MARKET, getShopItem } from '@roomate/content';
import { priceAt, purchase, stallOf, stallSelling, type PurchaseRefusal } from './market.js';

const market = MARKET_ROW_MARKET;
const noodles = getShopItem('instant-noodles');

describe('buying at the market', () => {
  it('is the cheapest food in the game, which is why you walk there', () => {
    const stall = stallSelling(market, 'instant-noodles');
    if (stall === null || noodles === undefined) throw new Error('no stall');
    expect(priceAt(market, stall, noodles.price)).toBeLessThan(noodles.price);
  });

  it('takes the coins and gives the goods', () => {
    const result = purchase(market, {
      stallId: 'stall-produce',
      itemId: 'instant-noodles',
      quantity: 2,
      balance: 10_000,
      basePrice: noodles?.price ?? 0,
      carrying: 0,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quantity).toBe(2);
    expect(result.coinDelta).toBe(-result.unitPrice * 2);
  });

  it('never spends coins that are not there', () => {
    const result = purchase(market, {
      stallId: 'stall-produce',
      itemId: 'instant-noodles',
      quantity: 2,
      balance: 10,
      basePrice: noodles?.price ?? 0,
      carrying: 0,
    });
    expect(result).toEqual({ ok: false, reason: 'not-enough-coins' });
  });

  it('refuses what the stall does not sell, and what will not fit', () => {
    const base = {
      stallId: 'stall-produce',
      itemId: 'instant-noodles',
      quantity: 1,
      balance: 100_000,
      basePrice: 3500,
      carrying: 0,
    };
    expect(purchase(market, { ...base, itemId: 'gold-chain' })).toEqual({
      ok: false,
      reason: 'not-stocked',
    });
    expect(purchase(market, { ...base, carrying: market.carryLimit })).toEqual({
      ok: false,
      reason: 'hands-full',
    });
    expect(purchase(market, { ...base, quantity: 0 })).toEqual({
      ok: false,
      reason: 'bad-quantity',
    });
    expect(purchase(market, { ...base, quantity: 1.5 })).toEqual({
      ok: false,
      reason: 'bad-quantity',
    });
  });

  it('sells only things the item catalogue actually has', () => {
    for (const stall of market.stalls) {
      for (const itemId of stall.itemIds) {
        expect(getShopItem(itemId), itemId).toBeDefined();
      }
    }
  });

  it('prices in whole coins, never a fraction on a chalk board', () => {
    const stall = stallOf(market, 'stall-secondhand');
    if (stall === null) throw new Error('no stall');
    expect(priceAt(market, stall, 30_000) % 100).toBe(0);
  });

  it('has a line to say for every way a purchase can fail', () => {
    const reasons: PurchaseRefusal[] = [
      'not-stocked',
      'not-enough-coins',
      'hands-full',
      'bad-quantity',
    ];
    for (const reason of reasons) {
      expect(MARKET_REFUSAL[reason].length).toBeGreaterThan(0);
    }
  });
});
