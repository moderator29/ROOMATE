/**
 * What a hungry raccoon should be shown first.
 *
 * The first shelf of the shop is the food that does him most good for the
 * coins he has. Hungry, that is what fills most of the room in his belly,
 * and of two that fill it equally, the cheaper. Fed, it is what fills most
 * for each coin, to keep for later. When the purse covers nothing, it is
 * the cheapest food there is, so he can see how far off he is.
 */

import { SHOP_COUNTER, fillsOf, type Buyable } from '@roomate/content';
import { priceOf } from './price.js';

export interface Hungry {
  /** 0 to 100, and 100 is full. */
  readonly hunger: number;
  readonly coinsMinor: number;
}

export interface NeedsNow {
  readonly hungry: boolean;
  readonly items: readonly Buyable[];
}

/** How much of what a food gives he has room for. */
export function wouldFill(itemId: string, hunger: number): number {
  return Math.min(fillsOf(itemId) ?? 0, Math.max(0, 100 - hunger));
}

export function needsNow(
  stock: readonly Buyable[],
  him: Hungry,
  many: number = SHOP_COUNTER.firstShelf,
): NeedsNow {
  const hungry = him.hunger < SHOP_COUNTER.hungryBelow;
  const foods = stock.flatMap((item) => {
    const fills = fillsOf(item.id);
    return fills === undefined ? [] : [{ item, fills, price: priceOf(item.id) ?? item.priceMinor }];
  });
  const cheapest = (a: { price: number; item: Buyable }, b: { price: number; item: Buyable }) =>
    a.price - b.price || a.item.id.localeCompare(b.item.id);
  const affordable = foods.filter((food) => food.price <= him.coinsMinor);
  const best = [...affordable].sort((a, b) =>
    hungry
      ? wouldFill(b.item.id, him.hunger) - wouldFill(a.item.id, him.hunger) || cheapest(a, b)
      : b.fills / b.price - a.fills / a.price || cheapest(a, b),
  );
  const beyond = foods.filter((food) => food.price > him.coinsMinor).sort(cheapest);
  return { hungry, items: [...best, ...beyond].slice(0, many).map((food) => food.item) };
}
