/**
 * The purchase path, and the one rule it exists for.
 *
 * The rule is that money and ownership move together or not at all. Most of
 * these tests are about the half that did not happen: a refused purchase has
 * to leave the wallet and the inventory exactly as it found them, because a
 * shop that takes coins and gives nothing is the one bug a player will never
 * forgive, and a shop that gives a thing away for free is the one the founder
 * will find first.
 */

import { describe, expect, it } from 'vitest';
import { buyable, PLACEABLES, SHOP_ITEMS } from '@roomate/content';
import { openWallet, type WalletClock } from '../economy/wallet.js';
import { countOf, emptyInventory, itemsIn, resaleMinor, totalThings } from './owned.js';
import {
  PURCHASE_REFUSAL,
  buyItem,
  firstPlace,
  sellItem,
  sellPriceMinor,
  stacksInBag,
  type Holdings,
} from './purchase.js';

const AT: WalletClock = { day: 3, minuteOfDay: 540 };

/** Rich enough to buy anything in these tests, and a ledger that says so. */
function holdings(balance = 500_000): Holdings {
  return { wallet: openWallet('ada', balance, AT), inventory: emptyInventory() };
}

/** A consumable, a wearable and a placeable, named once. */
const FOOD = 'instant-noodles';
const CAP = 'flat-cap';
const LAMP = 'desk-lamp';

describe('what a bought thing is', () => {
  it('knows the three the shop actually sells', () => {
    expect(buyable(FOOD)?.consumable).toBe(true);
    expect(buyable(CAP)?.wearSlot).toBe('head');
    expect(buyable(LAMP)?.placeable).toBe(true);
  });

  it('reads the wide catalogue as well as the corner shop', () => {
    const sofa = buyable('three-seat-sofa');
    expect(sofa?.name).toBe('Three-seat sofa');
    expect(sofa?.placeable).toBe(true);
  });

  it('sells nothing that does not exist', () => {
    expect(buyable('a-thing-nobody-sells')).toBeUndefined();
  });
});

describe('where a bought thing lands', () => {
  it('puts food in the bag, stacked', () => {
    const food = buyable(FOOD);
    expect(food).toBeDefined();
    if (food === undefined) return;
    expect(firstPlace(food)).toBe('carried');
    expect(stacksInBag(food)).toBe(true);
  });

  it('puts a wearable in the bag, unstacked, so it is not worn by surprise', () => {
    const cap = buyable(CAP);
    expect(cap).toBeDefined();
    if (cap === undefined) return;
    expect(firstPlace(cap)).toBe('carried');
    expect(stacksInBag(cap)).toBe(false);
  });

  it('puts furniture in the flat, but standing nowhere yet', () => {
    const lamp = buyable(LAMP);
    expect(lamp).toBeDefined();
    if (lamp === undefined) return;
    expect(firstPlace(lamp)).toBe('flat');
  });

  it('puts a keepsake in the bag', () => {
    const key = buyable('lucky-key');
    expect(key).toBeDefined();
    if (key === undefined) return;
    expect(firstPlace(key)).toBe('carried');
  });
});

describe('buying something', () => {
  it('takes the coins and writes the line in one call', () => {
    const before = holdings();
    const done = buyItem(before, FOOD, AT);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    const price = buyable(FOOD)?.priceMinor ?? 0;
    expect(done.paidMinor).toBe(price);
    expect(done.holdings.wallet.balanceMinor).toBe(before.wallet.balanceMinor - price);
    expect(done.leftMinor).toBe(done.holdings.wallet.balanceMinor);
    expect(countOf(done.holdings.inventory, FOOD)).toBe(1);
  });

  it('writes the spend into the Trail, with the thing on the line', () => {
    const done = buyItem(holdings(), LAMP, AT);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    const last = done.holdings.wallet.ledger.at(-1);
    expect(last?.kind).toBe('spend');
    expect(last?.note).toBe(buyable(LAMP)?.name);
    expect(last?.day).toBe(AT.day);
    expect(last?.minuteOfDay).toBe(AT.minuteOfDay);
  });

  it('stacks a second tin rather than opening a second row', () => {
    const one = buyItem(holdings(), FOOD, AT);
    expect(one.ok).toBe(true);
    if (!one.ok) return;
    const two = buyItem(one.holdings, FOOD, AT);
    expect(two.ok).toBe(true);
    if (!two.ok) return;
    expect(itemsIn(two.holdings.inventory, 'carried')).toHaveLength(1);
    expect(countOf(two.holdings.inventory, FOOD)).toBe(2);
  });

  it('keeps two lamps apart, because they stand in different corners', () => {
    const one = buyItem(holdings(), LAMP, AT);
    expect(one.ok).toBe(true);
    if (!one.ok) return;
    const two = buyItem(one.holdings, LAMP, AT);
    expect(two.ok).toBe(true);
    if (!two.ok) return;
    expect(itemsIn(two.holdings.inventory, 'flat')).toHaveLength(2);
  });

  it('buys several of a stackable thing as one line', () => {
    const done = buyItem(holdings(), FOOD, AT, 4);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(itemsIn(done.holdings.inventory, 'carried')).toHaveLength(1);
    expect(countOf(done.holdings.inventory, FOOD)).toBe(4);
    expect(done.paidMinor).toBe((buyable(FOOD)?.priceMinor ?? 0) * 4);
  });

  it('buys several lamps as several lines', () => {
    const done = buyItem(holdings(), LAMP, AT, 3);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(itemsIn(done.holdings.inventory, 'flat')).toHaveLength(3);
    expect(totalThings(done.holdings.inventory)).toBe(3);
  });

  it('remembers what was paid, per line', () => {
    const done = buyItem(holdings(), LAMP, AT);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.item.paidMinor).toBe(buyable(LAMP)?.priceMinor);
    expect(done.item.acquiredDay).toBe(AT.day);
  });
});

describe('a venue that charges its own price', () => {
  /*
   * A market sells under the list price and a corner shop over it. The tag on
   * the shelf has to be the amount the wallet loses, so the price one costs
   * can be passed in. It is worked out from venue data on the server and
   * never read off a client message: see the note on `buyItem`.
   */
  it('charges what the venue asks rather than the list price', () => {
    const before = holdings();
    const list = buyable(LAMP)?.priceMinor ?? 0;
    const cheaper = Math.round(list * 0.72);
    const done = buyItem(before, LAMP, AT, 1, cheaper);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.unitPriceMinor).toBe(cheaper);
    expect(done.paidMinor).toBe(cheaper);
    expect(done.item.paidMinor).toBe(cheaper);
    expect(done.holdings.wallet.balanceMinor).toBe(before.wallet.balanceMinor - cheaper);
  });

  it('charges it per thing when several are bought', () => {
    const dearer = 500;
    const done = buyItem(holdings(), FOOD, AT, 3, dearer);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.paidMinor).toBe(1_500);
    expect(done.item.paidMinor).toBe(1_500);
  });

  it('falls back to the list price when no venue price is given', () => {
    const done = buyItem(holdings(), LAMP, AT);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.unitPriceMinor).toBe(buyable(LAMP)?.priceMinor);
  });

  it('REFUSES A PRICE THAT IS NOT A PRICE, AND CHARGES NOTHING', () => {
    for (const price of [0, -100, 12.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const before = holdings();
      const refused = buyItem(before, LAMP, AT, 1, price);
      expect(refused.ok, `${String(price)} was accepted as a price`).toBe(false);
      if (refused.ok) continue;
      expect(refused.reason).toBe(PURCHASE_REFUSAL.notAPrice);
      expect(before.wallet.balanceMinor).toBe(500_000);
      expect(before.inventory.items).toEqual([]);
    }
  });

  it('still refuses a venue price the player cannot afford', () => {
    const before = holdings(100);
    const refused = buyItem(before, FOOD, AT, 1, 5_000);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe(PURCHASE_REFUSAL.short);
    expect(before.wallet.balanceMinor).toBe(100);
  });

  it('pays resale off the catalogue, not off what a venue charged', () => {
    // Otherwise a cheap market plus a resale is a coin printer.
    const bought = buyItem(holdings(), LAMP, AT, 1, 1);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const sold = sellItem(bought.holdings, bought.item.id, AT);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(sold.paidMinor).toBe(resaleMinor(buyable(LAMP)?.priceMinor ?? 0));
  });
});

describe('a purchase that is refused', () => {
  it('LEAVES THE MONEY AND THE THINGS BOTH UNTOUCHED', () => {
    const before = holdings(1);
    const refused = buyItem(before, LAMP, AT);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe(PURCHASE_REFUSAL.short);
    // The wallet is a value, so the only way to prove nothing moved is to
    // prove the value we handed in is the value we still hold.
    expect(before.wallet.balanceMinor).toBe(1);
    expect(before.wallet.ledger).toHaveLength(1);
    expect(before.inventory.items).toEqual([]);
    expect(before.inventory.nextId).toBe(1);
  });

  it('refuses a thing nobody sells, and charges nothing for it', () => {
    const before = holdings();
    const refused = buyItem(before, 'moon-on-a-stick', AT);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe(PURCHASE_REFUSAL.unknown);
    expect(before.wallet.balanceMinor).toBe(500_000);
    expect(before.inventory.items).toEqual([]);
  });

  it('refuses an amount that is not an amount', () => {
    for (const count of [0, -1, 1.5, Number.NaN]) {
      const refused = buyItem(holdings(), FOOD, AT, count);
      expect(refused.ok).toBe(false);
    }
  });

  it('refuses the whole order when the player can afford only some of it', () => {
    const price = buyable(FOOD)?.priceMinor ?? 0;
    const before = holdings(price * 3);
    const refused = buyItem(before, FOOD, AT, 4);
    expect(refused.ok).toBe(false);
    expect(before.inventory.items).toEqual([]);
    expect(before.wallet.balanceMinor).toBe(price * 3);
  });

  it('never leaves a wallet and an inventory out of step over a run of buys', () => {
    // Buy down a thin purse until it refuses, and check the arithmetic holds
    // at every step: spent plus left is always what we started with.
    const start = 400;
    let held = holdings(start);
    let spent = 0;
    for (let i = 0; i < 40; i += 1) {
      const done = buyItem(held, FOOD, AT);
      if (!done.ok) break;
      spent += done.paidMinor;
      held = done.holdings;
      expect(held.wallet.balanceMinor).toBe(start - spent);
    }
    const price = buyable(FOOD)?.priceMinor ?? 1;
    expect(countOf(held.inventory, FOOD)).toBe(Math.floor(start / price));
    expect(held.wallet.balanceMinor).toBeGreaterThanOrEqual(0);
  });
});

describe('selling one back', () => {
  it('pays the resale price through the wallet and takes the thing away', () => {
    const bought = buyItem(holdings(), LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const sold = sellItem(bought.holdings, bought.item.id, AT);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    const price = buyable(LAMP)?.priceMinor ?? 0;
    expect(sold.paidMinor).toBe(resaleMinor(price));
    expect(sold.paidMinor).toBe(sellPriceMinor(LAMP));
    expect(sold.holdings.wallet.balanceMinor).toBe(
      bought.holdings.wallet.balanceMinor + sold.paidMinor,
    );
    expect(sold.holdings.inventory.items).toEqual([]);
    expect(sold.soldOut).toBe(true);
  });

  it('puts a line in the Trail for the coins coming in', () => {
    const bought = buyItem(holdings(), LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const sold = sellItem(bought.holdings, bought.item.id, AT);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    const last = sold.holdings.wallet.ledger.at(-1);
    expect(last?.kind).toBe('earn');
    expect(last?.note).toBe(buyable(LAMP)?.name);
    expect(last?.balanceAfter).toBe(sold.holdings.wallet.balanceMinor);
  });

  it('never pays more second-hand than the thing costs new', () => {
    for (const item of SHOP_ITEMS) {
      expect(sellPriceMinor(item.id)).toBeLessThanOrEqual(item.price);
      expect(sellPriceMinor(item.id)).toBeGreaterThan(0);
    }
  });

  it('takes one off a stack and leaves the rest', () => {
    const bought = buyItem(holdings(), FOOD, AT, 3);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const sold = sellItem(bought.holdings, bought.item.id, AT, 1);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(countOf(sold.holdings.inventory, FOOD)).toBe(2);
    expect(sold.soldOut).toBe(false);
  });

  it('refuses to sell what is not owned, and pays nothing for it', () => {
    const before = holdings(100);
    const refused = sellItem(before, 99, AT);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe(PURCHASE_REFUSAL.notOwned);
    expect(before.wallet.balanceMinor).toBe(100);
  });

  it('refuses to sell more of a stack than there is', () => {
    const bought = buyItem(holdings(), FOOD, AT, 2);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const refused = sellItem(bought.holdings, bought.item.id, AT, 5);
    expect(refused.ok).toBe(false);
    expect(countOf(bought.holdings.inventory, FOOD)).toBe(2);
  });
});

describe('the whole loop', () => {
  it('buy, own, sell, and the coins add up', () => {
    const start = 500_000;
    const before = holdings(start);
    const bought = buyItem(before, 'two-seat-sofa', AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const sold = sellItem(bought.holdings, bought.item.id, AT);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    // A round trip costs the player the shop's margin, and nothing is lost
    // or invented on the way.
    const price = buyable('two-seat-sofa')?.priceMinor ?? 0;
    expect(sold.holdings.wallet.balanceMinor).toBe(start - price + resaleMinor(price));
    expect(totalThings(sold.holdings.inventory)).toBe(0);
  });

  it('can buy every placeable thing in the game', () => {
    for (const def of PLACEABLES) {
      const done = buyItem(holdings(), def.itemId, AT);
      expect(done.ok, `${def.itemId} cannot be bought`).toBe(true);
      if (!done.ok) continue;
      expect(done.place).toBe('flat');
    }
  });
});
