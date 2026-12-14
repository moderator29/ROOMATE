/**
 * Ordering at a brand's counter: the tuning and the words.
 *
 * Every food and drink brand in the bible sells its own menu over its own
 * counter (`brands/*.ts` `menu`). The rule that takes the money is
 * `orderAtCounter` in the sim; the room that runs it is the server's. Only
 * the numbers and the lines a player reads live here.
 */

import type { CounterRefusal } from '@roomate/shared';

export const COUNTER_ORDER = {
  /** The most of one line in one order: a round for the table, not a crate. */
  maxCount: 6,
  /** Receipts a till remembers per player, for a repeat tap and the bag. */
  receiptsKept: 24,
} as const;

/** The line a player reads for each refusal. Twelve words or fewer. */
export const COUNTER_LINES: Readonly<Record<CounterRefusal, string>> = {
  unknown: 'Nobody here by that name.',
  'not-on-menu': 'Not on the board. Point at something that is.',
  closed: 'Shutters are down. Back in opening hours.',
  count: 'One to six of anything. The kitchen has limits.',
  short: 'Not enough coins in the jar.',
};
