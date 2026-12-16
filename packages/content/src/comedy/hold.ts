/**
 * The flat as a bit reads it, where nobody is drawing it: the dials for the
 * household the game server holds (`packages/sim/src/comedy/hold.ts`).
 *
 * The solo game reads its own flat (the roommates' real needs, the real
 * household). Online, the server keeps the same household with the same
 * rules and these routines for the flatmates nobody is playing: they sleep in
 * their own sleeping band, eat at the start of their meal bands, and tidy in
 * their tidy bands.
 */

import type { LarderPlaceId } from '../larder/places.js';
import type { WeatherId } from '../city/crowd.js';
import type { FlatFitting } from './types.js';

export const FLAT_HOLD = {
  /** What is in the kitchen on move-in day: the food a bit can be about. */
  starterStock: [
    { itemId: 'fresh-milk', count: 1, place: 'chiller' },
    { itemId: 'eggs-dozen', count: 1, place: 'chiller' },
    { itemId: 'block-cheese', count: 1, place: 'chiller' },
    { itemId: 'meat-pie', count: 2, place: 'chiller' },
    { itemId: 'sliced-bread', count: 1, place: 'shelf' },
  ] as const satisfies readonly {
    readonly itemId: string;
    readonly count: number;
    readonly place: LarderPlaceId;
  }[],
  /** Last night's leftovers: what a "last slice" bit is about. */
  leftoverItemIds: ['meat-pie'],
  /** The milk a "milk in the fridge" bit is about. */
  milkItemId: 'fresh-milk',
  /** A band whose sleep pull is at least this is a flatmate's night. */
  sleepBias: 1.5,
  /** Energy a sleeping flatmate gets back per sim hour, before the hour's own decay. */
  sleepEnergyPerHour: 12,
  /** A band whose eat pull is at least this starts with a meal. */
  mealBias: 1.3,
  /** A meal fills hunger up to this. */
  mealFillsTo: 95,
  /** A band whose tidy pull is at least this is spent partly tidying. */
  tidyBias: 1.2,
  /** Cleanliness one tidying flatmate puts back per sim hour. */
  tidyPerHour: 2.5,
  /** Occupant-hours of living that fill the bin: about two days for a full flat. */
  binFullAfterHours: 200,
  /** The bin goes out on the morning of this day of the week (day modulo seven). */
  binDay: 1,
  /** The hour the bin goes out on bin day. */
  binHour: 7,
  /** The interaction that takes the bins out by hand, any day: it empties the bin too. */
  binsOutInteraction: 'bins-out',
  /** Hours that count as cold out, wrapping past midnight. */
  coldHours: { from: 22, to: 7 },
  /** Skies that count as cold out all day. */
  coldWeathers: ['rain', 'sleet'] as const satisfies readonly WeatherId[],
} as const;

/** What a purchase fits to the flat, by catalogue id. */
export const FITTING_OF_BUY: Readonly<Record<string, FlatFitting>> = {
  'fridge-lock': 'fridge-lock',
};
