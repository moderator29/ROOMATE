/**
 * Lights Out: the card a player reads before bed.
 *
 * At the end of a sim day the game stops and says what the day was. It is a
 * small thing that does a large amount of work: it makes a day feel like a
 * unit, it tells the player what their money did without them opening the
 * wallet, and it is the one moment where a nudge about rent lands.
 *
 * This file decides what the card says. It does not write it: each line is a
 * code and its numbers, and `packages/content` turns those into words, so the
 * same wrap can be read in any language and money keeps its one formatter.
 */

import { biggestSpend, ledgerForDay, totals, type Totals } from '../economy/history.js';
import type { Txn } from '../economy/wallet.js';
import { RENT_WARNING_DAYS } from '@roomate/content';
import { levelBar, type Nights, type Progress } from './progress.js';

/** How the day went, in one word. The card's colour comes from this. */
export type DayMood = 'good' | 'steady' | 'tight';

/** What a line of the card is about. Content owns the wording. */
export type WrapLine =
  | { readonly kind: 'earned'; readonly amountMinor: number }
  | { readonly kind: 'spent'; readonly amountMinor: number }
  | { readonly kind: 'saved'; readonly amountMinor: number }
  | { readonly kind: 'overspent'; readonly amountMinor: number }
  | { readonly kind: 'biggest'; readonly amountMinor: number; readonly note: string }
  | { readonly kind: 'chores'; readonly count: number }
  | { readonly kind: 'friends'; readonly count: number }
  | { readonly kind: 'nights'; readonly days: number }
  | { readonly kind: 'level'; readonly level: number }
  | { readonly kind: 'rent-near'; readonly days: number; readonly amountMinor: number }
  | { readonly kind: 'rent-today'; readonly amountMinor: number }
  | { readonly kind: 'rent-short'; readonly amountMinor: number };

/** What happened today, gathered by whoever owns the day. */
export interface DayFacts {
  readonly day: number;
  readonly ledger: readonly Txn[];
  readonly balanceMinor: number;
  readonly choresDone: number;
  /** Roommates or players spoken to today. */
  readonly friendsSeen: number;
  readonly xpGained: number;
  readonly progress: Progress;
  /** True when a level was crossed today, from `addXp`'s own answer. */
  readonly levelledUp?: boolean;
  readonly nights: Nights;
  /** The next rent, and how many days until it is taken. */
  readonly rentMinor: number;
  readonly rentInDays: number;
}

export interface DayWrap {
  readonly day: number;
  readonly mood: DayMood;
  readonly money: Totals;
  /** The order they appear on the card, best news first. */
  readonly lines: readonly WrapLine[];
}

/**
 * Sum up a day.
 *
 * The order of the lines is the point: what the player did comes before what
 * it cost, and the rent warning comes last so it is the thought they go to
 * sleep on rather than the first thing they see.
 */
export function wrapDay(facts: DayFacts): DayWrap {
  const today = ledgerForDay(facts.ledger, facts.day);
  const money = totals(today);
  const lines: WrapLine[] = [];

  if (facts.choresDone > 0) lines.push({ kind: 'chores', count: facts.choresDone });
  if (facts.friendsSeen > 0) lines.push({ kind: 'friends', count: facts.friendsSeen });
  if (money.inMinor > 0) lines.push({ kind: 'earned', amountMinor: money.inMinor });
  if (money.outMinor > 0) lines.push({ kind: 'spent', amountMinor: money.outMinor });

  if (money.netMinor > 0) lines.push({ kind: 'saved', amountMinor: money.netMinor });
  else if (money.netMinor < 0) lines.push({ kind: 'overspent', amountMinor: -money.netMinor });

  // The dearest thing of the day is worth a line even when nobody wrote a
  // note for it: the amount is the interesting half.
  const worst = biggestSpend(today);
  if (worst !== undefined) {
    lines.push({ kind: 'biggest', amountMinor: worst.amountMinor, note: worst.note });
  }

  // Only on the day a level is actually crossed. `shownLevel` is bumped by
  // `addXp` when it celebrates, so comparing it to the level the experience
  // now buys says whether today was that day.
  const level = levelBar(facts.progress.xp).level;
  if (facts.levelledUp === true) lines.push({ kind: 'level', level });
  if (facts.nights.count > 1) lines.push({ kind: 'nights', days: facts.nights.count });

  if (facts.rentInDays <= RENT_WARNING_DAYS && facts.rentMinor > 0) {
    if (facts.balanceMinor < facts.rentMinor) {
      lines.push({ kind: 'rent-short', amountMinor: facts.rentMinor - facts.balanceMinor });
    } else if (facts.rentInDays <= 0) {
      // Rent today, or rent already overdue. "Rent in 0 days" and "Rent in
      // -3 days" were both reachable, on the one card read every night.
      lines.push({ kind: 'rent-today', amountMinor: facts.rentMinor });
    } else {
      lines.push({ kind: 'rent-near', days: facts.rentInDays, amountMinor: facts.rentMinor });
    }
  }

  return { day: facts.day, mood: moodOf(facts, money), money, lines };
}

/**
 * The day in one word.
 *
 * Short rent beats everything: a profitable day that still cannot pay the
 * rent is not a good day, and a card that calls it one is lying to the
 * player about the only number that can end their game.
 */
function moodOf(facts: DayFacts, money: Totals): DayMood {
  const rentClose = facts.rentInDays <= RENT_WARNING_DAYS && facts.rentMinor > 0;
  if (rentClose && facts.balanceMinor < facts.rentMinor) return 'tight';
  if (money.netMinor > 0 && facts.choresDone > 0) return 'good';
  if (money.netMinor < 0) return 'tight';
  return 'steady';
}
