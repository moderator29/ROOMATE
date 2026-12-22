/**
 * The wire contract for the purse: one balance per player, held by the
 * server, in the game's own scale (minor units, 100 to a Coin).
 *
 * The client says what it wants and never how much. The amount is looked up
 * on the server by a rule; the answer carries the entry the server wrote and
 * the balance after it, and the client draws that. Every intent has an id
 * made once per press, so a double tap, a timeout and a retry are one entry.
 *
 * `docs/team/backend-contract.md` is the readable version of this file.
 */

import { z } from 'zod';

/** One press. Reused on every retry of that press, never for another. */
export const purseIntentIdSchema = z
  .string()
  .min(8)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

/** A rule's name: `item`, `chore`, `day-bonus`. */
export const purseTypeSchema = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** The thing itself: an item id, a chore id, `day-12`. */
export const purseThingIdSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:[-_.:/][a-z0-9]+)*$/);

const paramValueSchema = z.union([z.string().max(80), z.number().finite(), z.boolean()]);

export const purseWhatSchema = z
  .object({
    type: purseTypeSchema,
    id: purseThingIdSchema,
    count: z.number().int().min(1).max(99).optional(),
    /** What the rule needs to price it: a venue, a route. Never an amount. */
    params: z
      .record(z.string().min(1).max(32), paramValueSchema)
      .refine((value) => Object.keys(value).length <= 8, 'At most eight parameters')
      .optional(),
  })
  .strict();
export type PurseWhat = z.infer<typeof purseWhatSchema>;

export const purseIntentSchema = z
  .object({
    intentId: purseIntentIdSchema,
    kind: z.enum(['spend', 'earn']),
    what: purseWhatSchema,
  })
  .strict();
export type PurseIntent = z.infer<typeof purseIntentSchema>;

/**
 * The one-time claim of the balance this browser held before the purse
 * moved to the server. The figure is only what the browser says; the server
 * grants no more than its cap, once.
 */
export const purseClaimLocalSchema = z
  .object({
    intentId: purseIntentIdSchema,
    statedMinor: z.number().int().nonnegative().max(1_000_000_000_000),
  })
  .strict();
export type PurseClaimLocal = z.infer<typeof purseClaimLocalSchema>;

export const PURSE_ENTRY_KINDS = [
  'open',
  'spend',
  'earn',
  'claim-local',
  'transfer-in',
  'transfer-out',
] as const;
export const purseEntryKindSchema = z.enum(PURSE_ENTRY_KINDS);
export type PurseEntryKind = z.infer<typeof purseEntryKindSchema>;

/** One line of the ledger, as the server wrote it. */
export const purseEntrySchema = z.object({
  intentId: z.string(),
  kind: purseEntryKindSchema,
  type: z.string(),
  id: z.string(),
  count: z.number().int().positive(),
  /** Signed: negative is money out. */
  amountMinor: z.number().int(),
  /** The balance after this entry. */
  balanceMinor: z.number().int().nonnegative(),
  /** The rule's own words for the line. */
  label: z.string(),
  /** ISO time the server wrote it. */
  at: z.string(),
});
export type PurseEntry = z.infer<typeof purseEntrySchema>;

const ownedSchema = z.record(z.string(), z.number().int().positive());

export const purseViewSchema = z.object({
  playerId: z.string(),
  balanceMinor: z.number().int().nonnegative(),
  owned: ownedSchema,
  /** Newest first. */
  entries: z.array(purseEntrySchema),
  claimedLocal: z.boolean(),
});
export type PurseView = z.infer<typeof purseViewSchema>;

export const PURSE_REFUSALS = [
  /** No rule for that type, or the rule does not know the thing. */
  'unknown',
  /** The rule knows the thing and the ask makes no sense for it. */
  'invalid',
  /** Not enough in the purse. `shortByMinor` says by how much. */
  'short',
  /** Already owned, and one is the most anybody has. */
  'owned',
  /** That earning has been paid once and is paid once only. */
  'done-already',
  /** Earning faster than the game can pay. Try again later. */
  'limit',
  /** The one-time claim has been used. */
  'claimed',
  /** That intent id was already used for a different thing. A client fault. */
  'mismatch',
] as const;
export const purseRefusalSchema = z.enum(PURSE_REFUSALS);
export type PurseRefusal = z.infer<typeof purseRefusalSchema>;

export const purseAnswerSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    /** True when this intent had been answered before and nothing new was written. */
    replayed: z.boolean(),
    entry: purseEntrySchema,
    balanceMinor: z.number().int().nonnegative(),
    owned: ownedSchema,
  }),
  z.object({
    ok: z.literal(false),
    code: purseRefusalSchema,
    balanceMinor: z.number().int().nonnegative(),
    shortByMinor: z.number().int().positive().optional(),
  }),
]);
export type PurseAnswer = z.infer<typeof purseAnswerSchema>;

/** What `POST /purse/guest` hands a browser to keep. */
export const purseGuestSchema = z.object({
  playerId: z.string(),
  secret: z.string(),
});
export type PurseGuest = z.infer<typeof purseGuestSchema>;

/** The routes, so the client and the server spell them the same way. */
export const PURSE_ROUTES = {
  guest: '/purse/guest',
  view: '/purse',
  intents: '/purse/intents',
  claimLocal: '/purse/claim-local',
} as const;
