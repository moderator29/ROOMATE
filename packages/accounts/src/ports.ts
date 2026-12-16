/**
 * What the route needs from the world, as interfaces, so the handlers can be
 * tested with nothing real behind them: the code table, the auth server and
 * the mail sender.
 *
 * `supabase.ts` and `resend.ts` are the real ones; `memory.ts` is the
 * in-process stand-in the tests use.
 */

import type { CharacterId } from '@roomate/shared';
import type { CodePurpose } from './codes.js';

/** One stored code, as the route reads it back. */
export interface StoredCode {
  readonly id: string;
  readonly codeHash: string;
  readonly salt: string;
  readonly attempts: number;
  readonly createdAtMs: number;
  readonly expiresAtMs: number;
}

export interface NewCode {
  readonly email: string;
  readonly purpose: CodePurpose;
  readonly codeHash: string;
  readonly salt: string;
  readonly ipHash: string;
  readonly ttlSeconds: number;
}

export interface CodeStore {
  /** The newest unused, unexpired code for an address and purpose. */
  latest(email: string, purpose: CodePurpose): Promise<StoredCode | null>;
  /** Stores a code and retires every older one for the same address and purpose. */
  issue(code: NewCode): Promise<void>;
  /** Codes sent in the last hour, to this address and from this network address. */
  sendsInLastHour(email: string, ipHash: string): Promise<{ email: number; ip: number }>;
  /**
   * Counts one try against a code, atomically. The tries so far, or null when
   * the code is already dead (used, expired or out of tries).
   */
  takeAttempt(id: string, max: number): Promise<number | null>;
  /** Tries spent today on every code for this address and purpose. */
  triesToday(email: string, purpose: CodePurpose): Promise<number>;
  /** Marks a code used. False when somebody else used it first. */
  consume(id: string): Promise<boolean>;
}

export interface Directory {
  /** True when the database has the accounts migration applied. */
  ready(): Promise<boolean>;
  userIdByEmail(email: string): Promise<string | null>;
  emailByUsername(username: string): Promise<string | null>;
  usernameOf(userId: string): Promise<string | null>;
  /** Which of these lower-case keys are already somebody's username. */
  takenAmong(keys: readonly string[]): Promise<readonly string[]>;
  /** Gives a player a username. `taken` when the key is already held. */
  claim(userId: string, username: string): Promise<'ok' | 'taken'>;
}

/** The session the browser's client is handed. */
export interface IssuedSession {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly userId: string;
  readonly raccoon: CharacterId | null;
}

export interface AuthServer {
  /**
   * A new, already confirmed user. `exists` when the address is taken,
   * `weak` when the auth server refuses the password.
   */
  createUser(
    email: string,
    password: string,
    raccoon: CharacterId | null,
  ): Promise<{ readonly id: string } | 'exists' | 'weak'>;
  /** `weak` when the auth server refuses the password. */
  setPassword(userId: string, password: string): Promise<'ok' | 'weak'>;
  /** Signs the user out everywhere: every refresh token stops working. */
  endSessions(userId: string): Promise<void>;
  /**
   * The password grant. Null when the email and password do not match.
   * `clientAddress` is the player's, passed on so the auth server's per-address
   * limits count players, not this server. Throws `AuthBusy` when the auth
   * server is rate limiting.
   */
  signIn(email: string, password: string, clientAddress: string): Promise<IssuedSession | null>;
  /** Who a browser's access token belongs to, or null. */
  userOf(accessToken: string): Promise<{ readonly id: string } | null>;
}

export interface OutgoingEmail {
  readonly to: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

export interface Mailer {
  send(email: OutgoingEmail): Promise<void>;
}

/** The auth server said "too many requests": a wait, not a failure. */
export class AuthBusy extends Error {
  constructor() {
    super('auth server busy');
  }
}
