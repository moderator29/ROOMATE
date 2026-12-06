/**
 * Mileposts: what the player has already done, in the order they did it.
 *
 * Tuning, so it lives here and not in `packages/sim`. Each one names a
 * counter and the value that passes it; `road()` in the sim matches them up
 * against the player's own numbers. Adding a milestone is adding a line.
 *
 * They are written as things that happened, not as tasks: "Paid rent without
 * being reminded", not "Pay rent". A milepost is a memory.
 */

import { coins } from '../money.js';

/** Every counter a milepost may read. The sim fills these in. */
export const MILEPOST_METRICS = [
  'daysSurvived',
  'choresDone',
  'rentPaid',
  'coinsEarned',
  'stashMinor',
  'itemsOwned',
  'friendsMade',
  'coinsSent',
  'papersHeld',
  'placesVisited',
  'level',
] as const;

export type MilepostMetric = (typeof MILEPOST_METRICS)[number];

export interface MilepostDef {
  readonly id: string;
  /** Six words at most. Past tense, always. */
  readonly label: string;
  /**
   * The counter that decides it, from `MILEPOST_METRICS`.
   *
   * Typed, not a loose string: a typo'd counter reads nought for ever, and
   * the Milepost sits unpassed with nothing to explain why.
   */
  readonly metric: MilepostMetric;
  /** The value of that counter at which it is passed. */
  readonly at: number;
}


export const MILEPOSTS: readonly MilepostDef[] = [
  { id: 'first-day', label: 'Moved in', metric: 'daysSurvived', at: 1 },
  { id: 'first-chore', label: 'Did one thing about the mess', metric: 'choresDone', at: 1 },
  { id: 'first-coin', label: 'Earned your first coins', metric: 'coinsEarned', at: coins(1) },
  { id: 'first-rent', label: 'Paid rent on time', metric: 'rentPaid', at: 1 },
  { id: 'week-one', label: 'Lasted a week', metric: 'daysSurvived', at: 7 },
  { id: 'ten-chores', label: 'Ten chores deep', metric: 'choresDone', at: 10 },
  { id: 'first-friend', label: 'Made a friend in the block', metric: 'friendsMade', at: 1 },
  { id: 'first-send', label: 'Sent coins to somebody', metric: 'coinsSent', at: coins(1) },
  { id: 'first-stash', label: 'Put something by', metric: 'stashMinor', at: coins(100) },
  { id: 'furnished', label: 'Owned twenty things', metric: 'itemsOwned', at: 20 },
  { id: 'papers-two', label: 'Collected your second paper', metric: 'papersHeld', at: 2 },
  { id: 'out-of-the-flat', label: 'Went somewhere else', metric: 'placesVisited', at: 2 },
  { id: 'month-one', label: 'Lasted a month', metric: 'daysSurvived', at: 30 },
  { id: 'rent-four', label: 'Paid rent four times over', metric: 'rentPaid', at: 4 },
  { id: 'stash-thousand', label: 'A thousand put by', metric: 'stashMinor', at: coins(1_000) },
  { id: 'level-five', label: 'Reached the fifth level', metric: 'level', at: 5 },
  { id: 'fifty-chores', label: 'Fifty chores. Fifty.', metric: 'choresDone', at: 50 },
  { id: 'known-face', label: 'Known by five neighbours', metric: 'friendsMade', at: 5 },
  { id: 'collector', label: 'Owned a hundred things', metric: 'itemsOwned', at: 100 },
  { id: 'well-travelled', label: 'Seen five places', metric: 'placesVisited', at: 5 },
  { id: 'level-ten', label: 'Reached the tenth level', metric: 'level', at: 10 },
  { id: 'season', label: 'Lasted a hundred days', metric: 'daysSurvived', at: 100 },
];

export function milepost(id: string): MilepostDef | undefined {
  return MILEPOSTS.find((stop) => stop.id === id);
}
