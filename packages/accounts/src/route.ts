/**
 * The account routes: `POST /api/auth/<action>`.
 *
 * In order, before a field is read: method, origin, body size, the
 * address's own burst limit, then the body through its zod schema. Every
 * answer is JSON with `cache-control: no-store`.
 *
 * Three promises hold across every action:
 *
 * 1. **Nothing says whether an email has an account.** Signing up with a
 *    taken address looks the same on screen as with a new one (the inbox
 *    gets a "you already live here" note instead of a code, and a code row
 *    nobody can know is stored so the next screen behaves the same). Asking
 *    to reset an unknown address answers the same as a known one. A wrong
 *    code is always "That code didn't match", whatever the reason.
 * 2. **An email never leaves the server.** Sign-in by username is resolved
 *    to the address here, and only a session goes back.
 * 3. **Nothing is logged that matters.** One line per request: the action,
 *    the status and the time taken. Never an address, a code or a key.
 */

import { ACCOUNT_TUNING } from '@roomate/content';
import {
  ACCOUNT_ACTIONS,
  accountEmailSchema,
  loginBody,
  statusBody,
  resetFinishBody,
  resetStartBody,
  resetVerifyBody,
  signupStartBody,
  signupVerifyBody,
  usernameCheckBody,
  usernameClaimBody,
  type AccountAction,
  type AccountErrorAnswer,
  type SessionAnswer,
  type UsernameAnswer,
} from '@roomate/shared';
import { usernameCandidates, usernameKey, usernameProblem, type RandomIndex } from '@roomate/sim';
import type { z } from 'zod';
import {
  hashAddress,
  hashCode,
  hashesMatch,
  newCode,
  newGrant,
  newSalt,
  type CodePurpose,
} from './codes.js';
import { alreadyRegisteredEmail, codeEmail } from './email.js';
import { createLimiter, type Limiter } from './limits.js';
import type {
  AuthServer,
  CodeStore,
  Directory,
  IssuedSession,
  Mailer,
  OutgoingEmail,
} from './ports.js';
import { AuthBusy } from './ports.js';

export interface AccountsMetric {
  readonly action: string;
  readonly status: number;
  readonly ms: number;
}

export interface AccountsDeps {
  readonly codes: CodeStore;
  readonly directory: Directory;
  readonly auth: AuthServer;
  readonly mailer: Mailer;
  /** The secret the codes and addresses are hashed under. Never stored. */
  readonly pepper: string;
  readonly now: () => number;
  /** An integer from 0 to n - 1, from a crypto source in production. */
  readonly pick: RandomIndex;
  /**
   * Waits a little, so an answer that did no work (an address with no
   * account) takes about as long as one that did. A no-op in tests.
   */
  readonly pause: (ms: number) => Promise<void>;
  readonly metric?: (metric: AccountsMetric) => void;
}

const T = ACCOUNT_TUNING;
const MAX_BODY = 4_096;
const TOKEN_CACHE_MS = 60_000;
const TOKEN_CACHE_MAX = 2_000;

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

const STATUS: Readonly<Record<AccountErrorAnswer['error'], number>> = {
  invalid: 400,
  code: 400,
  expired: 410,
  credentials: 401,
  signedOut: 401,
  taken: 409,
  rate: 429,
  weakPassword: 422,
  unavailable: 503,
  server: 500,
};

function answer(body: object, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function refuse(body: AccountErrorAnswer): Response {
  const headers: Record<string, string> = { ...JSON_HEADERS };
  if (body.retryAfterS !== undefined) headers['retry-after'] = String(body.retryAfterS);
  return new Response(JSON.stringify(body), { status: STATUS[body.error], headers });
}

/** Thrown inside an action to end it with a refusal. */
class Refusal extends Error {
  constructor(readonly body: AccountErrorAnswer) {
    super(body.error);
  }
}

function addressOf(request: Request): string {
  const real = request.headers.get('x-real-ip');
  if (real !== null && real.trim() !== '') return real.trim();
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded === undefined || forwarded === '' ? 'unknown' : forwarded;
}

/** A browser on another site may not ask. A request with no Origin (a tool, a test) may. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function bearerOf(request: Request): string | null {
  const header = request.headers.get('authorization');
  const match =
    header === null ? null : /^Bearer\s+([A-Za-z0-9._~+/=-]{16,4096})$/.exec(header.trim());
  return match?.[1] ?? null;
}

async function readCapped(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY) return null;
  const text = await request.text();
  return text.length > MAX_BODY ? null : text;
}

function actionOf(request: Request): AccountAction | null {
  const last = new URL(request.url).pathname.replace(/\/+$/, '').split('/').pop() ?? '';
  return ACCOUNT_ACTIONS.find((action) => action === last) ?? null;
}

function parse<S extends z.ZodType>(schema: S, raw: unknown): z.infer<S> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new Refusal({ error: 'invalid' });
  return parsed.data;
}

function sessionBody(session: IssuedSession, username: string | null): SessionAnswer {
  return {
    session: { access_token: session.accessToken, refresh_token: session.refreshToken },
    username,
    raccoon: session.raccoon,
  };
}

/** The handler `api/auth/[action].ts` serves. */
export function createAccountsRoute(deps: AccountsDeps): (request: Request) => Promise<Response> {
  const minute = 60_000;
  const limiters: Readonly<Record<keyof typeof T.perMinute, Limiter>> = {
    send: createLimiter(T.perMinute.send, minute, deps.now),
    verify: createLimiter(T.perMinute.verify, minute, deps.now),
    check: createLimiter(T.perMinute.check, minute, deps.now),
    claim: createLimiter(T.perMinute.claim, minute, deps.now),
    login: createLimiter(T.perMinute.login, minute, deps.now),
  };
  const perIdentifier = createLimiter(T.loginPerIdentifierPer10Min, 10 * minute, deps.now);
  const tokens = new Map<string, { readonly id: string; readonly at: number }>();
  let readiness: { readonly ready: boolean; readonly at: number } | null = null;

  function limit(kind: keyof typeof T.perMinute, key: string): void {
    const wait = limiters[kind].hit(key);
    if (wait !== null) throw new Refusal({ error: 'rate', retryAfterS: wait });
  }

  /** Drops every cached token of a player, after their sessions were ended. */
  function forget(userId: string): void {
    for (const [token, entry] of tokens) if (entry.id === userId) tokens.delete(token);
  }

  async function signedInUser(request: Request): Promise<string> {
    const token = bearerOf(request);
    if (token === null) throw new Refusal({ error: 'signedOut' });
    const at = deps.now();
    const cached = tokens.get(token);
    if (cached !== undefined && at - cached.at < TOKEN_CACHE_MS) return cached.id;
    const user = await deps.auth.userOf(token);
    if (user === null) throw new Refusal({ error: 'signedOut' });
    if (tokens.size >= TOKEN_CACHE_MAX) tokens.clear();
    tokens.set(token, { id: user.id, at });
    return user.id;
  }

  /** An email for a username or an email, lower case; null for an unknown username. */
  async function emailFor(identifier: string): Promise<string | null> {
    if (identifier.includes('@')) {
      const parsed = accountEmailSchema.safeParse(identifier);
      return parsed.success ? parsed.data : null;
    }
    if (usernameProblem(identifier) !== null) return null;
    const email = await deps.directory.emailByUsername(usernameKey(identifier));
    return email === null ? null : email.toLowerCase();
  }

  /**
   * Stores a fresh code and sends the letter made from it. `letter` null
   * stores a code nobody is told, so the screens that follow behave the
   * same whether or not the address has an account.
   */
  async function issueCode(
    email: string,
    purpose: 'signup' | 'reset',
    ipHash: string,
    letter: ((code: string) => OutgoingEmail) | null,
  ): Promise<void> {
    const latest = await deps.codes.latest(email, purpose);
    if (latest !== null) {
      const since = deps.now() - latest.createdAtMs;
      const wait = T.resendAfterSeconds * 1000 - since;
      if (wait > 0) throw new Refusal({ error: 'rate', retryAfterS: Math.ceil(wait / 1000) });
    }
    const sends = await deps.codes.sendsInLastHour(email, ipHash);
    if (sends.email >= T.sendsPerEmailPerHour || sends.ip >= T.sendsPerAddressPerHour) {
      throw new Refusal({ error: 'rate', retryAfterS: 15 * 60 });
    }
    const code = newCode();
    const salt = newSalt();
    await deps.codes.issue({
      email,
      purpose,
      codeHash: hashCode(deps.pepper, salt, purpose, email, code),
      salt,
      ipHash,
      ttlSeconds: T.codeTtlSeconds,
    });
    if (letter === null) {
      await deps.pause(150 + deps.pick(200));
      return;
    }
    try {
      await deps.mailer.send(letter(code));
    } catch {
      throw new Refusal({ error: 'server' });
    }
  }

  /**
   * Spends one try on the newest code and says which row matched. The row is
   * used up by the caller only once the work it unlocks has succeeded, so a
   * refused password never costs the player their code.
   *
   * Tries are also capped per address per day across every code, so asking
   * for new codes never buys more guesses at a 4-digit number.
   */
  async function check(
    email: string,
    purpose: CodePurpose,
    typed: string,
    maxAttempts: number,
  ): Promise<string> {
    if (purpose !== 'reset_grant') {
      const today = await deps.codes.triesToday(email, purpose);
      if (today >= T.codeTriesPerEmailPerDay) {
        throw new Refusal({ error: 'rate', retryAfterS: 6 * 60 * 60 });
      }
    }
    const row = await deps.codes.latest(email, purpose);
    if (row === null) throw new Refusal({ error: purpose === 'reset_grant' ? 'expired' : 'code' });
    const tries = await deps.codes.takeAttempt(row.id, maxAttempts);
    if (tries === null) throw new Refusal({ error: 'expired' });
    const matches = hashesMatch(
      hashCode(deps.pepper, row.salt, purpose, email, typed),
      row.codeHash,
    );
    if (!matches) {
      const left = maxAttempts - tries;
      if (left <= 0) throw new Refusal({ error: 'expired' });
      throw new Refusal({ error: 'code', triesLeft: left });
    }
    return row.id;
  }

  async function spend(id: string): Promise<void> {
    if (!(await deps.codes.consume(id))) throw new Refusal({ error: 'expired' });
  }

  async function suggestionsFor(name: string): Promise<readonly string[]> {
    const candidates = usernameCandidates(name, deps.pick, 12);
    const taken = new Set(await deps.directory.takenAmong(candidates.map(usernameKey)));
    return candidates.filter((c) => !taken.has(usernameKey(c))).slice(0, T.usernameSuggestions);
  }

  async function judge(userId: string, raw: string): Promise<UsernameAnswer> {
    const username = raw.trim();
    const problem = usernameProblem(username);
    if (problem !== null) {
      const offer = problem === 'reserved' || problem === 'blocked' || problem === 'long';
      return {
        username,
        available: false,
        problem,
        suggestions: offer ? [...(await suggestionsFor(username))] : [],
      };
    }
    const key = usernameKey(username);
    const taken = await deps.directory.takenAmong([key]);
    if (!taken.includes(key)) return { username, available: true, problem: null, suggestions: [] };
    const own = await deps.directory.usernameOf(userId);
    if (own !== null && usernameKey(own) === key) {
      return { username, available: true, problem: null, suggestions: [] };
    }
    return {
      username,
      available: false,
      problem: 'taken',
      suggestions: [...(await suggestionsFor(username))],
    };
  }

  async function run(action: AccountAction, request: Request, raw: unknown): Promise<Response> {
    const address = addressOf(request);
    const ipHash = hashAddress(deps.pepper, address);
    const minutes = Math.round(T.codeTtlSeconds / 60);

    switch (action) {
      case 'status': {
        limit('check', address);
        parse(statusBody, raw);
        const at = deps.now();
        if (readiness === null || at - readiness.at > minute) {
          readiness = { ready: await deps.directory.ready(), at };
        }
        return answer({ ready: readiness.ready });
      }

      case 'signup-start': {
        limit('send', address);
        const { email } = parse(signupStartBody, raw);
        const existing = await deps.directory.userIdByEmail(email);
        await issueCode(email, 'signup', ipHash, (code) =>
          existing === null
            ? codeEmail(email, code, 'signup', minutes)
            : alreadyRegisteredEmail(email),
        );
        return answer({ ok: true, resendAfterS: T.resendAfterSeconds });
      }

      case 'signup-verify': {
        limit('verify', address);
        const body = parse(signupVerifyBody, raw);
        const id = await check(body.email, 'signup', body.code, T.codeMaxAttempts);
        const made = await deps.auth.createUser(body.email, body.password, body.raccoon ?? null);
        if (made === 'weak') throw new Refusal({ error: 'weakPassword' });
        if (made === 'exists') throw new Refusal({ error: 'code' });
        await spend(id);
        const session = await deps.auth.signIn(body.email, body.password, address);
        if (session === null) throw new Refusal({ error: 'server' });
        return answer(sessionBody(session, null));
      }

      case 'username-check': {
        limit('check', address);
        const { username } = parse(usernameCheckBody, raw);
        const userId = await signedInUser(request);
        return answer(await judge(userId, username));
      }

      case 'username-claim': {
        limit('claim', address);
        const { username } = parse(usernameClaimBody, raw);
        const userId = await signedInUser(request);
        const verdict = await judge(userId, username);
        if (verdict.problem === 'taken') {
          throw new Refusal({ error: 'taken', suggestions: verdict.suggestions });
        }
        if (!verdict.available) throw new Refusal({ error: 'invalid' });
        const claimed = await deps.directory.claim(userId, verdict.username);
        if (claimed === 'taken') {
          throw new Refusal({
            error: 'taken',
            suggestions: [...(await suggestionsFor(verdict.username))],
          });
        }
        return answer({ username: verdict.username });
      }

      case 'login': {
        limit('login', address);
        const body = parse(loginBody, raw);
        const wait = perIdentifier.hit(`${body.identifier.toLowerCase()}\u0000${ipHash}`);
        if (wait !== null) throw new Refusal({ error: 'rate', retryAfterS: wait });
        const email = await emailFor(body.identifier);
        if (email === null) {
          await deps.pause(150 + deps.pick(200));
          throw new Refusal({ error: 'credentials' });
        }
        const session = await deps.auth.signIn(email, body.password, address);
        if (session === null) throw new Refusal({ error: 'credentials' });
        return answer(sessionBody(session, await deps.directory.usernameOf(session.userId)));
      }

      case 'reset-start': {
        limit('send', address);
        const { identifier } = parse(resetStartBody, raw);
        if (identifier.includes('@') && !accountEmailSchema.safeParse(identifier).success) {
          throw new Refusal({ error: 'invalid' });
        }
        const email = await emailFor(identifier);
        if (email === null) {
          await deps.pause(150 + deps.pick(200));
          return answer({ ok: true, resendAfterS: T.resendAfterSeconds });
        }
        const userId = await deps.directory.userIdByEmail(email);
        await issueCode(
          email,
          'reset',
          ipHash,
          userId === null ? null : (code) => codeEmail(email, code, 'reset', minutes),
        );
        return answer({ ok: true, resendAfterS: T.resendAfterSeconds });
      }

      case 'reset-verify': {
        limit('verify', address);
        const body = parse(resetVerifyBody, raw);
        const email = await emailFor(body.identifier);
        if (email === null) throw new Refusal({ error: 'code' });
        await spend(await check(email, 'reset', body.code, T.codeMaxAttempts));
        const grant = newGrant();
        const salt = newSalt();
        await deps.codes.issue({
          email,
          purpose: 'reset_grant',
          codeHash: hashCode(deps.pepper, salt, 'reset_grant', email, grant),
          salt,
          ipHash,
          ttlSeconds: T.resetGrantTtlSeconds,
        });
        return answer({ grant });
      }

      case 'reset-finish': {
        limit('verify', address);
        const body = parse(resetFinishBody, raw);
        const email = await emailFor(body.identifier);
        if (email === null) throw new Refusal({ error: 'expired' });
        const grantId = await check(email, 'reset_grant', body.grant, T.resetGrantMaxAttempts);
        const userId = await deps.directory.userIdByEmail(email);
        if (userId === null) throw new Refusal({ error: 'expired' });
        if ((await deps.auth.setPassword(userId, body.password)) === 'weak') {
          throw new Refusal({ error: 'weakPassword' });
        }
        await spend(grantId);
        await deps.auth.endSessions(userId);
        forget(userId);
        const session = await deps.auth.signIn(email, body.password, address);
        if (session === null) throw new Refusal({ error: 'server' });
        return answer(sessionBody(session, await deps.directory.usernameOf(userId)));
      }
    }
  }

  return async (request: Request): Promise<Response> => {
    const started = deps.now();
    const action = actionOf(request);
    let response: Response;
    try {
      if (action === null) {
        response = answer({ error: 'invalid' }, 404);
      } else if (request.method !== 'POST') {
        response = new Response(JSON.stringify({ error: 'invalid' }), {
          status: 405,
          headers: { ...JSON_HEADERS, allow: 'POST' },
        });
      } else if (!sameOrigin(request)) {
        response = answer({ error: 'invalid' }, 403);
      } else {
        const text = await readCapped(request);
        if (text === null) throw new Refusal({ error: 'invalid' });
        let raw: unknown;
        try {
          raw = JSON.parse(text);
        } catch {
          throw new Refusal({ error: 'invalid' });
        }
        response = await run(action, request, raw);
      }
    } catch (error) {
      response =
        error instanceof Refusal
          ? refuse(error.body)
          : error instanceof AuthBusy
            ? refuse({ error: 'rate', retryAfterS: 30 })
            : refuse({ error: 'server' });
    }
    deps.metric?.({
      action: action ?? 'unknown',
      status: response.status,
      ms: deps.now() - started,
    });
    return response;
  };
}
