/**
 * Aspirations: the one long thing a raccoon is trying to become.
 *
 * The founder's board puts it on the Your Journey card, under a cup, in the
 * raccoon's own words: "Become a Successful Raccoon". It is the sentence a
 * thirty-day lease is spent answering, and it is the difference between a
 * run with a score and a run with a point.
 *
 * An aspiration holds no state. It is a handful of steps over the counters
 * the save already keeps, so its progress cannot disagree with the Mileposts
 * beside it: both are read off `milepostCounters`, and neither counts
 * anything of its own. Tuning, so the numbers live here.
 *
 * Only metrics something in the game actually counts are used. A step whose
 * number can never move is a progress bar telling a lie, and the Den made
 * that bargain already: see `screens/den/counters.ts`.
 */

import { coins } from '../money.js';
import type { MilepostMetric } from '../profile/mileposts.js';

/** One rung of an aspiration. Same shape as a Milepost, on purpose. */
export interface AspirationStepDef {
  readonly id: string;
  /** Six words at most. What the raccoon has to have done. */
  readonly label: string;
  readonly metric: MilepostMetric;
  /** The value of that counter at which the step is passed. */
  readonly at: number;
}

export interface AspirationDef {
  readonly id: string;
  /** What the card says, in title case: `Become a Successful Raccoon`. */
  readonly label: string;
  /** One line under it. Twelve words or fewer. */
  readonly line: string;
  /** Three or more rungs, in the order they are meant to fall. */
  readonly steps: readonly [AspirationStepDef, AspirationStepDef, ...AspirationStepDef[]];
}

export const ASPIRATIONS: readonly AspirationDef[] = [
  {
    id: 'successful-raccoon',
    label: 'Become a Successful Raccoon',
    line: 'Rent paid, coins put by, nobody shouting.',
    steps: [
      { id: 'rent-once', label: 'Paid rent once', metric: 'rentPaid', at: 1 },
      { id: 'earned', label: 'Earned two thousand', metric: 'coinsEarned', at: coins(2_000) },
      { id: 'put-by', label: 'A thousand in the stash', metric: 'stashMinor', at: coins(1_000) },
      { id: 'rent-four', label: 'Paid rent four times', metric: 'rentPaid', at: 4 },
      { id: 'lasted', label: 'Lasted the whole lease', metric: 'daysSurvived', at: 30 },
    ],
  },
  {
    id: 'house-proud',
    label: 'Run a Flat Worth Living In',
    line: 'Somebody has to. It is going to be you.',
    steps: [
      { id: 'first-chore', label: 'Did one chore', metric: 'choresDone', at: 1 },
      { id: 'ten-chores', label: 'Did ten chores', metric: 'choresDone', at: 10 },
      { id: 'furnished', label: 'Owned thirty things', metric: 'itemsOwned', at: 30 },
      { id: 'fifty-chores', label: 'Did fifty chores', metric: 'choresDone', at: 50 },
    ],
  },
  {
    id: 'quiet-fortune',
    label: 'Get Out of the Trenches',
    line: 'Leave richer than the day you moved in.',
    steps: [
      { id: 'first-coin', label: 'Earned your first coins', metric: 'coinsEarned', at: coins(1) },
      { id: 'level-five', label: 'Reached the fifth level', metric: 'level', at: 5 },
      { id: 'stash-two', label: 'Two thousand put by', metric: 'stashMinor', at: coins(2_000) },
      { id: 'level-ten', label: 'Reached the tenth level', metric: 'level', at: 10 },
    ],
  },
];

/** The one a raccoon starts with, before they have chosen another. */
export const DEFAULT_ASPIRATION_ID = 'successful-raccoon';

export function aspiration(id: string): AspirationDef | undefined {
  return ASPIRATIONS.find((def) => def.id === id);
}
