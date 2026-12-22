/**
 * The character spin, decided here and nowhere else.
 *
 * It used to be dealt twice: by a function in the database that only its
 * own test called, and by the device, which is the one players met. A draw
 * the device makes is whatever the device says it was. This is the one
 * draw: the server keeps the secret, promises it by its hash before the
 * device's seed is known, and shows it afterwards with the answer, so the
 * player can check the result against the published odds and neither side
 * can steer it.
 *
 * Pure: the secret and the time are passed in. The draw itself is
 * `drawFrom` in the simulation, the same function the device checks with.
 */

import { createHash } from 'node:crypto';
import { SPIN_ENTRANTS, SPIN_RULES } from '@roomate/content';
import { drawFrom, drawPreimage } from '@roomate/sim';
import {
  characterIdSchema,
  type SpinBeginAnswer,
  type SpinProof,
  type SpinRevealAnswer,
  type SpinState,
} from '@roomate/shared';

/** A spin begun and not yet revealed. The secret never leaves until it is. */
export interface PendingSpin {
  readonly ordinal: number;
  readonly secret: string;
  readonly commit: string;
}

/** Everything kept about one player's spins. */
export interface SpinBook {
  readonly pending: PendingSpin | null;
  /** The last answer, whole, so the proof can be shown again. */
  readonly last: SpinProof | null;
  /** Real time of the last reveal, in milliseconds. */
  readonly lastAt: number | null;
  /** How many spins have been revealed. */
  readonly spins: number;
}

export const NO_SPINS: SpinBook = { pending: null, last: null, lastAt: null, spins: 0 };

function sha256Hex(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

/** When the next spin may begin, or null when it may begin now. */
function nextSpinAt(book: SpinBook, now: number): number | null {
  if (book.lastAt === null) return null;
  const opens = book.lastAt + SPIN_RULES.respinWaitDays * 86_400_000;
  return opens > now ? opens : null;
}

export function spinState(book: SpinBook, accountId: string, now: number): SpinState {
  const opens = nextSpinAt(book, now);
  return {
    characterId: book.last?.characterId ?? null,
    spins: book.spins,
    pending:
      book.pending === null
        ? null
        : { ordinal: book.pending.ordinal, commit: book.pending.commit, accountId },
    nextSpinAt: opens === null ? null : new Date(opens).toISOString(),
    last: book.last,
  };
}

/**
 * Begin a spin: fix the secret and promise it.
 *
 * Asked again before the reveal, the same promise comes back, so a player
 * cannot begin again and again until the promise suits them. `secret` is 32
 * random bytes as hex, drawn by the caller.
 */
export function beginSpin(
  book: SpinBook,
  accountId: string,
  secret: string,
  now: number,
): { answer: SpinBeginAnswer; next?: SpinBook } {
  if (book.pending !== null) {
    const { ordinal, commit } = book.pending;
    return { answer: { ok: true, commit: { ordinal, commit, accountId } } };
  }
  const opens = nextSpinAt(book, now);
  if (opens !== null) {
    return { answer: { ok: false, code: 'wait', nextSpinAt: new Date(opens).toISOString() } };
  }
  const pending: PendingSpin = { ordinal: book.spins + 1, secret, commit: sha256Hex(secret) };
  return {
    answer: { ok: true, commit: { ordinal: pending.ordinal, commit: pending.commit, accountId } },
    next: { ...book, pending },
  };
}

/** Reveal the spin that was begun: add the device's seed, draw, show the secret. */
export function revealSpin(
  book: SpinBook,
  accountId: string,
  clientSeed: string,
  now: number,
): { answer: SpinRevealAnswer; next?: SpinBook } {
  if (book.pending === null) return { answer: { ok: false, code: 'no-spin' } };
  const { ordinal, secret, commit } = book.pending;
  const digest = sha256Hex(drawPreimage(secret, clientSeed, accountId));
  const characterId = characterIdSchema.parse(drawFrom(SPIN_ENTRANTS, digest));
  const proof: SpinProof = { ordinal, commit, accountId, characterId, secret, clientSeed, digest };
  return {
    answer: { ok: true, proof },
    next: { pending: null, last: proof, lastAt: now, spins: book.spins + 1 },
  };
}
