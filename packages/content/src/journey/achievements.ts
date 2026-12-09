/**
 * The ten the Your Journey card counts.
 *
 * The board reads "Achievements — 2 / 10", and ten is the right number for a
 * card you glance at: twenty-two Mileposts is a screen of its own, which the
 * Den already has. So the card counts a named ten, drawn from the Mileposts
 * themselves rather than written again here — one list of achievements in
 * the game, one set of counters behind them, and no second copy to drift.
 *
 * All ten read a counter something in the game actually moves, and all ten
 * are reachable inside a thirty-day lease. `achievements.test.ts` holds both
 * of those promises to the Milepost table.
 */

/** Milepost ids, in the order the card would fill them. */
export const JOURNEY_ACHIEVEMENT_IDS: readonly string[] = [
  'first-day',
  'first-chore',
  'first-coin',
  'first-rent',
  'first-stash',
  'ten-chores',
  'week-one',
  'first-send',
  'furnished',
  'level-five',
];

/** The denominator on the card. Ten, and the test says so. */
export const JOURNEY_ACHIEVEMENT_COUNT = JOURNEY_ACHIEVEMENT_IDS.length;
