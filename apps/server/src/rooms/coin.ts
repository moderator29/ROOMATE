/**
 * Sending Coin to the raccoon in front of you, and asking who a player is.
 *
 * The coins move through the purse (`Purse.give`), as one write, the way a
 * gift does. This file is the part only a room can know: that the two of
 * them are in the same place, standing close, and that the receiver is
 * taking Coin at all. It decides whether a send may be attempted; it never
 * moves anything.
 *
 * It also asks Supabase who a signed-in player is, with the player's own
 * access token, so a room knows which purse is theirs. That needs
 * `SUPABASE_URL` and `SUPABASE_ANON_KEY` on the server: the project's
 * address and its public key, the same pair the client ships. No service
 * key. Without them nobody is signed in here, and guests play as before.
 */

import { z } from 'zod';
import { COIN_SEND } from '@roomate/content';
import type { CoinRefusal, Reach } from '@roomate/shared';

export interface SupabaseLink {
  readonly url: string;
  readonly anonKey: string;
}

/** The fetch this module uses; the tests hand in their own. */
export type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

/** Read the Supabase project out of the environment, or null if it is not set. */
export function supabaseLinkFrom(
  env: Readonly<Record<string, string | undefined>>,
): SupabaseLink | null {
  const url = (env['SUPABASE_URL'] ?? '').trim().replace(/\/+$/, '');
  const anonKey = (env['SUPABASE_ANON_KEY'] ?? '').trim();
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(url) || anonKey === '') return null;
  return { url, anonKey };
}

const userSchema = z.object({ id: z.uuid() });

/** Everything the rules need to decide, and nothing that could move money. */
export interface SendReview {
  readonly fromId: string;
  readonly toId: string;
  /** False once the receiver has left the room. */
  readonly toPresent: boolean;
  /** The purse each of them spends, or null for one that does not last. */
  readonly fromPurse: string | null;
  readonly toPurse: string | null;
  readonly toOpenTo: Reach;
  /** True when either of them has muted the other. */
  readonly mutedEitherWay: boolean;
  readonly apartMetres: number;
  readonly amountMinor: number;
  readonly lastSendAt: number | null;
  readonly now: number;
}

/**
 * Whether a send may be attempted, or the first reason it may not.
 *
 * Pure, and ordered the way a player would want to be told: the things they
 * can fix by walking or waiting come before the things they cannot.
 */
export function reviewCoinSend(review: SendReview): CoinRefusal | null {
  if (review.fromId === review.toId) return 'self';
  if (!review.toPresent) return 'gone';
  // Coin goes between purses that last: an account's or a guest's.
  if (review.fromPurse === null || review.toPurse === null) return 'sign-in';
  if (review.fromPurse === review.toPurse) return 'self';
  /*
   * The receiver's own reach, read the way the chat reads it: only `anyone`
   * is open. `friends` is closed here because this server has no friend
   * list, so there is nobody it could truthfully call a friend — and a
   * player who has narrowed their reach has said something, which money is
   * the last thing that should talk over (audit 2026-12-09, finding 11).
   */
  if (review.toOpenTo !== 'anyone') return 'closed';
  /*
   * A mute, either way round. The sender is told the same "not taking Coin"
   * as anybody else: that a mute exists is the muter's business, and a
   * refusal that named it would make Coin a way to test for one.
   */
  if (review.mutedEitherWay) return 'closed';
  if (review.apartMetres > COIN_SEND.reachMetres) return 'too-far';
  if (review.amountMinor > COIN_SEND.maxMinor) return 'too-much';
  if (review.lastSendAt !== null && review.now - review.lastSendAt < COIN_SEND.cooldownMs) {
    return 'too-soon';
  }
  return null;
}

/** Asking Supabase who a token belongs to, and nothing else. */
export class CoinDesk {
  readonly #link: SupabaseLink | null;
  readonly #fetch: Fetcher;

  constructor(link: SupabaseLink | null, fetcher: Fetcher = fetch) {
    this.#link = link;
    this.#fetch = fetcher;
  }

  get available(): boolean {
    return this.#link !== null;
  }

  #headers(token: string): Record<string, string> {
    // Only reached once `#link` has been checked, by both callers below.
    const link = this.#link as SupabaseLink;
    return {
      apikey: link.anonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Which Supabase profile this token belongs to, or null.
   *
   * Asked of Supabase rather than read off the token, so a token this server
   * cannot verify the signature of is never believed.
   */
  async identify(token: string | undefined): Promise<string | null> {
    if (this.#link === null || token === undefined) return null;
    try {
      const response = await this.#fetch(`${this.#link.url}/auth/v1/user`, {
        method: 'GET',
        headers: this.#headers(token),
        signal: AbortSignal.timeout(COIN_SEND.timeoutMs),
      });
      if (!response.ok) return null;
      const parsed = userSchema.safeParse(await response.json());
      return parsed.success ? parsed.data.id : null;
    } catch {
      return null;
    }
  }
}
