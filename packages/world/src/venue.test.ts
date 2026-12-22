/**
 * The retail layer, held to its promises.
 *
 * Four of them, and each one is a rule somebody would otherwise quietly
 * break: a venue stocks out of the one catalogue, walking is worth it, the
 * door is honest about its hours, and buying goes through the one purchase
 * path and nowhere else.
 */

import { describe, expect, it } from 'vitest';
import {
  VENUES,
  catalogueItem,
  shutLine,
  slotFor,
  venueById,
  venueStock,
  venueStockLines,
  venueStocks,
  type VenueDef,
} from '@roomate/content';
import { buyOnce, emptyInventory, openWallet, priceOf, type Holdings } from '@roomate/sim';
import {
  buyAtVenue,
  compareVenues,
  isOpenAt,
  keeperLine,
  minutesUntilOpen,
  orderTotalMinor,
  priceAtVenue,
  quoteAtVenue,
} from './venue.js';

const AT = (hour: number) => ({ day: 3, minuteOfDay: hour * 60 });

function holdings(coins = 400_000): Holdings {
  return { wallet: openWallet('player', coins), inventory: emptyInventory() };
}

function venue(id: string): VenueDef {
  const found = venueById(id);
  if (found === undefined) throw new Error(`no venue ${id}`);
  return found;
}

const MARKET = venue('market-stalls');
const CORNER = venue('corner-shop');
const GROCER = venue('grocer');
const SHOWROOM = venue('homeware-showroom');

describe('a venue stocks from the one catalogue', () => {
  it('carries every staple it declares, under the id the kitchen asks for', () => {
    for (const shop of VENUES) {
      const stock = venueStock(shop).map((item) => item.id);
      for (const staple of shop.staples ?? []) {
        expect(catalogueItem(staple), `${shop.id} declares ${staple}`).toBeDefined();
        expect(stock, `${shop.id} declares ${staple} and does not carry it`).toContain(staple);
      }
    }
  });

  it('puts a simple meal on one stall: the fat next to the vegetables', () => {
    /*
     * What the kitchen asks of the street: milk, eggs, cheese and something
     * to fry in, on a market near home, beside the produce. A shopping list
     * that sends a raccoon to two shops for one pot is a chore, not a game.
     */
    const stock = venueStock(MARKET).map((item) => item.id);
    for (const line of ['fresh-milk', 'eggs-dozen', 'block-cheese', 'butter-block']) {
      expect(stock, `the market does not sell ${line}`).toContain(line);
    }
    expect(
      venueStock(MARKET).some((item) => item.category === 'produce'),
      'the fat is not on the stall with the vegetables',
    ).toBe(true);
  });

  it('sells nothing that is not in the catalogue', () => {
    for (const shop of VENUES) {
      for (const line of venueStock(shop)) {
        expect(catalogueItem(line.id), `${shop.id} sells ${line.id}`).toBeDefined();
      }
    }
  });

  it('gives every venue real stock, and no two venues the same stock', () => {
    const signatures = new Set<string>();
    /* The forecourt sells no shelf lines at all: a vehicle has an
       ownership record and a place at the kerb, so it goes through
       `buyVehicle` in `packages/sim`. It is a venue for its door, its
       keeper and its hours. */
    const shelved = VENUES.filter((shop) => shop.kind !== 'dealer');
    for (const shop of shelved) {
      const stock = venueStock(shop);
      expect(stock.length, `${shop.id} has an empty shop`).toBeGreaterThan(20);
      signatures.add(
        stock
          .map((item) => item.id)
          .sort()
          .join(','),
      );
    }
    expect(signatures.size).toBe(shelved.length);
  });

  it('never lists the same line twice on one counter', () => {
    for (const shop of VENUES) {
      const ids = venueStock(shop).map((item) => item.id);
      expect(new Set(ids).size, `${shop.id} lists something twice`).toBe(ids.length);
    }
  });

  it('keeps a showroom at the dear end and a corner shop at the cheap one', () => {
    const dearest = (shop: VenueDef): number =>
      venueStock(shop).reduce((high, item) => Math.max(high, item.price), 0);
    expect(dearest(SHOWROOM)).toBeGreaterThan(dearest(CORNER) * 4);
  });
});

describe('everything a raccoon can wear, somebody sells', () => {
  /*
   * The customisation route is only a route if the first step exists. Every
   * accessory shelf in the city takes the cheap end of its drawer, so three
   * modelled, wearable things — a backpack, a shoulder bag, a pair of
   * glasses — were in the catalogue and in no venue's stock at any hour.
   */
  const SOLD_SOMEWHERE = [
    'backpack-day',
    'shoulder-bag',
    'tote-bag',
    'round-glasses',
    'dark-sunglasses',
    'baseball-cap',
  ];

  it('puts the bags, the frames and a cap on a counter', () => {
    for (const id of SOLD_SOMEWHERE) {
      const stocked = VENUES.filter((one) => venueStocks(one, id)).map((one) => one.id);
      expect(stocked, `${id} is wearable and nobody sells it`).not.toHaveLength(0);
    }
  });

  it('sells a bag out of the one catalogue, under the catalogue name', () => {
    const stall = venue('clothing-stall');
    const pack = venueStock(stall).find((item) => item.id === 'backpack-day');
    expect(pack?.name).toBe(catalogueItem('backpack-day')?.name);
  });
});

describe('prices that make walking worth it', () => {
  /** The staple all three food venues carry, so the comparison has a subject. */
  const SHARED = venueStock(CORNER).find(
    (item) => venueStocks(MARKET, item.id) && venueStocks(GROCER, item.id),
  );

  it('is carried by the market, the grocer and the corner shop alike', () => {
    expect(SHARED, 'no line is shared, so nothing is comparable').toBeDefined();
  });

  it('charges least at the market and most at the corner shop', () => {
    if (SHARED === undefined) return;
    const market = priceAtVenue(MARKET, SHARED.price);
    const grocer = priceAtVenue(GROCER, SHARED.price);
    const corner = priceAtVenue(CORNER, SHARED.price);
    expect(market).toBeLessThan(grocer);
    expect(grocer).toBeLessThan(corner);
  });

  it('puts the same item at several venues side by side, cheapest first', () => {
    if (SHARED === undefined) return;
    const quotes = compareVenues(
      SHARED.id,
      VENUES.map((shop) => ({ venue: shop, stock: venueStockLines(shop) })),
      11 * 60,
    );
    expect(quotes.length).toBeGreaterThanOrEqual(3);
    expect(quotes[0]?.venueId).toBe('market-stalls');
    expect(quotes[0]?.overCheapestMinor).toBe(0);
    expect(quotes.at(-1)?.venueId).toBe('corner-shop');
    expect(quotes.at(-1)?.overCheapestMinor).toBeGreaterThan(0);
    // Sorted, and every quote whole Coins: a tag never carries a fraction.
    for (const quote of quotes) expect(quote.priceMinor % 100).toBe(0);
  });

  it('leaves out the venues that do not stock it rather than quoting zero', () => {
    const sofa = venueStock(SHOWROOM)[0];
    if (sofa === undefined) return;
    const quotes = compareVenues(
      sofa.id,
      VENUES.map((shop) => ({ venue: shop, stock: venueStockLines(shop) })),
      11 * 60,
    );
    expect(quotes.every((quote) => quote.priceMinor > 0)).toBe(true);
    expect(quotes.some((quote) => quote.venueId === 'corner-shop')).toBe(false);
  });

  it('never rounds anything down to free', () => {
    for (const shop of VENUES) {
      for (const item of venueStock(shop)) {
        expect(priceAtVenue(shop, item.price)).toBeGreaterThanOrEqual(100);
      }
    }
  });
});

describe('opening hours', () => {
  it('opens and shuts on the sim clock', () => {
    expect(isOpenAt(MARKET, 7 * 60)).toBe(true);
    expect(isOpenAt(MARKET, 5 * 60)).toBe(false);
    expect(isOpenAt(MARKET, 17 * 60)).toBe(false);
    expect(isOpenAt(CORNER, 22 * 60)).toBe(true);
    expect(isOpenAt(CORNER, 2 * 60)).toBe(false);
  });

  it('says how long until it opens, and nothing while it is open', () => {
    expect(minutesUntilOpen(MARKET, 7 * 60)).toBe(0);
    expect(minutesUntilOpen(MARKET, 5 * 60)).toBe(60);
    expect(minutesUntilOpen(MARKET, 23 * 60)).toBe(7 * 60);
  });

  it('gives every shut door a line with the hour in it', () => {
    for (const shop of VENUES) {
      const line = shutLine(shop);
      expect(line).toMatch(/\d\d:\d\d/);
      expect(line.split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });

  it('leaves at least one venue open at any reasonable hour', () => {
    for (const hour of [8, 11, 14, 17, 20]) {
      expect(
        VENUES.some((shop) => isOpenAt(shop, hour * 60)),
        `nothing is open at ${hour}`,
      ).toBe(true);
    }
  });
});

describe('standing at a counter and buying from it', () => {
  const stock = venueStockLines(MARKET);
  const line = stock[0];
  if (line === undefined) throw new Error('the market is empty');

  it('moves the coins and the ownership together', () => {
    const before = holdings();
    const done = buyAtVenue(before, {
      venue: MARKET,
      stock,
      itemId: line.id,
      count: 1,
      at: AT(9),
      carrying: 0,
    });
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.venueId).toBe('market-stalls');
    expect(done.unitPriceMinor).toBe(priceAtVenue(MARKET, line.priceMinor));
    expect(done.holdings.inventory.items.length).toBe(1);
    expect(done.holdings.wallet.balanceMinor).toBeLessThan(before.wallet.balanceMinor);
    expect(done.leftMinor).toBe(done.holdings.wallet.balanceMinor);
  });

  it('buys the backpack off the stall and leaves it owned and wearable', () => {
    /*
     * The whole first half of the customisation route in one call: the
     * money leaves, the line arrives, and what arrives is the thing the
     * wardrobe will put on the raccoon's back.
     */
    const stall = venue('clothing-stall');
    const done = buyAtVenue(holdings(), {
      venue: stall,
      stock: venueStockLines(stall),
      itemId: 'backpack-day',
      count: 1,
      at: AT(9),
      carrying: 0,
    });
    expect(done.ok, 'the stall would not sell a backpack').toBe(true);
    if (!done.ok) return;
    const bought = done.holdings.inventory.items[0];
    expect(bought?.itemId).toBe('backpack-day');
    expect(slotFor('backpack-day')).toBe('back');
  });

  it('refuses at a shut door, and says when it opens', () => {
    const refused = buyAtVenue(holdings(), {
      venue: MARKET,
      stock,
      itemId: line.id,
      count: 1,
      at: AT(22),
      carrying: 0,
    });
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('shut');
    expect(refused.opensAt).toBe(MARKET.hours.opens);
  });

  it('refuses what is not on the counter', () => {
    const refused = buyAtVenue(holdings(), {
      venue: MARKET,
      stock,
      itemId: 'moon-on-a-stick',
      count: 1,
      at: AT(9),
      carrying: 0,
    });
    expect(refused).toMatchObject({ ok: false, code: 'not-stocked' });
  });

  it('refuses more than a raccoon can carry out', () => {
    const refused = buyAtVenue(holdings(), {
      venue: MARKET,
      stock,
      itemId: line.id,
      count: 2,
      at: AT(9),
      carrying: MARKET.carryLimit - 1,
    });
    expect(refused).toMatchObject({ ok: false, code: 'hands-full' });
  });

  it.each([0, -1, 1.5, Number.NaN])('refuses a count of %s', (count) => {
    const refused = buyAtVenue(holdings(), {
      venue: MARKET,
      stock,
      itemId: line.id,
      count,
      at: AT(9),
      carrying: 0,
    });
    expect(refused).toMatchObject({ ok: false, code: 'bad-count' });
  });

  it('hands the purchase path’s own refusal straight back, untouched', () => {
    const broke: Holdings = { wallet: openWallet('player', 1), inventory: emptyInventory() };
    const refused = buyAtVenue(broke, {
      venue: SHOWROOM,
      stock: venueStockLines(SHOWROOM),
      itemId: venueStockLines(SHOWROOM)[0]?.id ?? '',
      count: 1,
      at: AT(11),
      carrying: 0,
    });
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('purchase');
    expect(refused.line).toBeTruthy();
  });

  it('leaves the player exactly as they were when it refuses', () => {
    const before = holdings();
    const refused = buyAtVenue(before, {
      venue: MARKET,
      stock,
      itemId: line.id,
      count: 1,
      at: AT(3),
      carrying: 0,
    });
    expect(refused.ok).toBe(false);
    expect(before.wallet.balanceMinor).toBe(holdings().wallet.balanceMinor);
    expect(before.inventory.items.length).toBe(0);
  });
});

describe('the keeper is a person, not a menu', () => {
  it('gives every venue a keeper with a name, a look and three of each line', () => {
    for (const shop of VENUES) {
      expect(shop.keeper.name.length).toBeGreaterThan(1);
      expect(shop.keeper.look.fur).toMatch(/^#[0-9a-f]{6}$/);
      for (const mood of ['greeting', 'haggle', 'farewell'] as const) {
        expect(shop.keeper.lines[mood].length).toBeGreaterThanOrEqual(3);
        for (const said of shop.keeper.lines[mood]) {
          expect(said.split(/\s+/).length, said).toBeLessThanOrEqual(12);
        }
      }
    }
  });

  it('gives no two venues the same keeper', () => {
    const ids = VENUES.map((shop) => shop.keeper.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('says the same thing on the same minute on every device', () => {
    for (const shop of VENUES) {
      const once = keeperLine(shop.keeper, 'greeting', 9 * 60 + 12);
      const twice = keeperLine(shop.keeper, 'greeting', 9 * 60 + 12);
      expect(once).toBe(twice);
      expect(shop.keeper.lines.greeting).toContain(once);
    }
  });

  it('says something else later in the day', () => {
    const heard = new Set<string>();
    for (let minute = 0; minute < 1440; minute += 7) {
      heard.add(keeperLine(MARKET.keeper, 'greeting', minute));
    }
    expect(heard.size).toBe(MARKET.keeper.lines.greeting.length);
  });
});

describe('the venue price is the price the wallet loses', () => {
  it('charges the corner shop’s markup, not the catalogue price', () => {
    const stock = venueStockLines(CORNER);
    const line = stock[0];
    if (line === undefined) throw new Error('the corner shop is empty');
    const before = holdings();
    const done = buyAtVenue(before, {
      venue: CORNER,
      stock,
      itemId: line.id,
      count: 2,
      at: AT(9),
      carrying: 0,
    });
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    const marked = priceAtVenue(CORNER, line.priceMinor);
    expect(marked).toBeGreaterThan(line.priceMinor);
    expect(done.unitPriceMinor).toBe(marked);
    expect(done.paidMinor).toBe(marked * 2);
    expect(before.wallet.balanceMinor - done.leftMinor).toBe(marked * 2);
  });

  it('charges the market’s discount, so the walk pays for itself', () => {
    const shared = venueStock(CORNER).find((item) => venueStocks(MARKET, item.id));
    if (shared === undefined) throw new Error('nothing is shared');
    const atMarket = buyAtVenue(holdings(), {
      venue: MARKET,
      stock: venueStockLines(MARKET),
      itemId: shared.id,
      count: 1,
      at: AT(9),
      carrying: 0,
    });
    const atCorner = buyAtVenue(holdings(), {
      venue: CORNER,
      stock: venueStockLines(CORNER),
      itemId: shared.id,
      count: 1,
      at: AT(9),
      carrying: 0,
    });
    expect(atMarket.ok && atCorner.ok).toBe(true);
    if (!atMarket.ok || !atCorner.ok) return;
    expect(atMarket.paidMinor).toBeLessThan(atCorner.paidMinor);
  });

  it('totals an order the same way the counter does', () => {
    const stock = venueStockLines(GROCER);
    const line = stock[0];
    if (line === undefined) return;
    expect(orderTotalMinor(GROCER, stock, line.id, 3)).toBe(
      priceAtVenue(GROCER, line.priceMinor) * 3,
    );
    expect(orderTotalMinor(GROCER, stock, 'moon-on-a-stick', 1)).toBe(0);
    expect(orderTotalMinor(GROCER, stock, line.id, 0)).toBe(0);
  });
});

describe('one price at every counter', () => {
  it('the tag, the quote and the receipt agree for every venue and everything it stocks', () => {
    let checked = 0;
    for (const venue of VENUES) {
      const stock = venueStockLines(venue);
      const at = { day: 3, minuteOfDay: venue.hours.opens };
      for (const line of stock) {
        const tag = priceOf(line.id, venue.priceMultiplier);
        expect(tag, `${venue.id} ${line.id}`).toBe(priceAtVenue(venue, line.priceMinor));
        const quote = quoteAtVenue({ venue, stock, itemId: line.id, count: 1, at, carrying: 0 });
        if (!quote.ok) throw new Error(`${venue.id} ${line.id}: ${quote.code}`);
        expect(quote.unitPriceMinor).toBe(tag);
        const done = buyOnce(
          {
            holdings: {
              wallet: openWallet('ada', 100_000_000, at),
              inventory: emptyInventory(),
            },
            receipts: [],
          },
          { id: `tag-${String(checked).padStart(6, '0')}`, itemId: line.id, count: 1 },
          at,
          quote.unitPriceMinor,
        );
        if (!done.ok) throw new Error(`${venue.id} ${line.id}: ${done.reason}`);
        expect(done.receipt.paidMinor).toBe(tag);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(50);
  });
});
