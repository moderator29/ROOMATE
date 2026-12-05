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

export const characterIdSchema = z.enum(['boss', 'billpayer', 'freeloader', 'landlord']);

/** The cast, as a type. The client picks one and the server stores it. */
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
} as const;

export const SERVER_MESSAGE = {
  simEvents: 'simEvents',
  toast: 'toast',
  pong: 'pong',
} as const;

export const clientMessageSchemas = {
  [CLIENT_MESSAGE.move]: moveIntentSchema,
  [CLIENT_MESSAGE.interact]: interactIntentSchema,
  [CLIENT_MESSAGE.emote]: emoteIntentSchema,
  [CLIENT_MESSAGE.ping]: pingIntentSchema,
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
