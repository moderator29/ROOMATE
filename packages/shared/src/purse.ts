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

/** A rule's name: `item`, `chore`, `day-bonus`, `shift`. */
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

/**
 * The mark a device puts on one life: made when a raccoon starts, so that a
 * life can start with no line. The server gives the life its own number the
 * first time it hears the mark. Sent as `params.life`.
 */
export const purseLifeSchema = z.string().regex(/^[a-f0-9]{16}$/);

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
    /** What the browser says it owns. The server keeps what the catalogue sells. */
    owned: z
      .array(
        z
          .object({
            itemId: purseThingIdSchema,
            count: z.number().int().min(1).max(99),
            /** Whether the raccoon had it on. */
            worn: z.boolean().optional(),
          })
          .strict(),
      )
      .max(300)
      .optional(),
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

/**
 * Where a worn thing sits. Literal here because the wire must not depend on
 * content data. `ledger.test.ts` fails if `WEAR_SLOTS` has a slot this does
 * not; `outer` is here first, so a jacket can be saved the day it is sold.
 */
export const PURSE_WEAR_SLOTS = [
  'head',
  'face',
  'neck',
  'body',
  /** Over a top: a jacket, a coat. */
  'outer',
  'back',
  'legs',
  'hands',
  'feet',
] as const;
export const purseWearSlotSchema = z.enum(PURSE_WEAR_SLOTS);
export type PurseWearSlot = z.infer<typeof purseWearSlotSchema>;

/** What a raccoon has on: at most one item id to a slot. */
export const purseWornSchema = z.partialRecord(purseWearSlotSchema, z.string());
export type PurseWorn = z.infer<typeof purseWornSchema>;

/** One owned line, as the simulation's inventory keeps it. */
export const purseLineSchema = z.object({
  /** The line's own number in this player's inventory. */
  id: z.number().int().positive(),
  itemId: z.string(),
  count: z.number().int().positive(),
  place: z.enum(['carried', 'worn', 'flat', 'stored']),
  acquiredDay: z.number().int(),
  paidMinor: z.number().int().nonnegative(),
  stacks: z.boolean(),
});
export type PurseLine = z.infer<typeof purseLineSchema>;

/**
 * The receipt for a thing bought from the catalogue: commerce's
 * `PurchaseReceipt` from `packages/sim/src/items/till.ts`, field for field.
 */
export const purseReceiptSchema = z.object({
  intentId: z.string(),
  itemId: z.string(),
  count: z.number().int().positive(),
  paidMinor: z.number().int().nonnegative(),
  unitPriceMinor: z.number().int().positive(),
  leftMinor: z.number().int().nonnegative(),
  place: z.enum(['carried', 'worn', 'flat', 'stored']),
  lineId: z.number().int().positive(),
  txnId: z.number().int().positive(),
  day: z.number().int(),
  minuteOfDay: z.number().int(),
});
export type PurseReceipt = z.infer<typeof purseReceiptSchema>;

/** What a server may say it pays, by the names in `PurseView.pays`. */
export const PURSE_PAYS = ['work', 'chores', 'day-bonus', 'days-played', 'gifts'] as const;
export type PursePays = (typeof PURSE_PAYS)[number];

/** Which payments are live, and the real days played: told with the purse, and after each minute there. */
export const pursePlayedSchema = z.object({
  /**
   * The payments this server makes now. A name that is not here is not paid,
   * and no card may promise it. Any string, so a later server's new name
   * does not break an older page.
   */
  pays: z.array(z.string()).optional(),
  /**
   * Real days played in all, and whether today is one. Absent, never nought,
   * while a signed-in player's count from before has not been carried over.
   */
  days: z.object({ played: z.number().int().nonnegative(), today: z.boolean() }).optional(),
});
export type PursePlayed = z.infer<typeof pursePlayedSchema>;

export const purseViewSchema = pursePlayedSchema.extend({
  playerId: z.string(),
  balanceMinor: z.number().int().nonnegative(),
  owned: ownedSchema,
  /** Every owned line, with where it is kept. */
  lines: z.array(purseLineSchema),
  worn: purseWornSchema,
  /** Newest first: one page of the ledger. */
  entries: z.array(purseEntrySchema),
  /** How many lines the whole ledger has, for paging. */
  entriesTotal: z.number().int().nonnegative(),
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
  /** This server does not settle that yet: nothing was written, and the device still does. */
  'not-open',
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
    /** Only for a thing bought from the catalogue. */
    receipt: purseReceiptSchema.optional(),
  }),
  z.object({
    ok: z.literal(false),
    code: purseRefusalSchema,
    balanceMinor: z.number().int().nonnegative(),
    shortByMinor: z.number().int().positive().optional(),
  }),
]);
export type PurseAnswer = z.infer<typeof purseAnswerSchema>;

/** Put on a thing the player owns. Whatever was in its slot comes off. */
export const purseWearSchema = z
  .object({ intentId: purseIntentIdSchema, itemId: purseThingIdSchema })
  .strict();
export type PurseWear = z.infer<typeof purseWearSchema>;

/** Take off whatever is in one slot. */
export const purseTakeOffSchema = z
  .object({ intentId: purseIntentIdSchema, slot: purseWearSlotSchema })
  .strict();
export type PurseTakeOff = z.infer<typeof purseTakeOffSchema>;

export const purseWornAnswerSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), worn: purseWornSchema }),
  z.object({
    ok: z.literal(false),
    code: z.enum(['unknown', 'not-owned', 'not-worn-there']),
    worn: purseWornSchema,
  }),
]);
export type PurseWornAnswer = z.infer<typeof purseWornAnswerSchema>;

/**
 * How a browser with no account names its purse when it walks into a room,
 * so the room spends the same purse the routes do.
 */
export const purseGuestKeySchema = z
  .object({
    playerId: z.string().regex(/^g_[A-Za-z0-9_-]{8,64}$/),
    secret: z.string().regex(/^[A-Za-z0-9_-]{20,128}$/),
  })
  .strict();
export type PurseGuestKey = z.infer<typeof purseGuestKeySchema>;

/**
 * `purse` is sent by a room to one player, and only about their own purse:
 * in answer to `purseAsk`, and whenever it changes. It is the same value
 * `GET /purse` returns.
 */
export const PURSE_MESSAGE = {
  /** Server to owner: their `PurseView`. */
  purse: 'purse',
  /** Client: send me my purse. */
  ask: 'purseAsk',
  /** Client: a `PurseIntent`. Answered with `answer`. */
  intent: 'purseIntent',
  /** Client: a `PurseClaimLocal`. Answered with `answer`. */
  claimLocal: 'purseClaimLocal',
  /** Client: a `PurseWear`. Answered with `wornAnswer`. */
  wear: 'purseWear',
  /** Client: a `PurseTakeOff`. Answered with `wornAnswer`. */
  takeOff: 'purseTakeOff',
  /** Server to asker: `{ intentId, answer: PurseAnswer }`. */
  answer: 'purseAnswer',
  /** Server to asker: `{ intentId, answer: PurseWornAnswer }`. */
  wornAnswer: 'purseWornAnswer',
} as const;

/** An answer sent over a room, with the press it answers. */
export const purseRoomAnswerSchema = z.object({
  intentId: z.string(),
  /** Null when the purse could not be written: nothing moved, send it again. */
  answer: z.unknown(),
});

/**
 * Ask the room for your own purse, once the client is listening. It carries
 * nothing: whose purse it is comes from the connection.
 */
export const purseAskSchema = z.union([z.undefined(), z.null(), z.object({}).strict()]);

/** What `POST /purse/guest` hands a browser to keep. */
export const purseGuestSchema = z.object({
  playerId: z.string(),
  secret: z.string(),
});
export type PurseGuest = z.infer<typeof purseGuestSchema>;

/** The routes, so the client and the server spell them the same way. */
/**
 * What `GET /purse/work-left` answers: how much paid work the player's day
 * still holds, asked before a shift starts so that nobody works one that
 * will not pay.
 */
export const purseWorkLeftSchema = z.object({
  /** False when this server leaves work to the device: the counts then mean nothing. */
  settles: z.boolean(),
  shifts: z.number().int().nonnegative(),
  oddJobs: z.number().int().nonnegative(),
  /** Real milliseconds until the purse's next day, when both are full again. */
  nextDayInMs: z.number().int().positive(),
});
export type PurseWorkLeft = z.infer<typeof purseWorkLeftSchema>;

export const PURSE_ROUTES = {
  guest: '/purse/guest',
  view: '/purse',
  intents: '/purse/intents',
  workLeft: '/purse/work-left',
  /** Said once a minute by a flat that is on screen. Carries nothing. */
  minute: '/purse/minute',
  claimLocal: '/purse/claim-local',
  wear: '/purse/wear',
  takeOff: '/purse/take-off',
} as const;
