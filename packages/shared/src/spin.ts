/**
 * The wire contract for the character spin, decided by the server.
 *
 * The server commits to a secret by its hash before the spin, the device
 * adds a seed of its own, and the secret is shown afterwards with the
 * answer, so anybody can check the draw with `drawFrom` from the published
 * odds. The device never deals: it sends a seed and is told who it got.
 */

import { z } from 'zod';
import { characterIdSchema } from './protocol.js';

const hex64 = z.string().regex(/^[0-9a-f]{64}$/);

/** The device's own seed: 64 to 256 bits of hex (`SPIN_RULES` in content). */
export const spinSeedSchema = z.string().regex(/^[0-9a-f]{16,64}$/);

/** Begin a spin. Nothing to say: whose it is comes from the connection. */
export const spinBeginSchema = z.union([z.undefined(), z.null(), z.object({}).strict()]);

export const spinRevealSchema = z.object({ clientSeed: spinSeedSchema }).strict();
export type SpinReveal = z.infer<typeof spinRevealSchema>;

/** The server's promise, made before the device's seed is known. */
export const spinCommitSchema = z.object({
  /** 1 is the first spin; every re-spin counts up. */
  ordinal: z.number().int().positive(),
  /** sha256 of the secret, hex. */
  commit: hex64,
  /** The account the draw is for: part of what is hashed. */
  accountId: z.string(),
});
export type SpinCommit = z.infer<typeof spinCommitSchema>;

/** The answer, with everything a device needs to check it. */
export const spinProofSchema = spinCommitSchema.extend({
  characterId: characterIdSchema,
  secret: hex64,
  clientSeed: spinSeedSchema,
  /** sha256 of `secret:clientSeed:accountId`, the number the draw used. */
  digest: hex64,
});
export type SpinProof = z.infer<typeof spinProofSchema>;

/** Where a player stands with the spin. */
export const spinStateSchema = z.object({
  /** The raccoon the server dealt, or null before the first spin. */
  characterId: characterIdSchema.nullable(),
  /** How many spins have been revealed. */
  spins: z.number().int().nonnegative(),
  /** A spin begun and not revealed: its promise is already fixed. */
  pending: spinCommitSchema.nullable(),
  /** ISO time the next spin may begin; null when one may begin now. */
  nextSpinAt: z.string().nullable(),
  /** The last answer, for the proof screen. */
  last: spinProofSchema.nullable(),
});
export type SpinState = z.infer<typeof spinStateSchema>;

export const spinBeginAnswerSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), commit: spinCommitSchema }),
  /** Too soon after the last one. */
  z.object({ ok: z.literal(false), code: z.literal('wait'), nextSpinAt: z.string() }),
]);
export type SpinBeginAnswer = z.infer<typeof spinBeginAnswerSchema>;

export const spinRevealAnswerSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), proof: spinProofSchema }),
  /** No spin was begun. */
  z.object({ ok: z.literal(false), code: z.literal('no-spin') }),
]);
export type SpinRevealAnswer = z.infer<typeof spinRevealAnswerSchema>;

export const SPIN_ROUTES = {
  state: '/spin',
  begin: '/spin/begin',
  reveal: '/spin/reveal',
} as const;

/** The same three, over a room. Answers come back under the `Answer` names. */
export const SPIN_MESSAGE = {
  state: 'spinState',
  begin: 'spinBegin',
  reveal: 'spinReveal',
  stateAnswer: 'spinStateAnswer',
  beginAnswer: 'spinBeginAnswer',
  revealAnswer: 'spinRevealAnswer',
} as const;
