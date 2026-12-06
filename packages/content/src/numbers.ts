/**
 * Numbers on screen.
 *
 * A number written by hand — `${value}%`, `${a} / ${b}` — is a sentence in
 * English dressed as arithmetic: other languages put the sign elsewhere,
 * group thousands differently and use a different decimal mark. Everything
 * a player reads goes through `Intl` here, so the day we ship a second
 * language there is one line to change rather than forty.
 *
 * That line is `DISPLAY_LOCALE`. It is fixed to English today because
 * English is the only copy we ship and because a locale that changes with
 * the device would make every screenshot test a coin toss.
 */

/** The one locale every formatter uses, until the copy table has a second. */
export const DISPLAY_LOCALE = 'en';

const NUMBER = new Intl.NumberFormat(DISPLAY_LOCALE);
const PERCENT = new Intl.NumberFormat(DISPLAY_LOCALE, {
  style: 'percent',
  maximumFractionDigits: 0,
});

/** A plain count, grouped: `1,200`. */
export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

const LIST = new Intl.ListFormat(DISPLAY_LOCALE, { style: 'long', type: 'conjunction' });

/**
 * Several things in one phrase: `Energy and Sanity`. Joining with a comma
 * by hand is an English habit — the last separator is a word in most
 * languages, and not always the same word.
 */
export function formatList(items: readonly string[]): string {
  return LIST.format(items);
}

/** A share of 100, as the player reads it: `72%`. */
export function formatPercent(outOfHundred: number): string {
  return PERCENT.format(outOfHundred / 100);
}
