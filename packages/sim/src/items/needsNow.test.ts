import { describe, expect, it } from 'vitest';
import { KEEPER_LINES, coins, fillsOf, shopShelves, soldLine } from '@roomate/content';
import { needsNow, wouldFill } from './needsNow.js';
import { priceOf } from './price.js';

const STOCK = shopShelves().flatMap((shelf) => shelf.items);
const ids = (hunger: number, purse: number): readonly string[] =>
  needsNow(STOCK, { hunger, coinsMinor: coins(purse) }).items.map((item) => item.id);

describe('the first shelf', () => {
  it('is food he can pay for, best filling first, when he is hungry', () => {
    const shown = needsNow(STOCK, { hunger: 20, coinsMinor: coins(40) });
    expect(shown.hungry).toBe(true);
    const fills = shown.items.map((item) => fillsOf(item.id) ?? 0);
    expect(fills).toEqual([...fills].sort((a, b) => b - a));
    for (const item of shown.items) expect(priceOf(item.id)).toBeLessThanOrEqual(coins(40));
    const best = Math.max(
      ...STOCK.filter((item) => (priceOf(item.id) ?? 0) <= coins(40)).map(
        (i) => fillsOf(i.id) ?? 0,
      ),
    );
    expect(fills[0]).toBe(best);
  });

  it('does not sell him a feast he has no room for: of two that fill him, the cheaper', () => {
    expect(wouldFill('instant-noodles', 95)).toBe(5);
    const [first] = needsNow(STOCK, { hunger: 59, coinsMinor: coins(500) }).items;
    expect(first?.id).toBe('instant-noodles');
  });

  it('is the best value to keep for later when he is fed', () => {
    const shown = needsNow(STOCK, { hunger: 90, coinsMinor: coins(500) });
    expect(shown.hungry).toBe(false);
    const value = shown.items.map((item) => (fillsOf(item.id) ?? 0) / (priceOf(item.id) ?? 1));
    expect(value).toEqual([...value].sort((a, b) => b - a));
  });

  it('is the cheapest food, never an empty shelf, when he can pay for nothing', () => {
    const shown = ids(10, 0);
    expect(shown).toHaveLength(3);
    const prices = shown.map((id) => priceOf(id) ?? 0);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('is the same every time it is asked', () => {
    expect(ids(30, 200)).toEqual(ids(30, 200));
    expect(
      needsNow([...STOCK].reverse(), { hunger: 30, coinsMinor: coins(200) }).items.map((i) => i.id),
    ).toEqual(ids(30, 200));
  });
});

describe('what the keeper says', () => {
  it('is short, and never the same line twice running at the till', () => {
    const lines = Object.values(KEEPER_LINES).flat();
    for (const line of lines) expect(line.split(' ').length, line).toBeLessThanOrEqual(12);
    expect(soldLine(0)).not.toBe(soldLine(1));
    expect(soldLine(3)).toBe(soldLine(0));
  });
});
