/**
 * Sending real Coin to the raccoon in front of you.
 *
 * The money itself only ever moves inside Supabase's `send_coin`, the one
 * audited function that locks both wallets, checks the balance and writes
 * both ledger lines in one transaction. This server does not hold a balance,
 * does not compute one, and has no key that could move money on its own: it
 * calls `send_coin` *as the sender*, with the sender's own access token, so
 * Supabase decides who is paying exactly as it would for a call from the
 * sender's browser.
 *
 * What the server adds is the part only it can know: that the two of them
 * are in the same place, standing close, that the receiver is taking Coin
 * at all, and which Supabase profile the raccoon in front of you really
 * belongs to. That last one is why a joining player's token is checked with
 * Supabase when they walk in — a profile id a client merely claimed would
 * let anybody steer somebody else's money to a stranger.
 *
 * Needs `SUPABASE_URL` and `SUPABASE_ANON_KEY` on the server: the project's
 * address and its public key, the same pair the client already ships. No
 * service key. Without them, sending Coin between players is refused as
 * `unavailable` and everything else works.
 */

import { z } from 'zod';
import { COIN_SEND } from '@roomate/content';
import { characterIdSchema, type CharacterId, type CoinRefusal, type Reach } from '@roomate/shared';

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
const balanceSchema = z.number().int().nonnegative();
const dealtSchema = z.object({ characterId: characterIdSchema.nullable() }).loose();
const errorSchema = z.object({ message: z.string().optional() }).loose();

/** Everything the rules need to decide, and nothing that could move money. */
export interface SendReview {
  readonly available: boolean;
  readonly fromId: string;
  readonly toId: string;
  /** False once the receiver has left the room. */
  readonly toPresent: boolean;
  readonly fromProfile: string | null;
  readonly toProfile: string | null;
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
  if (!review.available) return 'unavailable';
  if (review.fromId === review.toId) return 'self';
  if (!review.toPresent) return 'gone';
  if (review.fromProfile === null || review.toProfile === null) return 'sign-in';
  if (review.fromProfile === review.toProfile) return 'self';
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

/** Turn what `send_coin` raised into a refusal a player can read. */
export function refusalFromSupabase(status: number, message: string): CoinRefusal {
  if (status === 401 || /not signed in/i.test(message)) return 'sign-in';
  if (/not enough coin/i.test(message)) return 'short';
  if (/yourself/i.test(message)) return 'self';
  return 'failed';
}

export type SendOutcome =
  | { readonly ok: true; readonly balanceMinor: number }
  | { readonly ok: false; readonly code: CoinRefusal };

/** The server's two calls to Supabase, and nothing else. */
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

  /**
   * The raccoon this account was dealt by the spin, or null.
   *
   * Asked of Supabase's `spin_state` as the player, with their own token.
   * A signed-in player is drawn as the character the server dealt them,
   * whatever their client claimed on joining: the spin is decided on the
   * server so it cannot be rigged, and a room that believed the claim would
   * undo that (`docs/design/SPIN.md` §3). Null for a guest, a player who has
   * not spun yet, or any failure, and the claim then stands.
   */
  async dealtCharacter(token: string | undefined): Promise<CharacterId | null> {
    if (this.#link === null || token === undefined) return null;
    try {
      const response = await this.#fetch(`${this.#link.url}/rest/v1/rpc/spin_state`, {
        method: 'POST',
        headers: this.#headers(token),
        body: '{}',
        signal: AbortSignal.timeout(COIN_SEND.timeoutMs),
      });
      if (!response.ok) return null;
      const parsed = dealtSchema.safeParse(await response.json());
      return parsed.success ? parsed.data.characterId : null;
    } catch {
      return null;
    }
  }

  /** Call `send_coin` as the sender. The balance that comes back is Supabase's. */
  async send(token: string, toProfile: string, amountMinor: number): Promise<SendOutcome> {
    if (this.#link === null) return { ok: false, code: 'unavailable' };
    try {
      const response = await this.#fetch(`${this.#link.url}/rest/v1/rpc/send_coin`, {
        method: 'POST',
        headers: this.#headers(token),
        body: JSON.stringify({ to_profile: toProfile, amount_minor: amountMinor }),
        signal: AbortSignal.timeout(COIN_SEND.timeoutMs),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const error = errorSchema.safeParse(body);
        return {
          ok: false,
          code: refusalFromSupabase(
            response.status,
            error.success ? (error.data.message ?? '') : '',
          ),
        };
      }
      const balance = balanceSchema.safeParse(body);
      return balance.success
        ? { ok: true, balanceMinor: balance.data }
        : { ok: false, code: 'failed' };
    } catch {
      return { ok: false, code: 'failed' };
    }
  }
}
