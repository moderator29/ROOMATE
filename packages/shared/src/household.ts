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
import { purseIntentIdSchema, purseRefusalSchema } from './purse.js';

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

/**
 * Put Coin from the player's own purse into the flat's rent jar.
 *
 * `intentId` is made once per press and reused on every retry of it, like
 * every purse intent: the same press never pays twice. Only the amount is
 * the client's to say; whose purse and which jar are the connection's.
 */
export const jarPayIntentSchema = z
  .object({
    intentId: purseIntentIdSchema,
    amountMinor: z.number().int().positive().max(100_000_000),
  })
  .strict();
export type JarPayIntent = z.infer<typeof jarPayIntentSchema>;

/**
 * The asker's answer to `jarPay`. Everybody reads the new jar from
 * `state.household`; the asker's `purse` message follows with the line.
 *
 * Refusals are the purse's own codes: `short` (not that much in the purse),
 * `invalid` (an amount outside what one payment may be), `mismatch` (that
 * intent id was used for something else), and `not-open` (this flat's jar
 * is not kept by the server, so Coin put in it would be lost: the switch is
 * off, or the flat has no saved home).
 */
export const jarPaidSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    intentId: z.string(),
    /** True when this press had already been paid and nothing moved now. */
    replayed: z.boolean(),
    amountMinor: z.number().int().positive(),
    jarMinor: z.number().int().nonnegative(),
    balanceMinor: z.number().int().nonnegative(),
  }),
  z.object({
    ok: z.literal(false),
    intentId: z.string(),
    code: purseRefusalSchema,
    balanceMinor: z.number().int().nonnegative(),
  }),
]);
export type JarPaid = z.infer<typeof jarPaidSchema>;

/**
 * Sent to each player in a flat when the room has dealt with a rent day.
 *
 * The jar pays first. What it cannot cover is split between the flatmates
 * who are home, from their own purses: `shareMinor` is what THIS player
 * paid, and `fairMinor` what an even split would have asked of each. A
 * share above the fair one means they covered for somebody who could not.
 * When the jar and everybody's purses together cannot cover the rent,
 * nobody is charged: `paid` is false and a late fee goes on the notice.
 *
 * The flatmates are the home's members, in the room or not; only those in
 * the room get this message. Late fees are asked for with the rent when
 * there is enough for both, and by themselves once the rent is up to date:
 * that is a `rentDone` with `rentMinor: 0` and `feesPaidMinor` above nothing.
 */
export const rentDoneSchema = z.object({
  /** The rent day this was for, on the room's calendar. */
  day: z.number().int().positive(),
  paid: z.boolean(),
  rentMinor: z.number().int().nonnegative(),
  /** What came out of the jar as it stood before anybody chipped in. */
  fromJarMinor: z.number().int().nonnegative(),
  shareMinor: z.number().int().nonnegative(),
  fairMinor: z.number().int().nonnegative(),
  /** Late fees taken off the notice this time, out of the jar. */
  feesPaidMinor: z.number().int().nonnegative(),
  /** Fees standing on the notice after this rent day. */
  lateFeesMinor: z.number().int().nonnegative(),
  /** The jar afterwards. */
  jarMinor: z.number().int().nonnegative(),
});
export type RentDone = z.infer<typeof rentDoneSchema>;

/**
 * Living in a home. A member owes a share of the rent whether or not they
 * are in on rent day; somebody who is only round owes nothing.
 *
 * - `homeJoin {}`: move in to the flat this room is. The owner must be home.
 * - `homeLeave {}`: move out. Not the owner, and not while rent is owing.
 * - `homeRemove { member }`: the owner moves somebody out, by the `key`
 *   the member list in `state.household.members` shows for them.
 *
 * Each is answered to the asker with `homeAnswer`; everybody reads the new
 * list from the state.
 */
export const homeJoinIntentSchema = z.object({}).strict();
export const homeLeaveIntentSchema = z.object({}).strict();
export const homeRemoveIntentSchema = z
  .object({ member: z.string().regex(/^[0-9a-f]{12}$/) })
  .strict();
export type HomeRemoveIntent = z.infer<typeof homeRemoveIntentSchema>;

/** Why a move in, a move out or a removal was turned down. */
export const HOME_REFUSALS = [
  /** This flat's household is not kept by the server, so nobody can live in it yet. */
  'not-saved',
  /** A visit's pocket money cannot pay rent: a purse that lasts is needed. */
  'visitor',
  /** Already lives here. */
  'already',
  /** No room: the home has as many members as it takes. */
  'full',
  /** The owner is not home to let them in. */
  'owner-out',
  /** Does not live here. */
  'not-member',
  /** The owner cannot move out of their own home, or be moved out of it. */
  'owner-stays',
  /** Rent is owing: nobody moves out until it is paid. */
  'rent-owing',
  /** Only the owner may move somebody out. */
  'not-owner',
] as const;
export const homeRefusalSchema = z.enum(HOME_REFUSALS);
export type HomeRefusal = z.infer<typeof homeRefusalSchema>;

export const homeAnswerSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    what: z.enum(['joined', 'left', 'removed']),
    /** How many live here now. */
    members: z.number().int().positive(),
  }),
  z.object({ ok: z.literal(false), code: homeRefusalSchema }),
]);
export type HomeAnswer = z.infer<typeof homeAnswerSchema>;

/** Message names for the above. */
export const HOUSEHOLD_MESSAGE = {
  dayDone: 'dayDone',
  jarPay: 'jarPay',
  jarPaid: 'jarPaid',
  rentDone: 'rentDone',
  homeJoin: 'homeJoin',
  homeLeave: 'homeLeave',
  homeRemove: 'homeRemove',
  homeAnswer: 'homeAnswer',
} as const;
