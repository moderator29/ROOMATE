/**
 * Money in ROOMATE.
 *
 * One invented currency, the Coin, so the game reads the same in every
 * country: no dollar, no euro, no naira, and never a real symbol in a string.
 * On screen a Coin is a gold coin icon followed by a number.
 *
 * Amounts are integers in minor units, like pennies, so nothing ever lands
 * on a floating-point remainder. Every amount the player sees goes through
 * `formatCoins`; the exact figure, for a quest condition or a ledger, goes
 * through `formatCoinsFull`.
 */

import { DISPLAY_LOCALE } from './numbers.js';

/** Internal currency code. Carried on the data so a later pack is additive. */
export const COIN_CODE = 'RMC';

/** Minor units in one Coin. */
export const COIN_MINOR = 100;

/** An amount of money, with the code it is in. Always `RMC` today. */
export interface Money {
  readonly amountMinor: number;
  readonly currency: string;
}

/** Whole Coins as minor units. The way tuning files should write a price. */
export function coins(whole: number): number {
  return Math.round(whole * COIN_MINOR);
}

export function money(amountMinor: number, currency: string = COIN_CODE): Money {
  return { amountMinor: Math.round(amountMinor), currency };
}

const GROUPED = new Intl.NumberFormat(DISPLAY_LOCALE, { useGrouping: true });

/** Drops a trailing `.0`, so it reads `2K` and not `2.0K`. */
function short(value: number, suffix: string): string {
  const rounded = Math.round(value * 10) / 10;
  const text = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1);
  return `${text}${suffix}`;
}

/**
 * The compact form the HUD chip uses: whole Coins under a thousand, then
 * `2.5K`, then `1.2M`. The sign is kept, because a balance can go negative.
 */
export function formatCoins(amountMinor: number): string {
  const whole = Math.trunc(Math.round(amountMinor) / COIN_MINOR);
  const sign = whole < 0 ? '-' : '';
  const size = Math.abs(whole);
  if (size >= 1_000_000) return `${sign}${short(size / 1_000_000, 'M')}`;
  if (size >= 1000) return `${sign}${short(size / 1000, 'K')}`;
  return `${sign}${GROUPED.format(size)}`;
}

/** The exact figure, grouped: a transaction list, a quest condition. */
export function formatCoinsFull(amountMinor: number): string {
  const whole = Math.trunc(Math.round(amountMinor) / COIN_MINOR);
  return GROUPED.format(whole);
}
