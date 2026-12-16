import { describe, expect, it } from 'vitest';
import { ACCOUNT_TUNING } from '@roomate/content';
import {
  accountErrorAnswer,
  codeSentAnswer,
  resetGrantAnswer,
  sessionAnswer,
  usernameAnswer,
} from '@roomate/shared';
import { codeIn, FAKE_WEAK_PASSWORD, fakeWorld, type FakeWorld } from './fakes.js';
import { createAccountsRoute, type AccountsMetric } from './route.js';

const ORIGIN = 'https://getroomate.app';

interface Rig {
  readonly world: FakeWorld;
  readonly call: (action: string, body: unknown, init?: CallInit) => Promise<Response>;
  readonly advance: (ms: number) => void;
  readonly metrics: AccountsMetric[];
}

interface CallInit {
  readonly token?: string;
  readonly ip?: string;
  readonly origin?: string;
  readonly method?: string;
  readonly raw?: string;
}

function rig(): Rig {
  let clock = 1_800_000_000_000;
  const now = (): number => clock;
  const world = fakeWorld(now);
  const metrics: AccountsMetric[] = [];
  let seed = 7;
  const route = createAccountsRoute({
    codes: world.codes,
    directory: world.directory,
    auth: world.auth,
    mailer: world.mailer,
    pepper: 'test-pepper-not-a-secret',
    now,
    pick: (n) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % Math.max(1, n);
    },
    pause: () => Promise.resolve(),
    metric: (m) => metrics.push(m),
  });
  return {
    world,
    metrics,
    advance: (ms) => {
      clock += ms;
    },
    call: (action, body, init = {}) => {
      const headers: Record<string, string> = {
        'content-type': 'application/json',
        origin: init.origin ?? ORIGIN,
        'x-real-ip': init.ip ?? '203.0.113.9',
      };
      if (init.token !== undefined) headers['authorization'] = `Bearer ${init.token}`;
      const method = init.method ?? 'POST';
      return route(
        new Request(`${ORIGIN}/api/auth/${action}`, {
          method,
          headers,
          ...(method === 'GET' ? {} : { body: init.raw ?? JSON.stringify(body) }),
        }),
      );
    },
  };
}

async function error(response: Response): Promise<ReturnType<typeof accountErrorAnswer.parse>> {
  return accountErrorAnswer.parse(await response.json());
}

const EMAIL = 'pebble@example.com';
const PASSWORD = 'bins-at-midnight';

async function signedUp(r: Rig, email = EMAIL): Promise<string> {
  await r.call('signup-start', { email });
  const code = codeIn(r.world, email);
  const response = await r.call('signup-verify', { email, code, password: PASSWORD });
  expect(response.status).toBe(200);
  return sessionAnswer.parse(await response.json()).session.access_token;
}

describe('sign up with a 4-digit code', () => {
  it('sends a code, and the right code makes a confirmed account and a session', async () => {
    const r = rig();
    const start = await r.call('signup-start', { email: '  Pebble@Example.com ' });
    expect(start.status).toBe(200);
    expect(codeSentAnswer.parse(await start.json()).resendAfterS).toBe(30);
    expect(r.world.sent).toHaveLength(1);
    const mail = r.world.sent[0];
    expect(mail?.to).toBe(EMAIL);
    const code = codeIn(r.world, EMAIL);
    expect(code).toMatch(/^\d{4}$/);

    const verify = await r.call('signup-verify', {
      email: EMAIL,
      code,
      password: PASSWORD,
      raccoon: 'boss',
    });
    expect(verify.status).toBe(200);
    const body = sessionAnswer.parse(await verify.json());
    expect(body.username).toBeNull();
    expect(body.raccoon).toBe('boss');
    expect(r.world.users.get(EMAIL)?.raccoon).toBe('boss');
  });

  it('stores only a hash: the code is nowhere in the table', async () => {
    const r = rig();
    await r.call('signup-start', { email: EMAIL });
    const code = codeIn(r.world, EMAIL);
    const row = r.world.rows()[0];
    expect(row?.codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(r.world.rows())).not.toContain(`"${code}"`);
  });

  it('a wrong code says it did not match and counts down, then the code dies at five', async () => {
    const r = rig();
    await r.call('signup-start', { email: EMAIL });
    const code = codeIn(r.world, EMAIL);
    const wrong = code === '0000' ? '1111' : '0000';
    for (let left = 4; left >= 1; left -= 1) {
      const response = await r.call('signup-verify', {
        email: EMAIL,
        code: wrong,
        password: PASSWORD,
      });
      expect(response.status).toBe(400);
      expect(await error(response)).toEqual({ error: 'code', triesLeft: left });
    }
    const fifth = await r.call('signup-verify', { email: EMAIL, code: wrong, password: PASSWORD });
    expect((await error(fifth)).error).toBe('expired');
    /* Even the right code is dead now. */
    const late = await r.call('signup-verify', { email: EMAIL, code, password: PASSWORD });
    expect((await error(late)).error).toBe('expired');
    expect(r.world.users.size).toBe(0);
  });

  it('a code runs out after ten minutes', async () => {
    const r = rig();
    await r.call('signup-start', { email: EMAIL });
    const code = codeIn(r.world, EMAIL);
    r.advance(ACCOUNT_TUNING.codeTtlSeconds * 1000 + 1);
    const response = await r.call('signup-verify', { email: EMAIL, code, password: PASSWORD });
    expect(response.status).toBe(400);
    expect((await error(response)).error).toBe('code');
  });

  it('a code works once', async () => {
    const r = rig();
    await signedUp(r);
    const again = await r.call('signup-verify', {
      email: EMAIL,
      code: codeIn(r.world, EMAIL),
      password: PASSWORD,
    });
    expect([400, 410]).toContain(again.status);
  });

  it('a resend waits 30 seconds, and the new code replaces the old one', async () => {
    const r = rig();
    await r.call('signup-start', { email: EMAIL });
    const first = codeIn(r.world, EMAIL);
    const early = await r.call('signup-start', { email: EMAIL });
    expect(early.status).toBe(429);
    const refused = await error(early);
    expect(refused.error).toBe('rate');
    expect(refused.retryAfterS).toBeGreaterThan(0);
    expect(refused.retryAfterS).toBeLessThanOrEqual(30);
    expect(early.headers.get('retry-after')).toBe(String(refused.retryAfterS));

    r.advance(30_001);
    expect((await r.call('signup-start', { email: EMAIL })).status).toBe(200);
    const second = codeIn(r.world, EMAIL);
    if (first !== second) {
      const old = await r.call('signup-verify', { email: EMAIL, code: first, password: PASSWORD });
      expect(old.status).toBe(400);
    }
    const fresh = await r.call('signup-verify', { email: EMAIL, code: second, password: PASSWORD });
    expect(fresh.status).toBe(200);
  });

  it('caps codes per address per hour', async () => {
    const r = rig();
    for (let i = 0; i < ACCOUNT_TUNING.sendsPerEmailPerHour; i += 1) {
      expect(
        (await r.call('signup-start', { email: EMAIL }, { ip: `198.51.100.${String(i)}` })).status,
      ).toBe(200);
      r.advance(31_000);
    }
    const over = await r.call('signup-start', { email: EMAIL }, { ip: '198.51.100.99' });
    expect(over.status).toBe(429);
  });

  it('caps codes per network address per hour, across emails', async () => {
    const r = rig();
    let refused = 0;
    for (let i = 0; i < ACCOUNT_TUNING.sendsPerAddressPerHour + 2; i += 1) {
      const response = await r.call('signup-start', { email: `p${String(i)}@example.com` });
      if (response.status === 429) refused += 1;
      r.advance(11_000);
    }
    expect(refused).toBeGreaterThan(0);
  });

  it('a burst from one address is stopped before the database is asked', async () => {
    const r = rig();
    const answers: number[] = [];
    for (let i = 0; i < ACCOUNT_TUNING.perMinute.send + 1; i += 1) {
      answers.push((await r.call('signup-start', { email: `b${String(i)}@example.com` })).status);
    }
    expect(answers.at(-1)).toBe(429);
  });

  it('a taken email looks the same on screen, and its owner is told by email instead', async () => {
    const r = rig();
    await signedUp(r);
    r.advance(31_000);
    const start = await r.call('signup-start', { email: EMAIL }, { ip: '192.0.2.1' });
    expect(start.status).toBe(200);
    expect(codeSentAnswer.parse(await start.json()).resendAfterS).toBe(30);
    const last = r.world.sent.at(-1);
    expect(last?.subject).toBe('You already have a ROOMATE account');
    expect(last?.text).not.toMatch(/Your code/);
    /* And any code typed next is simply a code that didn't match. */
    const verify = await r.call('signup-verify', {
      email: EMAIL,
      code: '1234',
      password: PASSWORD,
    });
    expect(verify.status).toBe(400);
    expect((await error(verify)).error).toBe('code');
  });

  it('refuses a bad email or a short password before anything is sent', async () => {
    const r = rig();
    expect((await r.call('signup-start', { email: 'not-an-email' })).status).toBe(400);
    expect((await r.call('signup-start', { email: EMAIL, extra: 1 })).status).toBe(400);
    expect(
      (await r.call('signup-verify', { email: EMAIL, code: '1234', password: 'short' })).status,
    ).toBe(400);
    expect(r.world.sent).toHaveLength(0);
  });

  it('a mail that fails to send is a friendly server error, never a stack', async () => {
    const r = rig();
    r.world.failNextSend = true;
    const response = await r.call('signup-start', { email: EMAIL });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'server' });
  });
});

describe('a password the auth server refuses', () => {
  it('keeps the sign-up code, so a stronger password can use it', async () => {
    const r = rig();
    await r.call('signup-start', { email: EMAIL });
    const code = codeIn(r.world, EMAIL);
    const weak = await r.call('signup-verify', {
      email: EMAIL,
      code,
      password: FAKE_WEAK_PASSWORD,
    });
    expect(weak.status).toBe(422);
    expect((await error(weak)).error).toBe('weakPassword');
    expect(r.world.users.has(EMAIL)).toBe(false);
    const fine = await r.call('signup-verify', { email: EMAIL, code, password: PASSWORD });
    expect(fine.status).toBe(200);
  });

  it('a password over 72 bytes is refused even when it is under 72 characters', async () => {
    const r = rig();
    await r.call('signup-start', { email: EMAIL });
    const code = codeIn(r.world, EMAIL);
    const long = await r.call('signup-verify', { email: EMAIL, code, password: 'é'.repeat(40) });
    expect(long.status).toBe(400);
    expect((await error(long)).error).toBe('invalid');
  });
});

describe('usernames', () => {
  it('checks a name live, offers free names when it is taken, and claims it', async () => {
    const r = rig();
    const token = await signedUp(r);
    const free = await r.call('username-check', { username: 'SnackBandit' }, { token });
    expect(usernameAnswer.parse(await free.json())).toEqual({
      username: 'SnackBandit',
      available: true,
      problem: null,
      suggestions: [],
    });
    const claim = await r.call('username-claim', { username: 'SnackBandit' }, { token });
    expect(claim.status).toBe(200);
    expect(await claim.json()).toEqual({ username: 'SnackBandit' });

    const other = await signedUp(r, 'rival@example.com');
    const taken = usernameAnswer.parse(
      await (await r.call('username-check', { username: 'snackbandit' }, { token: other })).json(),
    );
    expect(taken.available).toBe(false);
    expect(taken.problem).toBe('taken');
    expect(taken.suggestions.length).toBeGreaterThanOrEqual(3);
    expect(taken.suggestions.length).toBeLessThanOrEqual(4);
    for (const name of taken.suggestions) expect(name.toLowerCase()).not.toBe('snackbandit');

    const lost = await r.call('username-claim', { username: 'SNACKBANDIT' }, { token: other });
    expect(lost.status).toBe(409);
    const refused = await error(lost);
    expect(refused.error).toBe('taken');
    expect(refused.suggestions?.length).toBeGreaterThan(0);
  });

  it('a player re-checking their own name is told it is theirs', async () => {
    const r = rig();
    const token = await signedUp(r);
    await r.call('username-claim', { username: 'Pebble' }, { token });
    const again = usernameAnswer.parse(
      await (await r.call('username-check', { username: 'pebble' }, { token })).json(),
    );
    expect(again.available).toBe(true);
  });

  it('names the problem with a name, and offers names for a reserved one', async () => {
    const r = rig();
    const token = await signedUp(r);
    const check = async (username: string): Promise<ReturnType<typeof usernameAnswer.parse>> =>
      usernameAnswer.parse(await (await r.call('username-check', { username }, { token })).json());
    expect((await check('ab')).problem).toBe('short');
    expect((await check('has space')).problem).toBe('chars');
    expect((await check('.dotty')).problem).toBe('dots');
    const reserved = await check('admin');
    expect(reserved.problem).toBe('reserved');
    expect(reserved.suggestions.length).toBeGreaterThan(0);
    const blocked = await check('fuckface');
    expect(blocked.problem).toBe('blocked');
    for (const name of blocked.suggestions) expect(name).not.toMatch(/fuck/i);
    const claim = await r.call('username-claim', { username: 'admin' }, { token });
    expect(claim.status).toBe(400);
  });

  it('needs a signed-in player', async () => {
    const r = rig();
    const anonymous = await r.call('username-check', { username: 'Pebble' });
    expect(anonymous.status).toBe(401);
    expect((await error(anonymous)).error).toBe('signedOut');
    const forged = await r.call(
      'username-check',
      { username: 'Pebble' },
      { token: 'x'.repeat(40) },
    );
    expect(forged.status).toBe(401);
  });
});

describe('sign in with a username or an email', () => {
  it('signs in by email and by username, any case, and never sends the email back', async () => {
    const r = rig();
    const token = await signedUp(r);
    await r.call('username-claim', { username: 'Pebble' }, { token });

    const byEmail = await r.call('login', { identifier: 'PEBBLE@example.com', password: PASSWORD });
    expect(byEmail.status).toBe(200);
    expect(sessionAnswer.parse(await byEmail.json()).username).toBe('Pebble');

    const byName = await r.call('login', { identifier: 'pebble', password: PASSWORD });
    expect(byName.status).toBe(200);
    const text = await byName.text();
    expect(text).not.toContain(EMAIL);
    expect(sessionAnswer.parse(JSON.parse(text)).username).toBe('Pebble');
  });

  it('a wrong password and an unknown name are the same answer', async () => {
    const r = rig();
    await signedUp(r);
    const wrong = await r.call('login', { identifier: EMAIL, password: 'nope-nope-nope' });
    const nobody = await r.call('login', { identifier: 'nobody_here', password: PASSWORD });
    const noEmail = await r.call('login', { identifier: 'who@example.com', password: PASSWORD });
    for (const response of [wrong, nobody, noEmail]) {
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: 'credentials' });
    }
  });

  it('slows down guessing at one name from one place, without locking its owner out', async () => {
    const r = rig();
    await signedUp(r);
    const statuses: number[] = [];
    for (let i = 0; i < ACCOUNT_TUNING.loginPerIdentifierPer10Min + 1; i += 1) {
      statuses.push(
        (
          await r.call(
            'login',
            { identifier: EMAIL, password: 'wrong-password' },
            { ip: '198.51.100.4' },
          )
        ).status,
      );
    }
    expect(statuses.at(-1)).toBe(429);
    const owner = await r.call('login', { identifier: EMAIL, password: PASSWORD });
    expect(owner.status).toBe(200);
  });

  it('passes the player address on to the auth server', async () => {
    const r = rig();
    await signedUp(r);
    await r.call('login', { identifier: EMAIL, password: PASSWORD }, { ip: '198.51.100.7' });
    expect(r.world.signInAddresses.at(-1)).toBe('198.51.100.7');
  });

  it('a busy auth server is a wait, not a failure', async () => {
    const r = rig();
    await signedUp(r);
    r.world.busyNextSignIn = true;
    const busy = await r.call('login', { identifier: EMAIL, password: PASSWORD });
    expect(busy.status).toBe(429);
    expect((await error(busy)).error).toBe('rate');
  });
});

describe('forgot password with a 4-digit code', () => {
  it('code, then a grant, then a new password signs in and ends old sessions', async () => {
    const r = rig();
    const token = await signedUp(r);
    await r.call('username-claim', { username: 'Pebble' }, { token });
    r.advance(31_000);

    const start = await r.call('reset-start', { identifier: 'pebble' });
    expect(start.status).toBe(200);
    expect(r.world.sent.at(-1)?.subject).toMatch(/reset code/);
    const code = codeIn(r.world, EMAIL);

    const verify = await r.call('reset-verify', { identifier: 'Pebble', code });
    expect(verify.status).toBe(200);
    const { grant } = resetGrantAnswer.parse(await verify.json());

    const finish = await r.call('reset-finish', {
      identifier: 'Pebble',
      grant,
      password: 'a-brand-new-one',
    });
    expect(finish.status).toBe(200);
    expect(sessionAnswer.parse(await finish.json()).username).toBe('Pebble');
    expect(r.world.users.get(EMAIL)?.password).toBe('a-brand-new-one');
    /* Everything older was ended; only the session just handed back is live. */
    expect(r.world.sessions.get('user-1')).toBe(1);

    const reuse = await r.call('reset-finish', {
      identifier: 'Pebble',
      grant,
      password: 'another-one-1',
    });
    expect(reuse.status).toBe(410);
  });

  it('an unknown address answers exactly like a known one, and sends nothing', async () => {
    const r = rig();
    const before = r.world.sent.length;
    const unknown = await r.call('reset-start', { identifier: 'ghost@example.com' });
    expect(unknown.status).toBe(200);
    expect(codeSentAnswer.parse(await unknown.json())).toEqual({ ok: true, resendAfterS: 30 });
    expect(r.world.sent.length).toBe(before);
    const verify = await r.call('reset-verify', { identifier: 'ghost@example.com', code: '1234' });
    expect(verify.status).toBe(400);
    expect((await error(verify)).error).toBe('code');
  });

  it('a password the auth server refuses keeps the grant, and the next one works', async () => {
    const r = rig();
    await signedUp(r);
    r.advance(31_000);
    await r.call('reset-start', { identifier: EMAIL });
    const verify = await r.call('reset-verify', {
      identifier: EMAIL,
      code: codeIn(r.world, EMAIL),
    });
    const { grant } = resetGrantAnswer.parse(await verify.json());
    const weak = await r.call('reset-finish', {
      identifier: EMAIL,
      grant,
      password: FAKE_WEAK_PASSWORD,
    });
    expect(weak.status).toBe(422);
    expect((await error(weak)).error).toBe('weakPassword');
    const fine = await r.call('reset-finish', {
      identifier: EMAIL,
      grant,
      password: 'a-brand-new-one',
    });
    expect(fine.status).toBe(200);
  });

  it('ends the cached sign-in of a player whose password was reset', async () => {
    const r = rig();
    const token = await signedUp(r);
    expect((await r.call('username-check', { username: 'pebble' }, { token })).status).toBe(200);
    r.advance(31_000);
    await r.call('reset-start', { identifier: EMAIL });
    const verify = await r.call('reset-verify', {
      identifier: EMAIL,
      code: codeIn(r.world, EMAIL),
    });
    const { grant } = resetGrantAnswer.parse(await verify.json());
    await r.call('reset-finish', { identifier: EMAIL, grant, password: 'a-brand-new-one' });
    r.world.tokensRevoked.add(token);
    const after = await r.call('username-check', { username: 'pebble' }, { token });
    expect(after.status).toBe(401);
  });

  it('new codes never buy more guesses: tries are capped per address per day', async () => {
    const r = rig();
    await signedUp(r);
    let last: Response | null = null;
    for (let round = 0; round < 4; round += 1) {
      r.advance(31_000);
      await r.call('reset-start', { identifier: EMAIL }, { ip: `192.0.2.${String(round)}` });
      const real = codeIn(r.world, EMAIL);
      const wrong = real === '0000' ? '1111' : '0000';
      for (let i = 0; i < 4; i += 1) {
        last = await r.call(
          'reset-verify',
          { identifier: EMAIL, code: wrong },
          { ip: `192.0.2.${String(round)}` },
        );
      }
    }
    expect(last?.status).toBe(429);
    const right = await r.call(
      'reset-verify',
      { identifier: EMAIL, code: codeIn(r.world, EMAIL) },
      { ip: '192.0.2.9' },
    );
    expect(right.status).toBe(429);
  });

  it('a forged grant is refused', async () => {
    const r = rig();
    await signedUp(r);
    const forged = await r.call('reset-finish', {
      identifier: EMAIL,
      grant: 'A'.repeat(43),
      password: 'a-brand-new-one',
    });
    expect(forged.status).toBe(410);
    expect(r.world.users.get(EMAIL)?.password).toBe(PASSWORD);
  });
});

describe('the door itself', () => {
  it('answers POST only, from the same site only, to known actions only', async () => {
    const r = rig();
    expect((await r.call('signup-start', null, { method: 'GET' })).status).toBe(405);
    expect(
      (await r.call('signup-start', { email: EMAIL }, { origin: 'https://evil.example' })).status,
    ).toBe(403);
    expect((await r.call('drop-tables', { email: EMAIL })).status).toBe(404);
    expect((await r.call('signup-start', null, { raw: '{not json' })).status).toBe(400);
    expect((await r.call('signup-start', null, { raw: 'x'.repeat(5000) })).status).toBe(400);
  });

  it('logs the action, status and time, never an address or a code', async () => {
    const r = rig();
    await r.call('signup-start', { email: EMAIL });
    expect(r.metrics).toEqual([{ action: 'signup-start', status: 200, ms: 0 }]);
    expect(JSON.stringify(r.metrics)).not.toContain('pebble');
  });
});

describe('status', () => {
  it('says whether sign-in works here', async () => {
    const r = rig();
    const response = await r.call('status', {});
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ready: true });
  });
});
