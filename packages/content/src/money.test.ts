// guard: this file names forbidden words in order to forbid them.
import { describe, expect, it } from 'vitest';
import { COIN_CODE, COIN_MINOR, coins, formatCoins, formatCoinsFull, money } from './money.js';

describe('coins', () => {
  it('writes whole Coins as integer minor units', () => {
    expect(coins(12)).toBe(12 * COIN_MINOR);
    expect(Number.isInteger(coins(0.5))).toBe(true);
  });

  it('carries the currency code on the data', () => {
    expect(money(coins(5))).toEqual({ amountMinor: 500, currency: COIN_CODE });
    expect(money(coins(5), 'XTS').currency).toBe('XTS');
  });

  it('shows the whole number under a thousand', () => {
    expect(formatCoins(coins(0))).toBe('0');
    expect(formatCoins(coins(42))).toBe('42');
    expect(formatCoins(coins(999))).toBe('999');
  });

  it('switches to K at a thousand and M at a million', () => {
    expect(formatCoins(coins(1000))).toBe('1K');
    expect(formatCoins(coins(2500))).toBe('2.5K');
    expect(formatCoins(coins(999_999))).toBe('1000K');
    expect(formatCoins(coins(1_000_000))).toBe('1M');
    expect(formatCoins(coins(1_250_000))).toBe('1.3M');
  });

  it('drops a trailing zero decimal', () => {
    expect(formatCoins(coins(2000))).toBe('2K');
    expect(formatCoins(coins(3_000_000))).toBe('3M');
  });

  it('keeps the sign on a negative balance', () => {
    expect(formatCoins(coins(-40))).toBe('-40');
    expect(formatCoins(coins(-2500))).toBe('-2.5K');
  });

  it('never renders a real currency symbol', () => {
    for (const amount of [0, 5, 1000, 25_000, 1_000_000, -75]) {
      expect(formatCoins(coins(amount))).not.toMatch(/[$€£₦¥]/);
      expect(formatCoinsFull(coins(amount))).not.toMatch(/[$€£₦¥]/);
    }
  });

  it('gives the exact figure where a condition needs one', () => {
    expect(formatCoinsFull(coins(2500))).toBe('2,500');
    expect(formatCoinsFull(coins(1_000_000))).toBe('1,000,000');
  });

  it('ignores sub-Coin dust rather than rounding a balance up', () => {
    expect(formatCoins(coins(12) + 99)).toBe('12');
    expect(formatCoinsFull(coins(12) + 99)).toBe('12');
  });
});
