/**
 * The wire contract between client and server.
 *
 * Every message a client sends is validated against these schemas on the
 * server before it reaches the simulation. The client sends intents; it never
 * sends results.
 *
 * Extension points for the simulation (needs, the day clock, chores) are
 * marked below: new server events join `simEventSchema`, new intents join
 * `clientMessageSchemas`, and nothing else has to change.
 */

import { z } from 'zod';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from './roomCode.js';

export const roomCodeSchema = z
  .string()
  .length(ROOM_CODE_LENGTH)
  .regex(new RegExp(`^[${ROOM_CODE_ALPHABET}]+$`), 'Room codes use letters only');

/**
 * The raccoons a player may *be*. The wider cast — keepers, the nurse, the
 * meter man, everyone you meet rather than play — lives in
 * `packages/content/src/characters.ts` and never travels over the wire, so a
 * client cannot claim to be the shopkeeper. Keep this list in step with
 * `PlayableCharacterId` there; `characters.test.ts` fails if it drifts.
 */
export const characterIdSchema = z.enum([
  'boss',
  'billpayer',
  'freeloader',
  'cryptodegen',
  'nightowl',
  'gymbro',
]);

/** The cast a player can pick from, as a type. The server stores one. */
export type CharacterId = z.infer<typeof characterIdSchema>;

export const playerNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(16)
  .regex(/^[\p{L}\p{N} '-]+$/u, 'Letters, numbers, spaces, apostrophes and hyphens only');

/** Sent once on join. */
export const joinOptionsSchema = z.object({
  code: roomCodeSchema.optional(),
  characterId: characterIdSchema,
  name: playerNameSchema,
});
export type JoinOptions = z.infer<typeof joinOptionsSchema>;

/**
 * Movement intent. The client predicts locally and sends its input at 10 Hz
 * with a sequence number; the server validates speed and walls.
 */
export const moveIntentSchema = z.object({
  seq: z.number().int().nonnegative().max(2_000_000_000),
  x: z.number().finite().min(-1).max(1),
  z: z.number().finite().min(-1).max(1),
  run: z.boolean(),
});
export type MoveIntent = z.infer<typeof moveIntentSchema>;

/**
 * Every verb a player can send. `open`, `close` and `use` are the apartment's
 * own door and appliance verbs; the rest are the interaction catalogue's
 * (packages/content `InteractionVerb`), so a sheet action round-trips without
 * the protocol having to change. Kept as a literal list because the wire
 * contract must not depend on content data.
 */
export const INTERACT_VERBS = [
  'open',
  'close',
  'use',
  'watch',
  'play',
  'sit',
  'nap',
  'cook',
  'eat',
  'raid',
  'wash',
  'brew',
  'sleep',
  'change',
  'shower',
  'toilet',
  'brush',
  'chill',
  'lean',
  'dry',
  'fold',
  'check',
  'tidy',
  'read',
  'work',
  'water',
] as const;
export const interactVerbSchema = z.enum(INTERACT_VERBS);
export type InteractVerb = z.infer<typeof interactVerbSchema>;

export const interactIntentSchema = z.object({
  objectId: z.string().min(1).max(48),
  verb: interactVerbSchema,
});
export type InteractIntent = z.infer<typeof interactIntentSchema>;

/**
 * What one player may say to another: an id from the phrasebook, never words.
 *
 * The list is literal here because the wire contract must not depend on
 * content data, and it is the same list `packages/content` writes the lines
 * for. `packages/content/src/social/social.test.ts` fails the build if the
 * two ever drift apart, so an id cannot be added on one side alone.
 *
 * There is no free-text message in this protocol, deliberately. See
 * `docs/FEEL.md` section 12 and `packages/content/src/social/phrases.ts`.
 */
export const PHRASE_IDS = [
  'hi',
  'new-here',
  'nice-flat',
  'what-doing',
  'need-hand',
  'where-work',
  'rent-day',
  'yes',
  'no',
  'one-minute',
  'thanks',
  'no-worries',
  'skint',
  'can-spare',
  'paid-you-back',
  'see-you',
  'off-to-work',
] as const;
export const phraseIdSchema = z.enum(PHRASE_IDS);
export type PhraseId = z.infer<typeof phraseIdSchema>;

export const sayIntentSchema = z.object({ phraseId: phraseIdSchema });
export type SayIntent = z.infer<typeof sayIntentSchema>;

/**
 * What one player may give another. The id names the gift; it does not carry
 * the price.
 *
 * **This is the money rule.** No amount of money ever travels on a message
 * from a client. The client says which gift it means and who it is for; the
 * server reads the amount out of its own copy of `GIFTS` and moves that many
 * coins between two wallets it holds itself. A hand-written client can ask
 * for a different gift; it cannot ask for a different number.
 */
export const GIFT_IDS = ['fare', 'brew', 'dinner', 'rent-hand'] as const;
export const giftIdSchema = z.enum(GIFT_IDS);
export type GiftId = z.infer<typeof giftIdSchema>;

/** A Colyseus session id, as a client may name one. */
export const sessionIdSchema = z.string().min(1).max(32);

export const giftIntentSchema = z.object({
  to: sessionIdSchema,
  giftId: giftIdSchema,
});
export type GiftIntent = z.infer<typeof giftIntentSchema>;

/**
 * Buying a vehicle.
 *
 * The whole intent, and `docs/VEHICLE-CONTRACT.md` §4 is the reason it is
 * this short: **no price field, ever.** The kind is a name the server looks
 * up in its own catalogue, and the amount the wallet loses is decided
 * there. A client that can name the price it pays is a client that buys a
 * lorry for one coin.
 *
 * `requestId` is the client's own id for the press. The same id twice buys
 * one vehicle and returns the first result, so a double tap — or a retry
 * after a dropped connection — costs once.
 */
export const vehicleKindIdSchema = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z][a-z-]*$/u);

export const buyVehicleIntentSchema = z.object({
  kindId: vehicleKindIdSchema,
  requestId: z.string().min(1).max(64),
});
export type BuyVehicleIntent = z.infer<typeof buyVehicleIntentSchema>;

/** What the server says back: what was bought, what it cost, what is left. */
export const vehicleBoughtSchema = z.object({
  requestId: z.string(),
  vehicleId: z.string(),
  kindId: vehicleKindIdSchema,
  colour: z.string(),
  paidMinor: z.number().int().nonnegative(),
  leftMinor: z.number().int().nonnegative(),
});
export type VehicleBoughtMessage = z.infer<typeof vehicleBoughtSchema>;

/** A purchase the server would not carry out, with the line to show. */
export const vehicleRefusedSchema = z.object({
  requestId: z.string(),
  kindId: z.string(),
  reason: z.string(),
  shortByMinor: z.number().int().nonnegative(),
});
export type VehicleRefusedMessage = z.infer<typeof vehicleRefusedSchema>;

/** Who the player will hear from. The same three the Den offers. */
export const REACH_IDS = ['anyone', 'friends', 'nobody'] as const;
export const reachSchema = z.enum(REACH_IDS);
export type Reach = z.infer<typeof reachSchema>;

/**
 * The player's own privacy, pushed to the server so it can refuse on their
 * behalf while their screen is not even open.
 */
export const reachIntentSchema = z.object({ openTo: reachSchema });
export type ReachIntent = z.infer<typeof reachIntentSchema>;

export const REPORT_REASON_IDS = ['begging', 'pressure', 'spam', 'name', 'other'] as const;
export const reportReasonSchema = z.enum(REPORT_REASON_IDS);
export type ReportReasonId = z.infer<typeof reportReasonSchema>;

/**
 * Mute somebody and say why.
 *
 * One intent, not two, because a mute that needs a second tap to take effect
 * is a mute that happens after the thing the player wanted to stop. The
 * server mutes first and records the reason second.
 */
export const reportIntentSchema = z.object({
  about: sessionIdSchema,
  reasonId: reportReasonSchema,
});
export type ReportIntent = z.infer<typeof reportIntentSchema>;

/** Why a social intent was refused. The client owns the words. */
export const SOCIAL_REFUSALS = [
  'no-gift',
  'not-near',
  'too-soon',
  'day-cap',
  'player-cap',
  'short',
  'closed',
  'blocked',
  'gone',
  'self',
  'failed',
] as const;
export const socialRefusalSchema = z.enum(SOCIAL_REFUSALS);
export type SocialRefusal = z.infer<typeof socialRefusalSchema>;

export const socialRefusedSchema = z.object({
  /** Which intent was turned down, so the right sheet can answer. */
  of: z.enum(['say', 'gift', 'report']),
  code: socialRefusalSchema,
});
export type SocialRefused = z.infer<typeof socialRefusedSchema>;

export const emoteMarkSchema = z.enum(['alert', 'question', 'heart', 'zzz']);
export type EmoteMark = z.infer<typeof emoteMarkSchema>;

export const emoteIntentSchema = z.object({ mark: emoteMarkSchema });
export type EmoteIntent = z.infer<typeof emoteIntentSchema>;

/** Round-trip probe. The client sends its own clock reading; the server echoes it. */
export const pingIntentSchema = z.object({ t: z.number().finite().nonnegative() });
export type PingIntent = z.infer<typeof pingIntentSchema>;

/** Message names, shared so client and server cannot drift apart. */
export const CLIENT_MESSAGE = {
  move: 'move',
  interact: 'interact',
  emote: 'emote',
  ping: 'ping',
  say: 'say',
  gift: 'gift',
  reach: 'reach',
  report: 'report',
  buyVehicle: 'buyVehicle',
} as const;

export const SERVER_MESSAGE = {
  simEvents: 'simEvents',
  toast: 'toast',
  pong: 'pong',
  /** A social intent the server would not carry out, and why. */
  socialRefused: 'socialRefused',
  /** A vehicle is in the player's name, with the figures for the receipt. */
  vehicleBought: 'vehicleBought',
  /** A purchase the server would not carry out, with the line to show. */
  vehicleRefused: 'vehicleRefused',
} as const;

export const clientMessageSchemas = {
  [CLIENT_MESSAGE.move]: moveIntentSchema,
  [CLIENT_MESSAGE.interact]: interactIntentSchema,
  [CLIENT_MESSAGE.emote]: emoteIntentSchema,
  [CLIENT_MESSAGE.ping]: pingIntentSchema,
  [CLIENT_MESSAGE.say]: sayIntentSchema,
  [CLIENT_MESSAGE.gift]: giftIntentSchema,
  [CLIENT_MESSAGE.reach]: reachIntentSchema,
  [CLIENT_MESSAGE.report]: reportIntentSchema,
  [CLIENT_MESSAGE.buyVehicle]: buyVehicleIntentSchema,
} as const;

export type ClientMessageName = keyof typeof clientMessageSchemas;

/**
 * Things that happened in the flat, broadcast by the server on
 * `SERVER_MESSAGE.simEvents` as an array so one tick can carry several.
 *
 * **Extension point for the simulation.** Add a member to this union and both
 * sides stay typed: the server broadcasts it, the client's `simEventSchema`
 * parse accepts it, and any event a client does not know yet is dropped
 * rather than breaking an older build.
 */
export const simEventSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('fridgeOpen'), by: z.string() }),
  z.object({ kind: z.literal('fridgeClose') }),
  z.object({ kind: z.literal('emote'), by: z.string(), mark: emoteMarkSchema }),
  /**
   * A need crossed a threshold.
   *
   * These are the five real needs from `packages/content/src/needs.ts`. The
   * list used to read hunger, energy, hygiene, mood: `mood` does not exist,
   * and `social` and `sanity` could not be sent at all, so two thirds of a
   * disagreement between the protocol and the content model was invisible
   * until something tried to emit one.
   */
  z.object({
    kind: z.literal('need'),
    by: z.string(),
    need: z.enum(['hunger', 'energy', 'hygiene', 'social', 'sanity']),
    level: z.number().min(0).max(1),
    state: z.enum(['ok', 'low', 'critical']),
  }),
  /** The day clock moved on: a new phase, or a new day. */
  z.object({
    kind: z.literal('clock'),
    day: z.number().int().nonnegative(),
    minuteOfDay: z.number().int().min(0).max(1439),
    // The same four phases the sim clock names (packages/sim `clock`).
    phase: z.enum(['morning', 'afternoon', 'evening', 'night']),
  }),
  /** One player said a line from the phrasebook. The words are never sent. */
  z.object({ kind: z.literal('say'), by: z.string(), phraseId: phraseIdSchema }),
  /**
   * Coins moved between two players.
   *
   * `amountMinor` is on the event because the server put it there: it is the
   * figure the server read out of its own gift table and actually moved, and
   * the receipt both players are shown. It never travels the other way.
   */
  z.object({
    kind: z.literal('gift'),
    from: z.string(),
    to: z.string(),
    giftId: giftIdSchema,
    amountMinor: z.number().int().positive(),
    fromBalanceMinor: z.number().int().nonnegative(),
    toBalanceMinor: z.number().int().nonnegative(),
  }),
  /** A chore or appliance interaction finished, so the client can react. */
  z.object({
    kind: z.literal('interaction'),
    by: z.string(),
    objectId: z.string().min(1).max(48),
    verb: interactVerbSchema,
    outcome: z.enum(['started', 'done', 'refused']),
  }),
]);
export type SimEvent = z.infer<typeof simEventSchema>;

/** A short friendly line for the player, shown as a toast. */
export const toastSchema = z.object({
  text: z.string().min(1).max(120),
  tone: z.enum(['info', 'good', 'bad']),
});
export type Toast = z.infer<typeof toastSchema>;

export const pongSchema = z.object({ t: z.number().finite().nonnegative() });

/** How often the client sends its movement intent, and the server ticks. */
export const NET = {
  sendHz: 10,
  tickHz: 10,
  /** Remote raccoons are drawn this far in the past, so a late patch still lands ahead of them. */
  interpolationDelayMs: 150,
  /** Beyond this gap between prediction and server truth, stop replaying and ease to truth. */
  reconcileSnapMetres: 1.5,
  maxPlayers: 4,
} as const;
