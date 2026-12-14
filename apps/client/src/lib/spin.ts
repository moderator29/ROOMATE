/**
 * The character spin, as the client reaches it: the server deals, the
 * device adds its own seed, and the answer comes back with its proof.
 *
 * The rules live in Postgres (`20261215020000_roomate_character_spin.sql`):
 * one pending commitment per account, the secret hidden until the reveal,
 * a free re-spin seven days after the last. Nothing here decides anything.
 * `verifySpin` lets the player (and the screen) check the answer with the
 * same `drawFrom` the server's arithmetic is tested against.
 *
 * The screens are Lane 35's; this file is their data, with every state a
 * screen must draw: dealt, pending, waiting, signed out, offline, refused.
 */

import { z } from 'zod';
import { SPIN_ENTRANTS, t } from '@roomate/content';
import { drawFrom, drawPreimage } from '@roomate/sim';
import { characterIdSchema, type CharacterId } from '@roomate/shared';
import { supabase } from './supabase.ts';
import { unconfiguredRefusal, type Refusal } from './messages.ts';
import type { Result } from './economy.ts';
import { isNetworkError, type DbError } from './support.ts';

export interface SpinState {
  /** The character the server dealt, or null before the first spin. */
  readonly characterId: CharacterId | null;
  /** How many spins have been revealed on this account. */
  readonly spins: number;
  /** A spin begun and not revealed: its commitment is already fixed. */
  readonly pending: SpinCommit | null;
  /** When the next spin may start; null before the first. */
  readonly nextSpinAt: string | null;
}

export interface SpinCommit {
  readonly spinId: number;
  readonly ordinal: number;
  /** sha256 of the server's secret, shown before the spin. */
  readonly commit: string;
}

export interface SpinProof extends SpinCommit {
  readonly characterId: CharacterId;
  readonly secret: string;
  readonly clientSeed: string;
  readonly accountId: string;
  readonly digest: string;
}

const hex64 = z.string().regex(/^[0-9a-f]{64}$/);

const commitSchema = z.object({
  spinId: z.number().int().positive(),
  ordinal: z.number().int().positive(),
  commit: hex64,
});

const stateSchema = z.object({
  characterId: characterIdSchema.nullable(),
  spins: z.number().int().nonnegative(),
  pending: commitSchema.nullable(),
  nextSpinAt: z.string().nullable(),
});

const proofSchema = commitSchema.extend({
  characterId: characterIdSchema,
  secret: hex64,
  clientSeed: z.string().regex(/^[0-9a-f]{16,64}$/),
  accountId: z.string(),
  digest: hex64,
});

/** Why a spin call said no. A wait names the day the next room opens. */
export function spinRefusal(error: DbError & { readonly details?: string }): Refusal {
  if (isNetworkError(error)) return { message: t('spin.error.network'), retryable: true };
  if (error.code === '42501') return { message: t('spin.error.signedout'), retryable: false };
  if (error.code === 'P0001' && error.hint === 'respin_wait') {
    const at = Date.parse(error.details ?? '');
    const date = Number.isNaN(at)
      ? ''
      : new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(at);
    return { message: t('spin.error.wait', { date }), retryable: false };
  }
  return { message: t('spin.error.generic'), retryable: true };
}

function failed(error?: DbError): Result<never> {
  return { ok: false, refusal: spinRefusal(error ?? {}) };
}

/** A fresh 128-bit seed from this device, as hex. */
export function deviceSeed(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function fetchSpinState(): Promise<Result<SpinState>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('spin_state');
  if (error !== null) return failed(error);
  const parsed = stateSchema.safeParse(data);
  return parsed.success ? { ok: true, value: parsed.data } : failed();
}

/** Start a spin, or get the one already pending: the same commitment either way. */
export async function beginSpin(): Promise<Result<SpinCommit>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('spin_begin');
  if (error !== null) return failed(error);
  const parsed = commitSchema.safeParse(data);
  return parsed.success ? { ok: true, value: parsed.data } : failed();
}

/**
 * Reveal: the server deals with this device's seed in the draw. The answer
 * is decided here, before a frame of the reveal plays (`SPIN.md` §3).
 */
export async function revealSpin(spinId: number, seed: string): Promise<Result<SpinProof>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('spin_reveal', {
    p_spin_id: spinId,
    p_client_seed: seed,
  });
  if (error !== null) return failed(error);
  const parsed = proofSchema.safeParse(data);
  return parsed.success ? { ok: true, value: parsed.data } : failed();
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Check a spin the way anyone could: the secret hashes to the commitment
 * shown first, the commitment is the one this device was shown, the seed is
 * the one this device sent, and the draw lands on the character dealt.
 */
export async function verifySpin(
  proof: SpinProof,
  shownCommit: string,
  sentSeed: string,
): Promise<boolean> {
  if (proof.commit !== shownCommit || proof.clientSeed !== sentSeed.toLowerCase()) return false;
  if ((await sha256Hex(proof.secret)) !== proof.commit) return false;
  const digest = await sha256Hex(drawPreimage(proof.secret, proof.clientSeed, proof.accountId));
  return digest === proof.digest && drawFrom(SPIN_ENTRANTS, digest) === proof.characterId;
}
