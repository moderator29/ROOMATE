/**
 * The wire contract for being somewhere with other people.
 *
 * `protocol.ts` is the flat's own contract and the chat lane's. This file is
 * the part that is about *where* a player is and who can see them: which
 * shared place they join, the pose their own device reports, and the one
 * money intent that reaches the raccoon standing in front of you.
 *
 * The same rules hold as everywhere on the wire. A client sends intents and
 * a pose it predicted itself; the server decides whether to believe the
 * pose, and decides everything about money. Every schema is strict, so a
 * field the server does not know is a refusal rather than a thing ignored.
 */

import { z } from 'zod';
import {
  characterIdSchema,
  playerNameSchema,
  roomCodeSchema,
  sessionIdSchema,
  transferRequestIdSchema,
} from './protocol.js';
import { purseGuestKeySchema } from './purse.js';
import { homePlaceIdSchema } from './homes.js';

/** The room name for a shared public place: the street, the square, a shop. */
export const PLACE_ROOM = 'place';

/** The room name for a private flat, reached only by its four-letter code. */
export const HOUSE_ROOM = 'house';

/**
 * A place id, as the world addresses it: `mainland/riverside/market-row`.
 *
 * The shape only. Whether the place is one the server will open a shared
 * room for is the server's question, answered from content.
 */
export const areaIdSchema = z
  .string()
  .min(3)
  .max(160)
  .regex(/^[a-z0-9]+(?:[-/][a-z0-9]+)*$/, 'A place id is lower-case words joined by - and /');
export type AreaId = z.infer<typeof areaIdSchema>;

/**
 * Where the client says its own raccoon is.
 *
 * The one thing a client is trusted to predict (CLAUDE.md §8). The server
 * still bounds it: a pose further than the fastest thing in the game could
 * have carried the raccoon since the last one is pulled back to what was
 * possible, and a pose outside the place is pulled inside it.
 */
export const poseSchema = z
  .object({
    x: z.number().finite().min(-2000).max(2000),
    z: z.number().finite().min(-2000).max(2000),
    facing: z.number().finite().min(-100).max(100),
    /** Metres a second. Picks idle, walk or run on everybody else's screen. */
    speed: z.number().finite().min(0).max(100),
  })
  .strict();
export type Pose = z.infer<typeof poseSchema>;

/** A pose with its sequence number, sent at the client's send rate. */
export const poseIntentSchema = poseSchema
  .extend({ seq: z.number().int().nonnegative().max(2_000_000_000) })
  .strict();
export type PoseIntent = z.infer<typeof poseIntentSchema>;

/**
 * A Supabase access token, carried only so the server can ask Supabase who
 * this player is. Never stored, never logged, never sent on to anyone.
 */
export const accessTokenSchema = z
  .string()
  .min(20)
  .max(4096)
  .regex(/^[A-Za-z0-9_\-.]+$/, 'A token is a JWT');

/**
 * Everything a client may say when it walks into any room.
 *
 * `code` is a flat's; `area` is a public place's. Neither is required by the
 * schema because each room checks the one it needs.
 */
export const presenceJoinSchema = z.object({
  code: roomCodeSchema.optional(),
  area: areaIdSchema.optional(),
  characterId: characterIdSchema,
  name: playerNameSchema,
  /** Where the raccoon is standing as it walks in, so it appears there. */
  pose: poseSchema.optional(),
  accessToken: accessTokenSchema.optional(),
  /** A browser with no account: the purse it was given by `POST /purse/guest`. */
  guest: purseGuestKeySchema.optional(),
  /** The home this player's client would draw. The room says which it is. */
  home: homePlaceIdSchema.optional(),
});
export type PresenceJoin = z.infer<typeof presenceJoinSchema>;

/**
 * Send Coin to the raccoon in front of you.
 *
 * Who and how much. No balance, ever: the server reads it from the sender's
 * purse in the write that moves the coins. The request id makes a double
 * tap cost one send rather than two. Who is paying is the connection.
 */
export const coinSendIntentSchema = z
  .object({
    requestId: transferRequestIdSchema,
    to: sessionIdSchema,
    amountMinor: z.number().int().positive().max(100_000_000),
    /** No longer read: who is paying is the connection. Kept so an older client is not refused. */
    accessToken: accessTokenSchema.optional(),
  })
  .strict();
export type CoinSendIntent = z.infer<typeof coinSendIntentSchema>;

/** Why a send did not happen, as a code the client turns into words. */
export const COIN_REFUSALS = [
  /** Sending Coin is switched off on this server (`PURSE_SEND_COIN`). */
  'unavailable',
  /** One of the two is not signed in, so there is no wallet to move between. */
  'sign-in',
  /** That raccoon has gone. */
  'gone',
  /** Too far away: walk up to them first. */
  'too-far',
  /** They are not taking anything from anyone. */
  'closed',
  /** Slow down. */
  'too-soon',
  /** Over the most one send may carry. */
  'too-much',
  /** Not enough Coin in the jar. */
  'short',
  /** Supabase said no, or did not answer. */
  'failed',
  /** You cannot pay yourself. */
  'self',
] as const;
export const coinRefusalSchema = z.enum(COIN_REFUSALS);
export type CoinRefusal = z.infer<typeof coinRefusalSchema>;

/** The sender's answer: the balance Supabase returned, or why not. */
export const coinResultSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    requestId: z.string(),
    to: z.string(),
    amountMinor: z.number().int().positive(),
    balanceMinor: z.number().int().nonnegative(),
  }),
  z.object({ ok: z.literal(false), requestId: z.string(), code: coinRefusalSchema }),
]);
export type CoinResult = z.infer<typeof coinResultSchema>;

/** The receiver's note: who, and how much, as the server carried it. */
export const coinReceivedSchema = z.object({
  from: z.string(),
  name: z.string(),
  amountMinor: z.number().int().positive(),
});
export type CoinReceived = z.infer<typeof coinReceivedSchema>;

/** Message names for the above. Kept apart from `CLIENT_MESSAGE` on purpose. */
export const PRESENCE_MESSAGE = {
  pose: 'pose',
  coinSend: 'coinSend',
  coinResult: 'coinResult',
  coinReceived: 'coinReceived',
} as const;
