/**
 * The code table, the username directory and the auth server, as Supabase
 * serves them, over plain `fetch` (no SDK on the server).
 *
 * Two keys, two jobs:
 *
 * - The **service-role key** (`SUPABASE_SERVICE_ROLE_KEY`) calls the
 *   `accounts_*` functions of migration `20261216200000_roomate_accounts`,
 *   which are executable by the service role and nobody else, and the auth
 *   server's admin endpoints (create a confirmed user, set a password). It
 *   is read only by this route, on the server; it never reaches a browser
 *   and is never logged (`docs/DECISIONS.md`, 16 December, lane 7).
 * - The **publishable key** does the one thing a browser could do itself:
 *   the password grant, and reading who a token belongs to.
 */

import { characterIdSchema, type CharacterId } from '@roomate/shared';
import { z } from 'zod';
import type { CodePurpose } from './codes.js';
import {
  AuthBusy,
  type AuthServer,
  type CodeStore,
  type Directory,
  type IssuedSession,
  type StoredCode,
} from './ports.js';
import type { Fetch } from './resend.js';

export interface SupabaseAdminTarget {
  /** The project address, e.g. `https://xyz.supabase.co`, no slash at the end. */
  readonly url: string;
  readonly serviceKey: string;
  readonly publishableKey: string;
  readonly fetch: Fetch;
}

const CALL_TIMEOUT_MS = 5_000;

class SupabaseCallFailed extends Error {
  readonly status: number;
  constructor(what: string, status: number) {
    super(`${what} failed: ${String(status)}`);
    this.status = status;
  }
}

/**
 * A secret key (`sb_secret_…`) lets the auth server trust the player address
 * this route forwards, so its per-address sign-in limit counts players rather
 * than this server. A legacy service-role key cannot, and the header is left
 * off. The dashboard's IP address forwarding setting must also be on.
 */
const IP_SHAPE = /^[0-9A-Fa-f:.]{2,45}$/;

function forwardsAddresses(target: SupabaseAdminTarget): boolean {
  return target.serviceKey.startsWith('sb_secret_');
}

function serviceHeaders(target: SupabaseAdminTarget): Record<string, string> {
  return {
    apikey: target.serviceKey,
    authorization: `Bearer ${target.serviceKey}`,
    'content-type': 'application/json',
  };
}

async function rpc(target: SupabaseAdminTarget, fn: string, args: object): Promise<unknown> {
  const response = await target.fetch(`${target.url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: serviceHeaders(target),
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  });
  if (!response.ok) throw new SupabaseCallFailed(fn, response.status);
  const text = await response.text();
  return text === '' ? null : (JSON.parse(text) as unknown);
}

const codeRowSchema = z.object({
  id: z.string(),
  code_hash: z.string(),
  salt: z.string(),
  attempts: z.number().int(),
  created_at: z.string(),
  expires_at: z.string(),
});

const sendsSchema = z.object({ email: z.number().int(), ip: z.number().int() });

/** The code table, through its service-role functions. */
export function supabaseCodeStore(target: SupabaseAdminTarget): CodeStore {
  return {
    async latest(email: string, purpose: CodePurpose): Promise<StoredCode | null> {
      const rows = z
        .array(codeRowSchema)
        .parse(await rpc(target, 'accounts_latest_code', { p_email: email, p_purpose: purpose }));
      const row = rows[0];
      if (row === undefined) return null;
      return {
        id: row.id,
        codeHash: row.code_hash,
        salt: row.salt,
        attempts: row.attempts,
        createdAtMs: Date.parse(row.created_at),
        expiresAtMs: Date.parse(row.expires_at),
      };
    },
    async issue(code): Promise<void> {
      await rpc(target, 'accounts_issue_code', {
        p_email: code.email,
        p_purpose: code.purpose,
        p_code_hash: code.codeHash,
        p_salt: code.salt,
        p_ip_hash: code.ipHash,
        p_ttl_seconds: code.ttlSeconds,
      });
    },
    async sendsInLastHour(email: string, ipHash: string): Promise<{ email: number; ip: number }> {
      return sendsSchema.parse(
        await rpc(target, 'accounts_sends_last_hour', { p_email: email, p_ip_hash: ipHash }),
      );
    },
    async takeAttempt(id: string, max: number): Promise<number | null> {
      return z
        .number()
        .int()
        .nullable()
        .parse(await rpc(target, 'accounts_take_attempt', { p_id: id, p_max: max }));
    },
    async triesToday(email: string, purpose: CodePurpose): Promise<number> {
      return z
        .number()
        .int()
        .parse(await rpc(target, 'accounts_tries_today', { p_email: email, p_purpose: purpose }));
    },
    async consume(id: string): Promise<boolean> {
      return z.boolean().parse(await rpc(target, 'accounts_consume_code', { p_id: id }));
    },
  };
}

const maybeText = z.string().nullable();

/** Who is who: addresses, usernames and claims, through service-role functions. */
export function supabaseDirectory(target: SupabaseAdminTarget): Directory {
  return {
    async ready(): Promise<boolean> {
      try {
        await rpc(target, 'accounts_username_of', {
          p_user: '00000000-0000-0000-0000-000000000000',
        });
        return true;
      } catch (error) {
        // Only a missing function (migration not applied) means "not set up".
        // Anything else is a blip, and the caller asks again later.
        if (error instanceof SupabaseCallFailed && error.status === 404) return false;
        throw error;
      }
    },
    async userIdByEmail(email: string): Promise<string | null> {
      return maybeText.parse(await rpc(target, 'accounts_user_id_by_email', { p_email: email }));
    },
    async emailByUsername(username: string): Promise<string | null> {
      return maybeText.parse(
        await rpc(target, 'accounts_email_by_username', { p_username: username }),
      );
    },
    async usernameOf(userId: string): Promise<string | null> {
      return maybeText.parse(await rpc(target, 'accounts_username_of', { p_user: userId }));
    },
    async takenAmong(keys: readonly string[]): Promise<readonly string[]> {
      if (keys.length === 0) return [];
      return z
        .array(z.string())
        .parse(await rpc(target, 'accounts_usernames_taken', { p_keys: keys }));
    },
    async claim(userId: string, username: string): Promise<'ok' | 'taken'> {
      const result = z
        .enum(['ok', 'taken', 'invalid', 'missing'])
        .parse(
          await rpc(target, 'accounts_claim_username', { p_user: userId, p_username: username }),
        );
      if (result === 'ok' || result === 'taken') return result;
      throw new Error(`username claim refused: ${result}`);
    },
  };
}

const userSchema = z.object({ id: z.string().min(1) }).loose();

const grantSchema = z.object({
  access_token: z.string().min(16),
  refresh_token: z.string().min(1),
  user: z
    .object({
      id: z.string().min(1),
      user_metadata: z.object({ raccoon: z.unknown().optional() }).loose().optional(),
    })
    .loose(),
});

const errorSchema = z
  .object({ error_code: z.string().optional(), code: z.union([z.string(), z.number()]).optional() })
  .loose();

function raccoonOf(value: unknown): CharacterId | null {
  const parsed = characterIdSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** The auth server: users, passwords and sessions. */
export function supabaseAuthServer(target: SupabaseAdminTarget): AuthServer {
  const auth = `${target.url}/auth/v1`;
  const publicHeaders = {
    apikey: target.publishableKey,
    'content-type': 'application/json',
  };
  return {
    async createUser(email, password, raccoon) {
      const response = await target.fetch(`${auth}/admin/users`, {
        method: 'POST',
        headers: serviceHeaders(target),
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: raccoon === null ? {} : { raccoon },
        }),
        signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      });
      if (response.ok) return { id: userSchema.parse(await response.json()).id };
      const body = errorSchema.safeParse(await response.json().catch(() => ({})));
      const code = body.success ? body.data.error_code : undefined;
      if (response.status === 422 && (code === 'email_exists' || code === 'user_already_exists')) {
        return 'exists';
      }
      if (response.status === 422 && code === 'weak_password') return 'weak';
      throw new SupabaseCallFailed('create user', response.status);
    },

    async setPassword(userId, password) {
      const response = await target.fetch(`${auth}/admin/users/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers: serviceHeaders(target),
        body: JSON.stringify({ password }),
        signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      });
      if (response.ok) return 'ok';
      const body = errorSchema.safeParse(await response.json().catch(() => ({})));
      if (response.status === 422 && body.success && body.data.error_code === 'weak_password') {
        return 'weak';
      }
      throw new SupabaseCallFailed('set password', response.status);
    },

    async endSessions(userId) {
      await rpc(target, 'accounts_end_sessions', { p_user: userId });
    },

    async signIn(email, password, clientAddress): Promise<IssuedSession | null> {
      const headers =
        forwardsAddresses(target) && IP_SHAPE.test(clientAddress)
          ? {
              apikey: target.serviceKey,
              'content-type': 'application/json',
              'sb-forwarded-for': clientAddress,
            }
          : publicHeaders;
      const response = await target.fetch(`${auth}/token?grant_type=password`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ email, password }),
        signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      });
      if (response.status === 400) return null;
      if (response.status === 429) throw new AuthBusy();
      if (!response.ok) throw new SupabaseCallFailed('sign in', response.status);
      const grant = grantSchema.parse(await response.json());
      return {
        accessToken: grant.access_token,
        refreshToken: grant.refresh_token,
        userId: grant.user.id,
        raccoon: raccoonOf(grant.user.user_metadata?.raccoon),
      };
    },

    async userOf(accessToken) {
      const response = await target.fetch(`${auth}/user`, {
        method: 'GET',
        headers: { apikey: target.publishableKey, authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      });
      if (response.status === 401 || response.status === 403) return null;
      if (!response.ok) throw new SupabaseCallFailed('read user', response.status);
      return { id: userSchema.parse(await response.json()).id };
    },
  };
}
