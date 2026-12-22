/**
 * The wire contract for using a shared thing: a seat, a bed, a cooker.
 *
 * In a room with other people a sofa cushion belongs to one raccoon at a
 * time. The client asks to hold a thing; the server decides, from what the
 * room already holds and where the asker is standing, and writes the answer
 * into the room's state where everybody reads it. A client never tells the
 * server that it is sitting: it asks, and draws what the state says.
 *
 * The life of a hold:
 *
 * 1. `claim` when the player picks the action. The hold starts in
 *    `approach`: the thing is theirs while they walk to it, for a few
 *    seconds only.
 * 2. `claim` again, same object, on arrival. If the server sees them at the
 *    thing the hold becomes `settled`. Sent again every few seconds after
 *    that it keeps the hold alive, which is how a client that has stopped
 *    acting lets go without knowing it.
 * 3. `release` when the action ends or is interrupted.
 *
 * The server also lets go for them: when they leave, when their connection
 * drops and does not come back in time, when they walk away, and when the
 * hold is not renewed. `docs/team/backend-contract.md` is the readable
 * version of this file.
 */

import { z } from 'zod';
import { interactVerbSchema, sessionIdSchema } from './protocol.js';

/** An object id as the room's content writes it: `sofa`, `bed-a`, `till-2`. */
export const holdObjectIdSchema = z
  .string()
  .min(1)
  .max(48)
  .regex(
    /^[a-z0-9]+(?:[-_.:/][a-z0-9]+)*$/,
    'An object id is lower-case words joined by - _ . : /',
  );

/** One press, so a repeat of the same press gets the same answer. */
export const holdRequestIdSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[A-Za-z0-9-]+$/);

/** The most seats one object may have, on the wire. A long bench is six. */
export const MAX_HOLD_SEATS = 8;

/**
 * Ask to hold a thing, or to keep holding it.
 *
 * `seat` is only read in a shared place, where the server does not hold the
 * furniture's data and cannot count the cushions itself. In a flat the
 * server picks the seat and the field is ignored.
 */
export const claimIntentSchema = z
  .object({
    requestId: holdRequestIdSchema,
    objectId: holdObjectIdSchema,
    verb: interactVerbSchema,
    seat: z
      .number()
      .int()
      .min(0)
      .max(MAX_HOLD_SEATS - 1)
      .optional(),
  })
  .strict();
export type ClaimIntent = z.infer<typeof claimIntentSchema>;

/** Let go. With no object named, everything this player holds. */
export const releaseIntentSchema = z.object({ objectId: holdObjectIdSchema.optional() }).strict();
export type ReleaseIntent = z.infer<typeof releaseIntentSchema>;

/** Why a claim was turned down, as a code the client turns into words. */
export const CLAIM_REFUSALS = [
  /** No such thing in this room. */
  'unknown',
  /** That thing cannot be used that way. */
  'not-that',
  /** Somebody else has it, or every seat of it. */
  'taken',
  /** Too far away to start walking to it. */
  'too-far',
  /** Asked again too quickly. */
  'too-soon',
] as const;
export const claimRefusalSchema = z.enum(CLAIM_REFUSALS);
export type ClaimRefusal = z.infer<typeof claimRefusalSchema>;

/** Where a hold is in its life. */
export const HOLD_PHASES = ['approach', 'settled'] as const;
export const holdPhaseSchema = z.enum(HOLD_PHASES);
export type HoldPhase = z.infer<typeof holdPhaseSchema>;

/** The asker's answer. The state carries the same hold to everybody else. */
export const claimResultSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    requestId: z.string(),
    objectId: z.string(),
    /** Which seat of the object: 0 for a thing with one place. */
    seat: z.number().int().nonnegative(),
    phase: holdPhaseSchema,
  }),
  z.object({
    ok: z.literal(false),
    requestId: z.string(),
    objectId: z.string(),
    code: claimRefusalSchema,
    /** Who has it, when the code is `taken` and one player holds all of it. */
    by: z.string().optional(),
  }),
]);
export type ClaimResult = z.infer<typeof claimResultSchema>;

/** Why the server let go of a hold the player did not release. */
export const HOLD_ENDS = ['walked-away', 'not-renewed', 'never-arrived', 'dropped'] as const;
export const holdEndSchema = z.enum(HOLD_ENDS);
export type HoldEnd = z.infer<typeof holdEndSchema>;

/** Sent to the holder alone when the server lets go for them. */
export const holdEndedSchema = z.object({
  objectId: z.string(),
  seat: z.number().int().nonnegative(),
  why: holdEndSchema,
});
export type HoldEnded = z.infer<typeof holdEndedSchema>;

/**
 * One hold, as every client reads it from the room state (`state.holds`,
 * keyed by slot: the object id, or `sofa#1` for a seat of a shared thing).
 */
export const holdSchema = z.object({
  objectId: z.string(),
  seat: z.number().int().nonnegative(),
  by: sessionIdSchema,
  verb: interactVerbSchema,
  phase: holdPhaseSchema,
});
export type HoldView = z.infer<typeof holdSchema>;

/**
 * Sent to the holder alone when the room has watched a chore through: they
 * held the chore's thing, settled, for as long as the chore takes.
 *
 * `paid` says whether the server put the wage in their purse for it. It is
 * false when this server leaves chore pay to the device, and when that chore
 * was already paid today. `amountMinor` is what was paid, or 0.
 */
export const choreDoneSchema = z.object({
  objectId: z.string(),
  /** Which chore on the rota: `dishes`, `bins`, `surfaces`, `laundry`. */
  choreId: z.string(),
  paid: z.boolean(),
  amountMinor: z.number().int().nonnegative(),
});
export type ChoreDone = z.infer<typeof choreDoneSchema>;

/** Message names for the above. */
export const HOLD_MESSAGE = {
  claim: 'claim',
  release: 'release',
  claimResult: 'claimResult',
  holdEnded: 'holdEnded',
  choreDone: 'choreDone',
} as const;
