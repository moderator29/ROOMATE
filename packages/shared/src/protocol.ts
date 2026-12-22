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
 * The raccoons a player may *be*.
 *
 * It was the three flatmates, with three more drawn and waiting for models.
 * The founder's note on 9 December — "I'm sure it's not only the 3
 * characters we have because I have told you and send you more characters"
 * — is answered by the six working raccoons already on disk: the cook, the
 * meter man, the server, the rider, the caretaker and the shopkeeper. You
 * can be any of them. The rest of the cast — everyone drawn but not yet
 * modelled — lives in `packages/content/src/characters.ts` and never
 * travels over the wire. Keep this list in step with `PlayableCharacterId`
 * there; `characters.test.ts` fails if it drifts.
 */
export const characterIdSchema = z.enum([
  'boss',
  'billpayer',
  'freeloader',
  'cryptodegen',
  'nightowl',
  'gymbro',
  'cook',
  'meterreader',
  'server',
  'rider',
  'caretaker',
  'shopkeeper',
  'nurse',
  'student',
  'influencer',
  'musician',
  'techbro',
  'banker',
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
  'prepare',
  'sweep',
  'switch-on',
  'switch-off',
  /** At the wheel: a hold on the driver's seat, which goes where the holder goes. */
  'drive',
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
 * The phrasebook is the line that always works: it carries an id, never
 * words, and the "hear typed messages" setting never turns it off. Free text
 * and voice notes sit beside it, below, since 9 December 2026 when the
 * founder lifted the phrasebook-only rule. They carry words and sound, so
 * they come with the floor written down in `docs/DECISIONS.md` (9 December
 * 2026) and enforced in `apps/server/src/rooms/chat.ts`.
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

/** One press that moves Coin to another player. */
export const transferRequestIdSchema = z
  .string()
  .min(6)
  .max(40)
  .regex(/^[A-Za-z0-9-]+$/);

export const giftIntentSchema = z.object({
  to: sessionIdSchema,
  giftId: giftIdSchema,
  /**
   * The client's own id for the press, sent again on every retry of it: the
   * same id gives once. Without one a retry would be a second gift, so a
   * gift with none is refused; it is optional only so that an older client
   * is told so.
   */
  requestId: transferRequestIdSchema.optional(),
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

/**
 * Buying a ticket for a night out (`docs/design/NIGHTLIFE.md` §3).
 *
 * The same shape as buying a vehicle and for the same reason: **no price
 * field.** The night is named by its id (`series:day`, as the programme
 * writes it); the server rebuilds the night from content and its own seed,
 * reads the price there, and debits the wallet. `requestId` makes a double
 * tap buy one ticket.
 */
export const nightEventIdSchema = z
  .string()
  .min(3)
  .max(48)
  .regex(/^[a-z][a-z-]*:\d{1,6}$/u);

export const buyTicketIntentSchema = z.object({
  eventId: nightEventIdSchema,
  requestId: z.string().min(1).max(64),
});
export type BuyTicketIntent = z.infer<typeof buyTicketIntentSchema>;

/** The ticket is in the player's name, with the figures for the receipt. */
export const ticketBoughtSchema = z.object({
  requestId: z.string(),
  eventId: nightEventIdSchema,
  paidMinor: z.number().int().nonnegative(),
  leftMinor: z.number().int().nonnegative(),
});
export type TicketBoughtMessage = z.infer<typeof ticketBoughtSchema>;

/** Why a ticket was not sold, as the sim names it. `unknown`: no such night. */
export const TICKET_REFUSALS = [
  'unknown',
  'door-only',
  'not-on-sale',
  'past',
  'sold-out',
  'holding',
  'short',
] as const;
export const ticketRefusalSchema = z.enum(TICKET_REFUSALS);

/** A sale the server would not carry out, with the line to show. */
export const ticketRefusedSchema = z.object({
  requestId: z.string(),
  eventId: z.string(),
  code: ticketRefusalSchema,
  reason: z.string(),
  shortByMinor: z.number().int().nonnegative(),
});
export type TicketRefusedMessage = z.infer<typeof ticketRefusedSchema>;

/**
 * An order at a brand's counter: Forkyard, a café, a bar's food side.
 *
 * **No price field**, for the same reason a ticket has none: the server reads
 * the price off the brand's menu in content. A brand and a line are named by
 * their content ids; `requestId` makes a double tap one order. The client
 * announces nothing until `counterServed` comes back.
 */
const contentIdSchema = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9][a-z0-9-]*$/u);

export const orderAtCounterIntentSchema = z.object({
  brandId: contentIdSchema,
  lineId: contentIdSchema,
  // A loose bound for the wire; the sim holds the content's real limit.
  count: z.number().int().min(1).max(99),
  requestId: z.string().min(1).max(64),
});
export type OrderAtCounterIntent = z.infer<typeof orderAtCounterIntentSchema>;

/** The till's receipt, with the figures the player is shown. */
export const counterServedSchema = z.object({
  requestId: z.string(),
  brandId: z.string(),
  lineId: z.string(),
  count: z.number().int().positive(),
  paidMinor: z.number().int().nonnegative(),
  leftMinor: z.number().int().nonnegative(),
});
export type CounterServedMessage = z.infer<typeof counterServedSchema>;

/** Why an order was not served. The words for each live in content. */
export const COUNTER_REFUSALS = ['unknown', 'not-on-menu', 'closed', 'count', 'short'] as const;
export type CounterRefusal = (typeof COUNTER_REFUSALS)[number];

/** An order the server would not serve, with the line to show. */
export const counterRefusedSchema = z.object({
  requestId: z.string(),
  brandId: z.string(),
  code: z.enum(COUNTER_REFUSALS),
  reason: z.string(),
  shortByMinor: z.number().int().nonnegative(),
});
export type CounterRefusedMessage = z.infer<typeof counterRefusedSchema>;

/**
 * At a venue's door, and at its bar (`docs/design/NIGHTLIFE.md` §5, steps 7
 * and 11). The same shape as the box office: names and a request id, never
 * a price. The server reads the door price and the menu from content and
 * debits the room's wallet. `wearing` is what the raccoon has on, for the
 * dress rule only: it can turn a guest away, never make anything cheaper.
 */
const venueIdSchema = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z][a-z-]*$/u);

export const enterVenueIntentSchema = z.object({
  venueId: venueIdSchema,
  requestId: z.string().min(1).max(64),
  wearing: z
    .array(
      z
        .string()
        .min(1)
        .max(40)
        .regex(/^[a-z0-9][a-z0-9-]*$/u),
    )
    .max(16),
});
export type EnterVenueIntent = z.infer<typeof enterVenueIntentSchema>;

export const VENUE_REFUSALS = [
  'unknown',
  'shut',
  'last-entry',
  'full',
  'group',
  'sleepwear',
  'not-smart',
  'wobbly',
  'ticket-only',
  'short',
] as const;

export const venueEnteredSchema = z.object({
  requestId: z.string(),
  venueId: z.string(),
  line: z.string(),
  paidMinor: z.number().int().nonnegative(),
  leftMinor: z.number().int().nonnegative(),
});
export type VenueEnteredMessage = z.infer<typeof venueEnteredSchema>;

export const venueRefusedSchema = z.object({
  requestId: z.string(),
  venueId: z.string(),
  code: z.enum(VENUE_REFUSALS),
  line: z.string(),
  shortByMinor: z.number().int().nonnegative(),
});
export type VenueRefusedMessage = z.infer<typeof venueRefusedSchema>;

export const orderDrinkIntentSchema = z.object({
  venueId: venueIdSchema,
  lineId: z
    .string()
    .min(1)
    .max(48)
    .regex(/^[a-z][a-z0-9-]*$/u),
  requestId: z.string().min(1).max(64),
});
export type OrderDrinkIntent = z.infer<typeof orderDrinkIntentSchema>;

export const DRINK_REFUSALS = ['unknown', 'not-in', 'bar-shut', 'not-on-menu', 'short'] as const;

export const drinkServedSchema = z.object({
  requestId: z.string(),
  venueId: z.string(),
  lineId: z.string(),
  paidMinor: z.number().int().nonnegative(),
  leftMinor: z.number().int().nonnegative(),
});
export type DrinkServedMessage = z.infer<typeof drinkServedSchema>;

export const drinkRefusedSchema = z.object({
  requestId: z.string(),
  venueId: z.string(),
  lineId: z.string(),
  code: z.enum(DRINK_REFUSALS),
  reason: z.string(),
  shortByMinor: z.number().int().nonnegative(),
});
export type DrinkRefusedMessage = z.infer<typeof drinkRefusedSchema>;

/**
 * Checking in at a hotel desk (`docs/design/LEISURE.md` §5).
 *
 * **No price field**, as with vehicles and tickets: the hotel, the room type
 * and the nights are named, and the server reads the price from content,
 * picks the room, and debits the wallet. `requestId` makes a double tap
 * check in once.
 */
export const hotelIdSchema = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[a-z][a-z-]*$/u);

export const stayCheckInIntentSchema = z.object({
  hotelId: hotelIdSchema,
  roomType: z
    .string()
    .min(1)
    .max(32)
    .regex(/^[a-z][a-z-]*$/u),
  nights: z.number().int().min(1).max(14),
  requestId: z.string().min(1).max(64),
});
export type StayCheckInIntent = z.infer<typeof stayCheckInIntentSchema>;

/** The key card is cut: the room, the nights and the figures for the receipt. */
export const stayCheckedInSchema = z.object({
  requestId: z.string(),
  hotelId: hotelIdSchema,
  roomNumber: z.string().max(8),
  fromDay: z.number().int(),
  nights: z.number().int().positive(),
  paidMinor: z.number().int().nonnegative(),
  leftMinor: z.number().int().nonnegative(),
});
export type StayCheckedInMessage = z.infer<typeof stayCheckedInSchema>;

/** One order at a hotel bar: the item by id, never a price. */
export const barOrderIntentSchema = z.object({
  hotelId: hotelIdSchema,
  itemId: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z][a-z-]*$/u),
  requestId: z.string().min(1).max(64),
});
export type BarOrderIntent = z.infer<typeof barOrderIntentSchema>;

export const barServedSchema = z.object({
  requestId: z.string(),
  itemId: z.string(),
  paidMinor: z.number().int().nonnegative(),
  leftMinor: z.number().int().nonnegative(),
});
export type BarServedMessage = z.infer<typeof barServedSchema>;

/** Why a desk or a bar said no, as the sim names it. */
export const STAY_REFUSALS = [
  'unknown',
  'no-rooms',
  'nights',
  'already-staying',
  'short',
  'bar-closed',
  'not-on-menu',
] as const;
export const stayRefusalSchema = z.enum(STAY_REFUSALS);

/** A check-in or an order the server would not carry out, with the line to show. */
export const stayRefusedSchema = z.object({
  requestId: z.string(),
  code: stayRefusalSchema,
  reason: z.string(),
  shortByMinor: z.number().int().nonnegative(),
});
export type StayRefusedMessage = z.infer<typeof stayRefusedSchema>;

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

export const REPORT_REASON_IDS = [
  'begging',
  'pressure',
  'spam',
  'name',
  'unkind',
  'other',
] as const;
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
  /** A typed line or a clip longer than the floor allows. */
  'too-long',
  /** Nothing left to say once the line was tidied. */
  'empty',
  /** A web address, an email or a phone number: personal details stay home. */
  'link',
  /** The word filter caught it. Nothing was sent. */
  'unkind',
  /** Coin does not move between players on this server (`PURSE_SEND_COIN`). */
  'unavailable',
] as const;
export const socialRefusalSchema = z.enum(SOCIAL_REFUSALS);
export type SocialRefusal = z.infer<typeof socialRefusalSchema>;

export const socialRefusedSchema = z.object({
  /** Which intent was turned down, so the right sheet can answer. */
  of: z.enum(['say', 'gift', 'report', 'chat', 'voice']),
  code: socialRefusalSchema,
});
export type SocialRefused = z.infer<typeof socialRefusedSchema>;

/**
 * Typed messages and voice notes: the hard edges of the wire.
 *
 * These are the contract, not the tuning. A message outside them never
 * reaches the room code at all — zod refuses it on arrival. The softer
 * numbers (cooldowns, bursts, the bit rate a recorder asks for) live in
 * `packages/content/src/social/chat.ts` as `CHAT_GUARD`, and its test fails
 * if a tuning number ever reaches past one of these.
 *
 * The voice note travels up in chunks because the websocket transport
 * closes any frame over 4 KB, and that limit is a guard worth keeping: a
 * rewritten client cannot push a large frame at the server whatever it
 * claims. The server reassembles, checks, and relays the whole clip down.
 */
export const CHAT_WIRE = {
  /** A bubble has to stay readable on a phone held sideways. */
  textMaxChars: 80,
  /** Ten seconds, and the receiver stops playback there whatever it was sent. */
  voiceMaxMs: 10_000,
  /** A clip shorter than this is a slipped thumb, not a message. */
  voiceMinMs: 300,
  /** One chunk, under the transport's 4 KB frame with room for the envelope. */
  voiceChunkBytes: 3_072,
  /** The most chunks one clip may be split into. */
  voiceMaxChunks: 16,
  /**
   * The whole clip: sixteen chunks, 48 KB. Ten seconds of Opus at 12 kbps is
   * about 15 KB; the headroom is for browsers that record AAC and will not
   * go below about 32 kbps, which is 40 KB for the same ten seconds.
   */
  voiceMaxBytes: 3_072 * 16,
} as const;

/** The containers a browser recorder produces. Nothing else is relayed. */
export const VOICE_MIMES = ['audio/webm', 'audio/ogg', 'audio/mp4'] as const;
export const voiceMimeSchema = z.enum(VOICE_MIMES);
export type VoiceMime = z.infer<typeof voiceMimeSchema>;

/** A clip id the sender picks, so its chunks can be told apart from a stale clip's. */
export const clipIdSchema = z
  .string()
  .min(1)
  .max(16)
  .regex(/^[a-z0-9]+$/u);

/** A typed line. Trimmed and filtered again on the server; this is only the shape. */
export const chatIntentSchema = z.object({
  text: z.string().min(1).max(CHAT_WIRE.textMaxChars),
});
export type ChatIntent = z.infer<typeof chatIntentSchema>;

/**
 * The phone's direct messages between two players in the same flat.
 *
 * The wire's hard edges; the softer numbers (the cooldown, the burst) are
 * `PHONE_CHAT` in `packages/content`, whose test fails if its limit ever
 * reaches past this one. The server tidies and judges every message with
 * the same filter as a typed line, and what the recipient reads is the
 * tidied text the server sent, never what was typed.
 */
export const PHONE_WIRE = {
  textMaxChars: 160,
  /** The id a sending device gives its message until the server names it. */
  refMaxChars: 24,
  groupNameMaxChars: 24,
  /** The most people in a group, the creator included. */
  groupMaxPeople: 8,
} as const;

const dmRefSchema = z
  .string()
  .min(1)
  .max(PHONE_WIRE.refMaxChars)
  .regex(/^[a-z0-9-]+$/u);

/** Send a message to one player. */
export const dmIntentSchema = z.object({
  to: sessionIdSchema,
  text: z.string().min(1).max(PHONE_WIRE.textMaxChars),
  ref: dmRefSchema,
});
export type DmIntent = z.infer<typeof dmIntentSchema>;

/** The player has read the thread with `to` up to the message named. */
export const dmReadIntentSchema = z.object({
  to: sessionIdSchema,
  upTo: z.string().min(1).max(32),
});
export type DmReadIntent = z.infer<typeof dmReadIntentSchema>;

/** The player is typing to `to`. */
export const dmTypingIntentSchema = z.object({ to: sessionIdSchema });
export type DmTypingIntent = z.infer<typeof dmTypingIntentSchema>;

/** A message arriving from another player. */
export const dmSchema = z.object({
  id: z.string().min(1).max(32),
  from: sessionIdSchema,
  text: z.string().min(1).max(PHONE_WIRE.textMaxChars),
});
export type Dm = z.infer<typeof dmSchema>;

/**
 * The answer to a send. `ok` means the server handed it to the other
 * player's connection: it has been delivered. Otherwise, why not.
 */
export const dmAckSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    ref: dmRefSchema,
    id: z.string().min(1).max(32),
    text: z.string().min(1).max(PHONE_WIRE.textMaxChars),
  }),
  z.object({ ok: z.literal(false), ref: dmRefSchema, code: socialRefusalSchema }),
]);
export type DmAck = z.infer<typeof dmAckSchema>;

/** The other player has read up to this message of yours. */
export const dmReadSchema = z.object({ by: sessionIdSchema, upTo: z.string().min(1).max(32) });
export type DmRead = z.infer<typeof dmReadSchema>;

/** The other player is typing to you. */
export const dmTypingSchema = z.object({ by: sessionIdSchema });
export type DmTyping = z.infer<typeof dmTypingSchema>;

/* ---------------------------------------------------------- phone groups */

const groupIdSchema = z
  .string()
  .min(1)
  .max(16)
  .regex(/^g[0-9]+$/u);
const groupNameSchema = z.string().min(1).max(PHONE_WIRE.groupNameMaxChars);

/** Start a group and invite the players named. The creator is its first member. */
export const groupCreateIntentSchema = z.object({
  ref: dmRefSchema,
  name: groupNameSchema,
  invite: z
    .array(sessionIdSchema)
    .min(1)
    .max(PHONE_WIRE.groupMaxPeople - 1),
});
export type GroupCreateIntent = z.infer<typeof groupCreateIntentSchema>;

/** A member invites one more player who is here. */
export const groupInviteIntentSchema = z.object({ group: groupIdSchema, to: sessionIdSchema });
export type GroupInviteIntent = z.infer<typeof groupInviteIntentSchema>;

/** Join or turn down an invitation. */
export const groupAnswerIntentSchema = z.object({ group: groupIdSchema, join: z.boolean() });
export type GroupAnswerIntent = z.infer<typeof groupAnswerIntentSchema>;

/** A message to everyone in a group. */
export const groupSendIntentSchema = z.object({
  group: groupIdSchema,
  text: z.string().min(1).max(PHONE_WIRE.textMaxChars),
  ref: dmRefSchema,
});
export type GroupSendIntent = z.infer<typeof groupSendIntentSchema>;

export const groupLeaveIntentSchema = z.object({ group: groupIdSchema });
export type GroupLeaveIntent = z.infer<typeof groupLeaveIntentSchema>;

/** A group as its members see it. Sent to every member whenever it changes. */
export const groupViewSchema = z.object({
  id: groupIdSchema,
  name: groupNameSchema,
  members: z.array(sessionIdSchema).max(PHONE_WIRE.groupMaxPeople),
  invited: z.array(sessionIdSchema).max(PHONE_WIRE.groupMaxPeople),
  /** Set on the creator's copy of a new group, so their phone can open it. */
  ref: dmRefSchema.optional(),
});
export type GroupView = z.infer<typeof groupViewSchema>;

/** You were invited. */
export const groupInvitedSchema = z.object({
  id: groupIdSchema,
  name: groupNameSchema,
  by: sessionIdSchema,
  members: z.array(sessionIdSchema).max(PHONE_WIRE.groupMaxPeople),
});
export type GroupInvited = z.infer<typeof groupInvitedSchema>;

/** You are no longer in, or no longer invited to, this group. */
export const groupGoneSchema = z.object({ id: groupIdSchema });
export type GroupGone = z.infer<typeof groupGoneSchema>;

/** A message in a group. */
export const groupMessageSchema = z.object({
  group: groupIdSchema,
  id: z.string().min(1).max(32),
  from: sessionIdSchema,
  text: z.string().min(1).max(PHONE_WIRE.textMaxChars),
});
export type GroupMessage = z.infer<typeof groupMessageSchema>;

/** What became of a group message: the same shape as a direct one's. */
export const groupAckSchema = dmAckSchema;
export type GroupAck = DmAck;

/** Bytes, as the transport hands them over: a Uint8Array (a Buffer on the server). */
const bytesSchema = (max: number) =>
  z
    .instanceof(Uint8Array)
    .refine((bytes) => bytes.byteLength > 0 && bytes.byteLength <= max, 'Wrong size');

/** The head of a voice note: what is coming, and how much of it. */
export const voiceStartIntentSchema = z.object({
  clipId: clipIdSchema,
  mime: voiceMimeSchema,
  durationMs: z.number().int().min(CHAT_WIRE.voiceMinMs).max(CHAT_WIRE.voiceMaxMs),
  bytes: z.number().int().min(1).max(CHAT_WIRE.voiceMaxBytes),
  chunks: z.number().int().min(1).max(CHAT_WIRE.voiceMaxChunks),
});
export type VoiceStartIntent = z.infer<typeof voiceStartIntentSchema>;

/** One piece of a voice note. */
export const voiceChunkIntentSchema = z.object({
  clipId: clipIdSchema,
  index: z
    .number()
    .int()
    .min(0)
    .max(CHAT_WIRE.voiceMaxChunks - 1),
  data: bytesSchema(CHAT_WIRE.voiceChunkBytes),
});
export type VoiceChunkIntent = z.infer<typeof voiceChunkIntentSchema>;

/**
 * What this player is willing to receive. Pushed up so the server can stop
 * a message before it leaves, rather than the device dropping it after it
 * arrives. The phrasebook is not in here: it always works.
 */
export const chatPrefsIntentSchema = z.object({
  text: z.boolean(),
  voice: z.boolean(),
  /** Live voice with the people near you. Off means no connection is ever made. */
  live: z.boolean(),
});
export type ChatPrefsIntent = z.infer<typeof chatPrefsIntentSchema>;

/**
 * Live voice: the microphone switch. On means this player is transmitting
 * to the people near them; the server mirrors it on `PlayerState.liveMic`
 * so every raccoon who is talking can be drawn with the speaking ring.
 */
export const liveMicIntentSchema = z.object({ on: z.boolean() });
export type LiveMicIntent = z.infer<typeof liveMicIntentSchema>;

/**
 * Live voice runs peer to peer over WebRTC. The flat's room is only the
 * signalling channel: an offer, an answer and network candidates, relayed
 * by the server to one named player in the same flat, never broadcast.
 * The sound itself never touches the server.
 *
 * `data` is an SDP blob or one ICE candidate as JSON. Capped under the
 * transport's 4 KB frame; an audio-only offer is about 2 KB.
 */
export const RTC_SIGNAL_KINDS = ['offer', 'answer', 'ice', 'bye'] as const;
export const rtcSignalIntentSchema = z.object({
  to: z.string().min(1).max(32),
  kind: z.enum(RTC_SIGNAL_KINDS),
  data: z.string().max(3_600),
});
export type RtcSignalIntent = z.infer<typeof rtcSignalIntentSchema>;

/** A signal relayed down, naming who it came from. */
export const rtcSignalSchema = z.object({
  from: z.string().min(1).max(32),
  kind: z.enum(RTC_SIGNAL_KINDS),
  data: z.string().max(3_600),
});
export type RtcSignal = z.infer<typeof rtcSignalSchema>;

/** The ICE servers the client should use: public STUN, plus TURN once one is configured. */
export const iceServersSchema = z.object({
  servers: z
    .array(
      z.object({
        urls: z.array(z.string().min(1).max(256)).min(1).max(4),
        username: z.string().max(256).optional(),
        credential: z.string().max(256).optional(),
      }),
    )
    .max(4),
});
export type IceServers = z.infer<typeof iceServersSchema>;

/** Mute or unmute somebody, without a report. Enforced on the server, both ways. */
export const muteIntentSchema = z.object({ about: sessionIdSchema, on: z.boolean() });
export type MuteIntent = z.infer<typeof muteIntentSchema>;

/** A typed line the server carried, already tidied and filtered. */
export const chatLineSchema = z.object({
  id: z.number().int().nonnegative(),
  by: sessionIdSchema,
  text: z.string().min(1).max(CHAT_WIRE.textMaxChars),
});
export type ChatLine = z.infer<typeof chatLineSchema>;

/** A voice note the server carried, whole. Played once and never kept. */
export const voiceNoteSchema = z.object({
  id: z.number().int().nonnegative(),
  by: sessionIdSchema,
  mime: voiceMimeSchema,
  durationMs: z.number().int().min(CHAT_WIRE.voiceMinMs).max(CHAT_WIRE.voiceMaxMs),
  data: bytesSchema(CHAT_WIRE.voiceMaxBytes),
});
export type VoiceNote = z.infer<typeof voiceNoteSchema>;

export const emoteMarkSchema = z.enum(['alert', 'question', 'heart', 'zzz']);
export type EmoteMark = z.infer<typeof emoteMarkSchema>;

export const emoteIntentSchema = z.object({ mark: emoteMarkSchema });
export type EmoteIntent = z.infer<typeof emoteIntentSchema>;

/** Round-trip probe. The client sends its own clock reading; the server echoes it. */
export const pingIntentSchema = z.object({ t: z.number().finite().nonnegative() });
export type PingIntent = z.infer<typeof pingIntentSchema>;

/**
 * The comedy engine on the wire (`docs/design/COMEDY-BEATS.md`).
 *
 * A player answers a bit with its run id and one of the ten answers, never
 * a result and never a figure: the server checks the run is live, that this
 * player is its chooser and that the bit offers the answer, then plays it.
 */
export const COMEDY_CHOICES = [
  'own-it',
  'excuse',
  'blame',
  'run',
  'amends',
  'confront',
  'film',
  'snitch',
  'join-in',
  'let-go',
] as const;
export const comedyChoiceSchema = z.enum(COMEDY_CHOICES);

export const comedyRunIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9-]+$/);

export const comedyChoiceIntentSchema = z.object({
  runId: comedyRunIdSchema,
  choice: comedyChoiceSchema,
});
export type ComedyChoiceIntent = z.infer<typeof comedyChoiceIntentSchema>;

/**
 * The player's choice sheet for a bit went up, or came down.
 *
 * While the sheet of the player a bit is waiting on is up, the room holds
 * that bit's own timeout, for the reading time and no longer
 * (`COMEDY_TUNING.choiceReadSeconds`), so the game does not answer for
 * somebody who is still reading. Sent once when the sheet opens and once
 * when it closes; anybody else's, and one for another run, changes nothing.
 */
export const comedySheetIntentSchema = z
  .object({ runId: comedyRunIdSchema, open: z.boolean() })
  .strict();
export type ComedySheetIntent = z.infer<typeof comedySheetIntentSchema>;

/** The beat names of the contract. A client skips a beat it does not know yet. */
export const COMEDY_BEATS = [
  'move',
  'enter',
  'exit',
  'look',
  'use',
  'eat',
  'freeze',
  'hide',
  'gesture',
  'say',
  'emote',
  'face',
  'slip',
  'fall',
  'getUp',
  'chase',
  'prop',
  'catchCam',
  'sting',
  'wait',
  'choice',
  'chip',
] as const;

/**
 * One part of a bit, from the server. The envelope is checked strictly; each
 * direction is checked for its timing and beat name, and its own fields are
 * read by the stage that plays it (`COMEDY-BEATS.md` lists them).
 */
export const comedyStageSchema = z
  .object({
    runId: comedyRunIdSchema,
    bitId: z.string().min(1).max(48),
    part: z.enum(['setup', 'outcome', 'callback']),
    directions: z
      .array(
        z
          .object({
            atMs: z.number().int().nonnegative(),
            ms: z.number().int().nonnegative(),
            beat: z.enum(COMEDY_BEATS),
          })
          .loose()
          .readonly(),
      )
      .max(200)
      .readonly(),
    choice: z
      .object({
        chooserId: z.string().min(1).max(32),
        options: z
          .array(z.object({ kind: comedyChoiceSchema, label: z.string().min(1).max(80) }))
          .min(1)
          .max(5)
          .readonly(),
        timeoutMinutes: z.number().int().positive(),
      })
      .readonly()
      .optional(),
  })
  .readonly();
export type ComedyStageMessage = z.infer<typeof comedyStageSchema>;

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
  buyTicket: 'buyTicket',
  orderAtCounter: 'orderAtCounter',
  enterVenue: 'enterVenue',
  orderDrink: 'orderDrink',
  stayCheckIn: 'stayCheckIn',
  barOrder: 'barOrder',
  chat: 'chat',
  voiceStart: 'voiceStart',
  voiceChunk: 'voiceChunk',
  chatPrefs: 'chatPrefs',
  mute: 'mute',
  liveMic: 'liveMic',
  rtcSignal: 'rtcSignal',
  dm: 'dm',
  dmRead: 'dmRead',
  dmTyping: 'dmTyping',
  groupCreate: 'groupCreate',
  groupInvite: 'groupInvite',
  groupAnswer: 'groupAnswer',
  groupSend: 'groupSend',
  groupLeave: 'groupLeave',
  comedyChoice: 'comedyChoice',
  /** `{ runId, open }`: the choice sheet for a bit is up, or down again. */
  comedySheet: 'comedySheet',
} as const;

export const SERVER_MESSAGE = {
  simEvents: 'simEvents',
  toast: 'toast',
  /** The server process is stopping: `{ inSeconds }`. Rejoin by code afterwards. */
  closing: 'closing',
  pong: 'pong',
  /** A social intent the server would not carry out, and why. */
  socialRefused: 'socialRefused',
  /** A vehicle is in the player's name, with the figures for the receipt. */
  vehicleBought: 'vehicleBought',
  /** A purchase the server would not carry out, with the line to show. */
  vehicleRefused: 'vehicleRefused',
  /** A ticket for a night out is in the player's name. */
  ticketBought: 'ticketBought',
  /** A ticket the server would not sell, with the line to show. */
  ticketRefused: 'ticketRefused',
  /** An order at a counter went through: the receipt. */
  counterServed: 'counterServed',
  /** An order the counter would not serve, with the line to show. */
  counterRefused: 'counterRefused',
  /** The door let this player in, with what it charged. */
  venueEntered: 'venueEntered',
  /** The door said no, with its own line. */
  venueRefused: 'venueRefused',
  /** The bar served the drink, with what it cost. */
  drinkServed: 'drinkServed',
  /** The bar would not serve it, with the line to show. */
  drinkRefused: 'drinkRefused',
  /** A hotel key card is in the player's name. */
  stayCheckedIn: 'stayCheckedIn',
  /** A drink or a snack was served and paid for. */
  barServed: 'barServed',
  /** A check-in or an order the server would not carry out, with the line to show. */
  stayRefused: 'stayRefused',
  /** A typed line from somebody in this flat. */
  chat: 'chat',
  /** A voice note from somebody in this flat. */
  voice: 'voice',
  /** A WebRTC signal for live voice, from one named player to this one. */
  rtcSignal: 'rtcSignal',
  /** Which ICE servers to use, sent once on joining. */
  iceServers: 'iceServers',
  /** A phone message from another player in this flat. */
  dm: 'dm',
  /** What became of a phone message this player sent. */
  dmAck: 'dmAck',
  /** Another player has read this player's messages. */
  dmRead: 'dmRead',
  /** Another player is typing a message to this player. */
  dmTyping: 'dmTyping',
  /** A group this player is in, as it now stands. */
  groupView: 'groupView',
  /** An invitation to a group. */
  groupInvited: 'groupInvited',
  /** A group this player left, was turned away from, or that closed. */
  groupGone: 'groupGone',
  groupMessage: 'groupMessage',
  groupAck: 'groupAck',
  /** A part of a comedy bit: its setup and choice, its outcome, or a callback. */
  comedyStage: 'comedyStage',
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
  [CLIENT_MESSAGE.buyTicket]: buyTicketIntentSchema,
  [CLIENT_MESSAGE.orderAtCounter]: orderAtCounterIntentSchema,
  [CLIENT_MESSAGE.enterVenue]: enterVenueIntentSchema,
  [CLIENT_MESSAGE.orderDrink]: orderDrinkIntentSchema,
  [CLIENT_MESSAGE.stayCheckIn]: stayCheckInIntentSchema,
  [CLIENT_MESSAGE.barOrder]: barOrderIntentSchema,
  [CLIENT_MESSAGE.chat]: chatIntentSchema,
  [CLIENT_MESSAGE.voiceStart]: voiceStartIntentSchema,
  [CLIENT_MESSAGE.voiceChunk]: voiceChunkIntentSchema,
  [CLIENT_MESSAGE.chatPrefs]: chatPrefsIntentSchema,
  [CLIENT_MESSAGE.mute]: muteIntentSchema,
  [CLIENT_MESSAGE.liveMic]: liveMicIntentSchema,
  [CLIENT_MESSAGE.rtcSignal]: rtcSignalIntentSchema,
  [CLIENT_MESSAGE.dm]: dmIntentSchema,
  [CLIENT_MESSAGE.dmRead]: dmReadIntentSchema,
  [CLIENT_MESSAGE.dmTyping]: dmTypingIntentSchema,
  [CLIENT_MESSAGE.groupCreate]: groupCreateIntentSchema,
  [CLIENT_MESSAGE.groupInvite]: groupInviteIntentSchema,
  [CLIENT_MESSAGE.groupAnswer]: groupAnswerIntentSchema,
  [CLIENT_MESSAGE.groupSend]: groupSendIntentSchema,
  [CLIENT_MESSAGE.groupLeave]: groupLeaveIntentSchema,
  [CLIENT_MESSAGE.comedyChoice]: comedyChoiceIntentSchema,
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
/**
 * The server process holding this room is about to stop, for a deploy.
 * Nothing the player owns is in the room; they rejoin by its code after.
 */
export const closingSchema = z.object({ inSeconds: z.number().int().nonnegative() });
export type Closing = z.infer<typeof closingSchema>;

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
