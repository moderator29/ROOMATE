/**
 * The words on the Lights Out card.
 *
 * `packages/sim/src/profile/wrap.ts` decides what the card says; this says it.
 * The split is the usual one: the sim may not hold copy, and content may not
 * hold rules. Each entry takes the numbers the sim measured and returns one
 * line, under twelve words, in the game's voice.
 *
 * Money goes through `formatCoins` like everywhere else, so the card cannot
 * be the one screen that prints a number its own way.
 */

import { formatCoins } from '../money.js';

/** The kinds of line the sim can produce. Mirrors `WrapLine` in the sim. */
export const LIGHTS_OUT_KINDS = [
  'earned',
  'spent',
  'saved',
  'overspent',
  'biggest',
  'chores',
  'friends',
  'nights',
  'level',
  'rent-near',
  'rent-today',
  'rent-short',
] as const;

export type LightsOutKind = (typeof LIGHTS_OUT_KINDS)[number];

/** What a line of the card needs to be written. */
export interface LightsOutFacts {
  readonly amountMinor?: number;
  readonly count?: number;
  readonly days?: number;
  readonly level?: number;
  readonly note?: string;
}

const PLAIN: Readonly<Record<LightsOutKind, (facts: LightsOutFacts) => string>> = {
  earned: (f) => `Earned ${formatCoins(f.amountMinor ?? 0)}.`,
  spent: (f) => `Spent ${formatCoins(f.amountMinor ?? 0)}.`,
  saved: (f) => `Ahead by ${formatCoins(f.amountMinor ?? 0)}. Keep it there.`,
  overspent: (f) => `Down ${formatCoins(f.amountMinor ?? 0)}. Tomorrow is a work day.`,
  biggest: (f) =>
    f.note === undefined || f.note === ''
      ? `The dearest thing today cost ${formatCoins(f.amountMinor ?? 0)}.`
      : `${f.note}, at ${formatCoins(f.amountMinor ?? 0)}, was the day's dearest.`,
  chores: (f) => (f.count === 1 ? 'One chore done. It counts.' : `${f.count ?? 0} chores done.`),
  friends: (f) =>
    f.count === 1 ? 'Spoke to one of the others.' : `Spoke to ${f.count ?? 0} of the others.`,
  nights: (f) => `Night ${f.days ?? 0} in the flat.`,
  level: (f) => `Level ${f.level ?? 1}.`,
  'rent-near': (f) =>
    f.days === 1
      ? `Rent tomorrow: ${formatCoins(f.amountMinor ?? 0)}. You have it.`
      : `Rent in ${f.days ?? 0} days: ${formatCoins(f.amountMinor ?? 0)}. You have it.`,
  'rent-today': (f) => `Rent today: ${formatCoins(f.amountMinor ?? 0)}. You have it.`,
  'rent-short': (f) => `Rent is close and you are ${formatCoins(f.amountMinor ?? 0)} short.`,
};

/** One line of the card. */
export function lightsOutLine(kind: LightsOutKind, facts: LightsOutFacts = {}): string {
  return PLAIN[kind](facts);
}

/** The heading, by how the day went. */
export const LIGHTS_OUT_TITLE: Readonly<Record<'good' | 'steady' | 'tight', string>> = {
  good: 'A good day.',
  steady: 'A day like most.',
  tight: 'A tight one.',
};

/** The line under the heading, by the same. */
export const LIGHTS_OUT_NOTE: Readonly<Record<'good' | 'steady' | 'tight', string>> = {
  good: 'Lamps off. The flat is quiet.',
  steady: 'Nothing broke. That is something.',
  tight: 'Sleep on it. The morning is cheaper.',
};
