/**
 * The wire contract between client and server.
 *
 * Every message a client sends is validated against these schemas on the
 * server before it reaches the simulation. The client sends intents; it never
 * sends results.
 */

import { z } from 'zod';

/** A room code is four letters, chosen from an alphabet without look-alikes. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const ROOM_CODE_LENGTH = 4;
export const roomCodeSchema = z
  .string()
  .length(ROOM_CODE_LENGTH)
  .regex(new RegExp(`^[${ROOM_CODE_ALPHABET}]+$`), 'Room codes use letters only');

export const characterIdSchema = z.enum(['boss', 'billpayer', 'freeloader', 'landlord']);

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
  seq: z.number().int().nonnegative(),
  x: z.number().finite().min(-1).max(1),
  z: z.number().finite().min(-1).max(1),
  run: z.boolean(),
});
export type MoveIntent = z.infer<typeof moveIntentSchema>;

export const interactIntentSchema = z.object({
  objectId: z.string().min(1).max(48),
  verb: z.enum(['open', 'close', 'use']),
});
export type InteractIntent = z.infer<typeof interactIntentSchema>;

export const emoteIntentSchema = z.object({
  mark: z.enum(['alert', 'question', 'heart', 'zzz']),
});
export type EmoteIntent = z.infer<typeof emoteIntentSchema>;

/** Message names, shared so client and server cannot drift apart. */
export const CLIENT_MESSAGE = {
  move: 'move',
  interact: 'interact',
  emote: 'emote',
} as const;

export const SERVER_MESSAGE = {
  simEvents: 'simEvents',
  toast: 'toast',
} as const;

export const clientMessageSchemas = {
  [CLIENT_MESSAGE.move]: moveIntentSchema,
  [CLIENT_MESSAGE.interact]: interactIntentSchema,
  [CLIENT_MESSAGE.emote]: emoteIntentSchema,
} as const;

export type ClientMessageName = keyof typeof clientMessageSchemas;
