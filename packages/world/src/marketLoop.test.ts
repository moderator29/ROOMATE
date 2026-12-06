/**
 * The loop, end to end, in the simulation's own terms.
 *
 * The directive's acceptance test is: leave the flat, cross the
 * neighbourhood, buy food, **the wallet updates**, carry it home, use it.
 * This is that journey with the walking taken out: one household purse, one
 * item catalogue, one set of needs, and a market that spends from the purse
 * the rent comes out of rather than from a second wallet of its own.
 *
 * If this test ever needs a second balance to pass, the market has grown one
 * and it is wrong.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW_MARKET, TRAVEL_MODES, getShopItem } from '@roomate/content';
import { createHousehold, createNeeds, useItem } from '@roomate/sim';
import { priceAt, purchase, stallSelling } from './market.js';
import { travelOptions } from './travel.js';

describe('walk in, buy, carry it home, use it', () => {
  it('spends the household purse and nothing else', () => {
    const household = createHousehold();
    const needs = createNeeds({ hunger: 40 });
    const noodles = getShopItem('instant-noodles');
    const stall = stallSelling(MARKET_ROW_MARKET, 'instant-noodles');
    if (noodles === undefined || stall === null) throw new Error('no noodles');

    // The walk there is free and costs minutes; the cab is the other choice.
    const options = travelOptions(320, TRAVEL_MODES);
    const walk = options.find((option) => option.mode.id === 'walk');
    expect(walk?.coins).toBe(0);
    expect(walk?.minutes).toBeGreaterThan(3);

    // Browse: the stall's price is the shop's, marked down for the walk.
    const price = priceAt(MARKET_ROW_MARKET, stall, noodles.price);
    expect(price).toBeLessThan(noodles.price);

    // Buy.
    const bought = purchase(MARKET_ROW_MARKET, {
      stallId: stall.id,
      itemId: 'instant-noodles',
      quantity: 2,
      balance: household.balance,
      basePrice: noodles.price,
      carrying: 0,
    });
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;

    // The wallet updates: the same balance the rent comes out of.
    const after = { ...household, balance: household.balance + bought.coinDelta };
    expect(after.balance).toBe(household.balance - price * 2);
    expect(after.balance).toBeGreaterThan(0);

    // Carry it home and use it.
    const used = useItem(needs, { 'instant-noodles': bought.quantity }, bought.itemId);
    expect(used.ok).toBe(true);
    if (!used.ok) return;
    expect(used.effects.needs.hunger).toBeGreaterThan(needs.hunger);
    expect(used.effects.line.length).toBeGreaterThan(0);
  });

  it('cannot buy a week of food on one week of rent money', () => {
    const household = createHousehold();
    const result = purchase(MARKET_ROW_MARKET, {
      stallId: 'stall-secondhand',
      itemId: 'tool-box',
      quantity: 8,
      balance: household.balance,
      basePrice: getShopItem('tool-box')?.price ?? 0,
      carrying: 0,
    });
    expect(result).toEqual({ ok: false, reason: 'not-enough-coins' });
  });
});
