/**
 * The household the room keeps: the rent jar, how clean the flat is, and the
 * bonus for a day that ended clean.
 *
 * The numbers themselves are in the room's state (`state.household`), where
 * everybody in the flat reads the same ones. This file is the one message:
 * what a player is told when a sim day ends. `docs/team/backend-contract.md`,
 * section 3b, is the readable version.
 */

import { z } from 'zod';

/**
 * Sent to each player in a flat when the room's sim day ends.
 *
 * `clean` is the room's verdict on the day: the flat did not end it grimy.
 * `paid` says whether the server put the day bonus in this player's purse.
 * It is false when the day was not clean, when this server leaves the bonus
 * to the device, when the player was not in the flat for enough of the day,
 * and when their purse has already had a bonus today.
 */
export const dayDoneSchema = z.object({
  /** The sim day that ended, on the room's calendar. */
  day: z.number().int().positive(),
  clean: z.boolean(),
  paid: z.boolean(),
  amountMinor: z.number().int().nonnegative(),
});
export type DayDone = z.infer<typeof dayDoneSchema>;

/** Message names for the above. */
export const HOUSEHOLD_MESSAGE = {
  dayDone: 'dayDone',
} as const;
