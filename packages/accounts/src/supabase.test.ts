import { describe, expect, it } from 'vitest';
import { supabaseAuthServer, supabaseCodeStore, supabaseDirectory } from './supabase.js';

/** A request body the tests sent, as text. */
function bodyText(init: RequestInit | undefined): string {
  return typeof init?.body === 'string' ? init.body : '';
}

interface Seen {
  readonly url: string;
  readonly init: RequestInit;
}

function target(
  reply: (url: string) => Response,
  serviceKey = 'service-key-under-test',
): {
  seen: Seen[];
  t: Parameters<typeof supabaseCodeStore>[0];
} {
  const seen: Seen[] = [];
  return {
    seen,
    t: {
      url: 'https://project.supabase.co',
      serviceKey,
      publishableKey: 'publishable-key-under-test',
      fetch: (url, init) => {
        seen.push({ url, init });
        return Promise.resolve(reply(url));
      },
    },
  };
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('the Supabase adapters', () => {
  it('create a confirmed user with the service key, keeping the raccoon in metadata', async () => {
    const { seen, t } = target(() => json({ id: 'u1' }));
    const made = await supabaseAuthServer(t).createUser('a@b.co', 'password-1', 'boss');
    expect(made).toEqual({ id: 'u1' });
    expect(seen[0]?.url).toBe('https://project.supabase.co/auth/v1/admin/users');
    const headers = new Headers(seen[0]?.init.headers);
    expect(headers.get('authorization')).toBe('Bearer service-key-under-test');
    expect(JSON.parse(bodyText(seen[0]?.init))).toEqual({
      email: 'a@b.co',
      password: 'password-1',
      email_confirm: true,
      user_metadata: { raccoon: 'boss' },
    });
  });

  it('read a taken address as exists, and other failures as errors without keys', async () => {
    const exists = target(() => json({ error_code: 'email_exists' }, 422));
    expect(await supabaseAuthServer(exists.t).createUser('a@b.co', 'password-1', null)).toBe(
      'exists',
    );
    const broken = target(() => json({}, 500));
    await expect(
      supabaseAuthServer(broken.t).createUser('a@b.co', 'password-1', null),
    ).rejects.toThrow(/^create user failed: 500$/);
  });

  it('sign in with the publishable key only, and a refused password is null', async () => {
    const ok = target(() =>
      json({
        access_token: 'access-token-0123456789',
        refresh_token: 'r1',
        user: { id: 'u1', user_metadata: { raccoon: 'not-a-raccoon' } },
      }),
    );
    const session = await supabaseAuthServer(ok.t).signIn('a@b.co', 'password-1', '203.0.113.9');
    expect(session).toEqual({
      accessToken: 'access-token-0123456789',
      refreshToken: 'r1',
      userId: 'u1',
      raccoon: null,
    });
    expect(ok.seen[0]?.url).toBe('https://project.supabase.co/auth/v1/token?grant_type=password');
    const headers = new Headers(ok.seen[0]?.init.headers);
    expect(headers.get('apikey')).toBe('publishable-key-under-test');
    expect(headers.get('authorization')).toBeNull();
    expect(headers.get('sb-forwarded-for')).toBeNull();

    const refused = target(() => json({ error_code: 'invalid_credentials' }, 400));
    expect(await supabaseAuthServer(refused.t).signIn('a@b.co', 'nope', '203.0.113.9')).toBeNull();
  });

  it('forward the player address with a secret key, and read 429 as busy', async () => {
    const busy = target(
      () => json({ error_code: 'over_request_rate_limit' }, 429),
      'sb_secret_test',
    );
    await expect(
      supabaseAuthServer(busy.t).signIn('a@b.co', 'password-1', '203.0.113.9'),
    ).rejects.toThrow(/auth server busy/);
    const headers = new Headers(busy.seen[0]?.init.headers);
    expect(headers.get('sb-forwarded-for')).toBe('203.0.113.9');
    expect(headers.get('apikey')).toBe('sb_secret_test');

    const unknown = target(() => json({}, 400), 'sb_secret_test');
    await supabaseAuthServer(unknown.t).signIn('a@b.co', 'password-1', 'unknown');
    expect(new Headers(unknown.seen[0]?.init.headers).get('sb-forwarded-for')).toBeNull();
  });

  it('read a refused weak password as weak, on sign-up and on reset', async () => {
    const weak = target(() => json({ error_code: 'weak_password' }, 422));
    expect(await supabaseAuthServer(weak.t).createUser('a@b.co', 'password-1', null)).toBe('weak');
    expect(await supabaseAuthServer(weak.t).setPassword('u1', 'password-1')).toBe('weak');
    const fine = target(() => json({ id: 'u1' }));
    expect(await supabaseAuthServer(fine.t).setPassword('u1', 'password-1')).toBe('ok');
  });

  it('call the directory not ready only when the functions are missing', async () => {
    const missing = target(() => json({ code: 'PGRST202' }, 404));
    expect(await supabaseDirectory(missing.t).ready()).toBe(false);
    const blip = target(() => json({}, 503));
    await expect(supabaseDirectory(blip.t).ready()).rejects.toThrow(/503/);
    const fine = target(() => json(null));
    expect(await supabaseDirectory(fine.t).ready()).toBe(true);
  });

  it('call the accounts functions by name with the service key', async () => {
    const { seen, t } = target((url) => {
      if (url.endsWith('accounts_latest_code')) {
        return json([
          {
            id: 'c1',
            code_hash: 'h',
            salt: 's',
            attempts: 2,
            created_at: '2026-12-16T10:00:00Z',
            expires_at: '2026-12-16T10:10:00Z',
          },
        ]);
      }
      if (url.endsWith('accounts_take_attempt')) return json(3);
      if (url.endsWith('accounts_tries_today')) return json(7);
      if (url.endsWith('accounts_usernames_taken')) return json(['pebble']);
      if (url.endsWith('accounts_claim_username')) return json('taken');
      return json(null);
    });
    const codes = supabaseCodeStore(t);
    const row = await codes.latest('a@b.co', 'signup');
    expect(row?.attempts).toBe(2);
    expect(row?.expiresAtMs).toBe(Date.parse('2026-12-16T10:10:00Z'));
    expect(await codes.takeAttempt('c1', 5)).toBe(3);
    expect(await codes.triesToday('a@b.co', 'reset')).toBe(7);
    const directory = supabaseDirectory(t);
    expect(await directory.takenAmong(['pebble', 'rock'])).toEqual(['pebble']);
    expect(await directory.claim('u1', 'Pebble')).toBe('taken');
    expect(await directory.userIdByEmail('a@b.co')).toBeNull();
    for (const call of seen) {
      expect(call.url).toMatch(/^https:\/\/project\.supabase\.co\/rest\/v1\/rpc\/accounts_/);
      expect(new Headers(call.init.headers).get('apikey')).toBe('service-key-under-test');
    }
  });
});
