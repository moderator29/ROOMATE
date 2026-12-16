/**
 * The account routes' wire format: what the browser sends to `/api/auth/*`
 * and what comes back. The server parses every body with these before it
 * reads a field; the client parses every answer with them before it trusts
 * one.
 *
 * Bounds are the wire's, kept loose enough that the route can answer a
 * friendly "too long" itself rather than a bare 400: an email is at most
 * 254 characters, a password at most 72 (where the stored hash stops
 * reading), a code exactly four digits.
 */

import { z } from 'zod';
import { characterIdSchema } from './protocol.js';

/** The account routes, as they appear after `/api/auth/`. */
export const ACCOUNT_ACTIONS = [
  'status',
  'signup-start',
  'signup-verify',
  'username-check',
  'username-claim',
  'login',
  'reset-start',
  'reset-verify',
  'reset-finish',
] as const;
export type AccountAction = (typeof ACCOUNT_ACTIONS)[number];

/**
 * Deliberately shallow: the only authority on whether an address exists is
 * the email that arrives at it. This catches the typo before a round trip.
 */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const accountEmailSchema = z.string().trim().toLowerCase().max(254).regex(EMAIL_SHAPE);

/** At most 72 bytes, not characters: that is where the stored hash stops reading. */
export const accountPasswordSchema = z
  .string()
  .min(8)
  .max(72)
  .refine((value) => new TextEncoder().encode(value).length <= 72);

export const accountCodeSchema = z.string().regex(/^\d{4}$/);

/** A username as typed: the route judges it, so only the size is bounded here. */
export const usernameInputSchema = z.string().trim().min(1).max(40);

/** A username or an email, as the sign-in box takes it. */
export const accountIdentifierSchema = z.string().trim().min(1).max(254);

/** A one-time grant to set a new password: 32 random bytes, base64url. */
export const resetGrantSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** `status` takes an empty object. */
export const statusBody = z.object({}).strict();

export const signupStartBody = z.object({ email: accountEmailSchema }).strict();

export const signupVerifyBody = z
  .object({
    email: accountEmailSchema,
    code: accountCodeSchema,
    password: accountPasswordSchema,
    /** The raccoon picked on the landing page before signing up, if any. */
    raccoon: characterIdSchema.optional(),
  })
  .strict();

export const usernameCheckBody = z.object({ username: usernameInputSchema }).strict();
export const usernameClaimBody = z.object({ username: usernameInputSchema }).strict();

export const loginBody = z
  .object({ identifier: accountIdentifierSchema, password: z.string().min(1).max(72) })
  .strict();

export const resetStartBody = z.object({ identifier: accountIdentifierSchema }).strict();

export const resetVerifyBody = z
  .object({ identifier: accountIdentifierSchema, code: accountCodeSchema })
  .strict();

export const resetFinishBody = z
  .object({
    identifier: accountIdentifierSchema,
    grant: resetGrantSchema,
    password: accountPasswordSchema,
  })
  .strict();

/** Why a name cannot be had. Mirrors `USERNAME_PROBLEMS` in the sim. */
export const usernameProblemSchema = z.enum([
  'short',
  'long',
  'chars',
  'dots',
  'letter',
  'reserved',
  'blocked',
  'taken',
]);
export type UsernameVerdict = z.infer<typeof usernameProblemSchema>;

/**
 * Whether sign-in works here at all: the route has its keys and the
 * database has its tables. The game asks before it shows the sign-in gate,
 * so a deploy that is not set up yet still plays (`AccountGate.tsx`).
 */
export const statusAnswer = z.object({ ready: z.boolean() });

/** A code went out (or, for an address we will not talk about, did not). */
export const codeSentAnswer = z.object({
  ok: z.literal(true),
  resendAfterS: z.number().int().nonnegative(),
});

/**
 * A signed-in session for the browser's Supabase client (`auth.setSession`),
 * and the player's username, or null before they have chosen one.
 */
export const sessionAnswer = z.object({
  session: z.object({
    access_token: z.string().min(16),
    refresh_token: z.string().min(1),
  }),
  username: z.string().nullable(),
  /** The raccoon kept on the account from the landing page, if any. */
  raccoon: characterIdSchema.nullable(),
});
export type SessionAnswer = z.infer<typeof sessionAnswer>;

export const usernameAnswer = z.object({
  username: z.string(),
  available: z.boolean(),
  problem: usernameProblemSchema.nullable(),
  suggestions: z.array(z.string()).max(6),
});
export type UsernameAnswer = z.infer<typeof usernameAnswer>;

export const claimAnswer = z.object({ username: z.string() });

export const resetGrantAnswer = z.object({ grant: resetGrantSchema });

/** Every way a route says no. The client turns each into one line of copy. */
export const accountErrorCode = z.enum([
  'invalid',
  'code',
  'expired',
  'credentials',
  'rate',
  'weakPassword',
  'taken',
  'signedOut',
  'unavailable',
  'server',
]);
export type AccountErrorCode = z.infer<typeof accountErrorCode>;

export const accountErrorAnswer = z.object({
  error: accountErrorCode,
  /** Seconds until going again can work, for `rate`. */
  retryAfterS: z.number().int().nonnegative().optional(),
  /** Tries left on this code, for `code`. */
  triesLeft: z.number().int().nonnegative().optional(),
  /** Free names, for `taken`. */
  suggestions: z.array(z.string()).max(6).optional(),
});
export type AccountErrorAnswer = z.infer<typeof accountErrorAnswer>;
