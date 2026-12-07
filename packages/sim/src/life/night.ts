/**
 * What a night out costs, worked out before anybody commits to it.
 *
 * The founder's rule for a chosen Spell: it states its price first. So the
 * screen never shows a "Go out" button without this figure on it, and the
 * figure is built from `LIFE.night` rather than typed anywhere — the door
 * for every head going, a round for everybody who came, and one ride home
 * between them.
 *
 * Integer minor units throughout. No rate travels on a client message: the
 * client says how many roommates are coming, and the price is worked out
 * here from the tuning.
 */

import { LIFE } from '@roomate/content';

/** One line of the quote, so the screen can show the arithmetic. */
export interface NightLine {
  readonly id: 'door' | 'round' | 'ride';
  readonly amountMinor: number;
}

export interface NightQuote {
  /** Roommates coming, after clamping to what the night allows. */
  readonly guests: number;
  readonly lines: readonly NightLine[];
  readonly totalMinor: number;
}

/**
 * The price of tonight.
 *
 * Alone it comes to 100 Coins; with one roommate 175; with both 250. Rent
 * is 1,200 a week and a worked week brings in about 1,845, so the biggest
 * night in the game is a little over a third of what is left after rent.
 */
export function quoteNight(guests: number): NightQuote {
  const coming = Math.max(0, Math.min(LIFE.night.maxCompany, Math.trunc(guests)));
  const heads = coming + 1;
  const lines: readonly NightLine[] = [
    { id: 'door', amountMinor: LIFE.night.door * heads },
    { id: 'round', amountMinor: LIFE.night.round * heads },
    { id: 'ride', amountMinor: LIFE.night.rideHome },
  ];
  return {
    guests: coming,
    lines,
    totalMinor: lines.reduce((sum, line) => sum + line.amountMinor, 0),
  };
}

/** Whether the jar covers tonight. The only gate on going out. */
export function canAffordNight(quote: NightQuote, purseMinor: number): boolean {
  return purseMinor >= quote.totalMinor;
}

/** Bond earned by taking somebody out with you, per guest. */
export function bondForNight(quote: NightQuote): number {
  return quote.guests * LIFE.night.bondPerGuest;
}
