/**
 * What the till will sell at all: the gate in front of every other rule.
 *
 * Unmocked on purpose. `till.test.ts` treats everything as on sale so it can
 * test the rules behind this one; here the real answer is asked.
 */

import { describe, expect, it } from 'vitest';
import {
  BRANDS,
  CATALOGUE,
  MARKET_ROW_MARKET,
  SHOP_ITEMS,
  VENUES,
  WORN_MODELS,
  hasArt,
  onSale,
} from '@roomate/content';
import { openWallet, type WalletClock } from '../economy/wallet.js';
import { emptyInventory } from './owned.js';
import { hasStock } from './price.js';
import { buyOnce, reviewPurchase, type Till } from './till.js';

const AT: WalletClock = { day: 2, minuteOfDay: 600 };

function rich(): Till {
  return {
    holdings: { wallet: openWallet('ada', 100_000_000, AT), inventory: emptyInventory() },
    receipts: [],
  };
}

describe('what the till will sell', () => {
  it('sells a thing with real art', () => {
    expect(buyOnce(rich(), { id: 'sale-0001', itemId: 'desk-lamp', count: 1 }, AT).ok).toBe(true);
  });

  it('sells food, the one exception, with no picture', () => {
    expect(hasArt('instant-noodles')).toBe(false);
    expect(buyOnce(rich(), { id: 'sale-0002', itemId: 'instant-noodles', count: 1 }, AT).ok).toBe(
      true,
    );
  });

  it('refuses a worn thing with no fitted model as though nobody sold it', () => {
    const start = rich();
    const done = buyOnce(start, { id: 'sale-0003', itemId: 'flat-cap', count: 1 }, AT);
    expect(done.ok ? '' : done.code).toBe('unknown');
    expect(start.holdings.wallet.ledger).toHaveLength(1);
  });

  it('refuses a keepsake and a tool with no model of their own', () => {
    for (const itemId of ['lucky-key', 'tool-box', 'bean-bag']) {
      const review = reviewPurchase(rich().holdings, itemId);
      expect(review.ok ? '' : review.code, itemId).toBe('unknown');
    }
  });

  it('agrees with `onSale` for every thing in the catalogue, and sells nothing worn unfitted', () => {
    for (const item of [...SHOP_ITEMS, ...CATALOGUE]) {
      const review = reviewPurchase(rich().holdings, item.id);
      expect(review.ok, item.id).toBe(onSale(item.id));
      if (item.id in WORN_MODELS) continue;
      if ('wearSlot' in item && item.wearSlot !== undefined) expect(review.ok, item.id).toBe(false);
    }
  });
});

describe('whether a seller has anything to sell', () => {
  it('finds the corner shop and the food market stocked', () => {
    expect(hasStock({ kind: 'shop' })).toBe(true);
    for (const stall of MARKET_ROW_MARKET.stalls) {
      expect(hasStock({ kind: 'stall', id: stall.id }), stall.id).toBe(
        stall.itemIds.some((itemId) => onSale(itemId)),
      );
    }
  });

  it('finds the clothing stall bare until something worn is fitted', () => {
    expect(hasStock({ kind: 'venue', id: 'clothing-stall' })).toBe(
      Object.keys(WORN_MODELS).length > 0,
    );
  });

  it('never calls a brand bare when it serves a menu, and knows no stranger', () => {
    for (const brand of BRANDS) {
      if ((brand.menu?.length ?? 0) > 0 || brand.shelves === undefined) {
        expect(hasStock({ kind: 'brand', id: brand.id }), brand.id).toBe(true);
      }
    }
    expect(hasStock({ kind: 'venue', id: 'no-such-venue' })).toBe(false);
    expect(hasStock({ kind: 'brand', id: 'no-such-brand' })).toBe(false);
    expect(hasStock({ kind: 'stall', id: 'no-such-stall' })).toBe(false);
  });

  it('names the sellers that are bare today, so the world can shutter them', () => {
    const bare = [
      ...VENUES.filter((venue) => venue.kind !== 'dealer')
        .filter((venue) => !hasStock({ kind: 'venue', id: venue.id }))
        .map((venue) => venue.id),
      ...BRANDS.filter((brand) => !hasStock({ kind: 'brand', id: brand.id })).map(
        (brand) => brand.id,
      ),
    ];
    expect(bare).toMatchInlineSnapshot(`
      [
        "clothing-stall",
        "hardware-stall",
        "well-kept",
        "fullbar",
        "laceway",
        "mirror-test",
        "velvet-hour",
        "plumb-line",
        "dog-ear-books",
        "off-the-rail",
        "toe-room",
      ]
    `);
  });
});
