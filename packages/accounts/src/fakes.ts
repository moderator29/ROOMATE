/**
 * In-memory stand-ins for the code table, the directory, the auth server
 * and the mailer, with the same rules the SQL functions keep (newest code
 * wins, tries counted atomically, used codes stay used). The route's tests
 * run against these; nothing here reaches a network.
 */

import type { CharacterId } from '@roomate/shared';
import type { CodePurpose } from './codes.js';
import {
  AuthBusy,
  type AuthServer,
  type CodeStore,
  type Directory,
  type IssuedSession,
  type Mailer,
  type NewCode,
  type OutgoingEmail,
  type StoredCode,
} from './ports.js';

/** The one password the fake auth server calls too weak. */
export const FAKE_WEAK_PASSWORD = 'password1234';

interface CodeRow extends StoredCode {
  readonly email: string;
  readonly purpose: CodePurpose;
  readonly ipHash: string;
  consumed: boolean;
  attemptsTaken: number;
}

export interface FakeWorld {
  readonly codes: CodeStore;
  readonly directory: Directory;
  readonly auth: AuthServer;
  readonly mailer: Mailer;
  readonly sent: OutgoingEmail[];
  /** Users by email: id, password, raccoon. */
  readonly users: Map<string, { id: string; password: string; raccoon: CharacterId | null }>;
  /** Usernames by user id. */
  readonly usernames: Map<string, string>;
  /** Live refresh tokens by user id. */
  readonly sessions: Map<string, number>;
  /** The newest code row's tries, for a test to read. */
  readonly rows: () => readonly CodeRow[];
  /** Makes the next mail send fail. */
  failNextSend: boolean;
  /** Makes the next sign-in answer "too many requests". */
  busyNextSignIn: boolean;
  /** Access tokens the auth server no longer honours (sessions ended). */
  readonly tokensRevoked: Set<string>;
  /** The player address each sign-in was made for. */
  readonly signInAddresses: string[];
}

export function fakeWorld(now: () => number): FakeWorld {
  const rows: CodeRow[] = [];
  const users = new Map<string, { id: string; password: string; raccoon: CharacterId | null }>();
  const usernames = new Map<string, string>();
  const sessions = new Map<string, number>();
  const sent: OutgoingEmail[] = [];
  let nextId = 1;

  const codes: CodeStore = {
    latest(email, purpose) {
      const at = now();
      const live = rows
        .filter((r) => r.email === email && r.purpose === purpose && !r.consumed)
        .filter((r) => r.expiresAtMs > at);
      const row = live[live.length - 1];
      return Promise.resolve(row === undefined ? null : { ...row, attempts: row.attemptsTaken });
    },
    issue(code: NewCode) {
      for (const row of rows) {
        if (row.email === code.email && row.purpose === code.purpose) row.consumed = true;
      }
      const at = now();
      rows.push({
        id: `code-${String(nextId++)}`,
        email: code.email,
        purpose: code.purpose,
        ipHash: code.ipHash,
        codeHash: code.codeHash,
        salt: code.salt,
        attempts: 0,
        attemptsTaken: 0,
        createdAtMs: at,
        expiresAtMs: at + code.ttlSeconds * 1000,
        consumed: false,
      });
      return Promise.resolve();
    },
    sendsInLastHour(email, ipHash) {
      const since = now() - 3_600_000;
      const recent = rows.filter((r) => r.createdAtMs > since && r.purpose !== 'reset_grant');
      return Promise.resolve({
        email: recent.filter((r) => r.email === email).length,
        ip: recent.filter((r) => r.ipHash === ipHash).length,
      });
    },
    takeAttempt(id, max) {
      const row = rows.find((r) => r.id === id);
      if (row === undefined || row.consumed || row.expiresAtMs <= now()) {
        return Promise.resolve(null);
      }
      if (row.attemptsTaken >= max) return Promise.resolve(null);
      row.attemptsTaken += 1;
      return Promise.resolve(row.attemptsTaken);
    },
    triesToday(email, purpose) {
      const since = now() - 86_400_000;
      const today = rows.filter(
        (r) => r.email === email && r.purpose === purpose && r.createdAtMs > since,
      );
      return Promise.resolve(today.reduce((sum, r) => sum + r.attemptsTaken, 0));
    },
    consume(id) {
      const row = rows.find((r) => r.id === id);
      if (row === undefined || row.consumed) return Promise.resolve(false);
      row.consumed = true;
      return Promise.resolve(true);
    },
  };

  const idByEmail = (email: string): string | null => users.get(email)?.id ?? null;

  const directory: Directory = {
    ready: () => Promise.resolve(true),
    userIdByEmail: (email) => Promise.resolve(idByEmail(email)),
    emailByUsername(username) {
      for (const [id, name] of usernames) {
        if (name.toLowerCase() === username.toLowerCase()) {
          for (const [email, user] of users) if (user.id === id) return Promise.resolve(email);
        }
      }
      return Promise.resolve(null);
    },
    usernameOf: (userId) => Promise.resolve(usernames.get(userId) ?? null),
    takenAmong(keys) {
      const held = new Set([...usernames.values()].map((n) => n.toLowerCase()));
      return Promise.resolve(keys.filter((k) => held.has(k)));
    },
    claim(userId, username) {
      for (const [id, name] of usernames) {
        if (id !== userId && name.toLowerCase() === username.toLowerCase()) {
          return Promise.resolve('taken');
        }
      }
      usernames.set(userId, username);
      return Promise.resolve('ok');
    },
  };

  const issue = (email: string): IssuedSession => {
    const user = users.get(email);
    if (user === undefined) throw new Error('no such user');
    sessions.set(user.id, (sessions.get(user.id) ?? 0) + 1);
    return {
      accessToken: `access-token-for-${user.id}`,
      refreshToken: `refresh-${user.id}`,
      userId: user.id,
      raccoon: user.raccoon,
    };
  };

  const auth: AuthServer = {
    createUser(email, password, raccoon) {
      if (users.has(email)) return Promise.resolve('exists');
      if (password === FAKE_WEAK_PASSWORD) return Promise.resolve('weak');
      const id = `user-${String(users.size + 1)}`;
      users.set(email, { id, password, raccoon });
      return Promise.resolve({ id });
    },
    setPassword(userId, password) {
      if (password === FAKE_WEAK_PASSWORD) return Promise.resolve('weak');
      for (const user of users.values()) if (user.id === userId) user.password = password;
      return Promise.resolve('ok');
    },
    endSessions(userId) {
      sessions.set(userId, 0);
      return Promise.resolve();
    },
    signIn(email, password, clientAddress) {
      if (world.busyNextSignIn) {
        world.busyNextSignIn = false;
        return Promise.reject(new AuthBusy());
      }
      world.signInAddresses.push(clientAddress);
      const user = users.get(email);
      return Promise.resolve(user?.password === password ? issue(email) : null);
    },
    userOf(token) {
      if (world.tokensRevoked.has(token)) return Promise.resolve(null);
      const match = /^access-token-for-(.+)$/.exec(token);
      return Promise.resolve(match?.[1] === undefined ? null : { id: match[1] });
    },
  };

  const world: FakeWorld = {
    codes,
    directory,
    auth,
    sent,
    users,
    usernames,
    sessions,
    rows: () => rows,
    failNextSend: false,
    busyNextSignIn: false,
    signInAddresses: [],
    tokensRevoked: new Set(),
    mailer: {
      send(email) {
        if (world.failNextSend) {
          world.failNextSend = false;
          return Promise.reject(new Error('mail send failed: 500'));
        }
        sent.push(email);
        return Promise.resolve();
      },
    },
  };
  return world;
}

/** The code in the newest email to an address, read from its plain-text part. */
export function codeIn(world: FakeWorld, to: string): string {
  const mail = [...world.sent].reverse().find((m) => m.to === to);
  const match = mail === undefined ? null : /Your code: (\d{4})/.exec(mail.text);
  if (match?.[1] === undefined) throw new Error(`no code sent to ${to}`);
  return match[1];
}
