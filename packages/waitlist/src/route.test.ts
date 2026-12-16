import { describe, expect, it } from 'vitest';
import {
  CONFIRMED_AT,
  createWaitlistRoute,
  EXPIRED_AT,
  hashToken,
  type WaitlistEnv,
} from './route.js';

const ENV: WaitlistEnv = {
  supabaseUrl: 'https://db.example.test',
  serviceKey: 'service',
  resendKey: 'resend',
  from: 'ROOMATE <hello@example.test>',
};

interface Call {
  readonly url: string;
  readonly body: Record<string, unknown>;
}

function harness(answers: Record<string, unknown>) {
  const calls: Call[] = [];
  const fake: typeof fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const raw = typeof init?.body === 'string' ? init.body : '{}';
    calls.push({ url, body: JSON.parse(raw) as Record<string, unknown> });
    const key = Object.keys(answers).find((k) => url.endsWith(k));
    return Promise.resolve(new Response(JSON.stringify(key === undefined ? {} : answers[key])));
  };
  const route = createWaitlistRoute({ env: () => ENV, fetch: fake });
  return { route, calls };
}

const post = (body: unknown): Request =>
  new Request('https://roomate.example/api/waitlist', {
    method: 'POST',
    body: JSON.stringify(body),
  });

describe('waitlist route', () => {
  it('refuses a bad email and any extra field', async () => {
    const { route, calls } = harness({});
    expect((await route(post({ email: 'nope' }))).status).toBe(400);
    expect((await route(post({ email: 'a@b.co', admin: true }))).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('stores only a hash of the token and mails the link holding the token', async () => {
    const { route, calls } = harness({ 'rpc/waitlist_request': true, '/emails': { id: 'x' } });
    const response = await route(post({ email: '  Ada@Example.COM ', source: 'hero' }));
    expect(response.status).toBe(202);
    const [stored, mail] = calls;
    expect(stored?.body['p_email']).toBe('ada@example.com');
    const html = String(mail?.body['html']);
    const token = /confirm=([A-Za-z0-9_-]{43})/.exec(html)?.[1] ?? '';
    expect(stored?.body['p_token_hash']).toBe(hashToken(token));
    expect(JSON.stringify(stored?.body)).not.toContain(token);
  });

  it('answers the same whether or not a mail went out', async () => {
    const { route, calls } = harness({ 'rpc/waitlist_request': false });
    expect((await route(post({ email: 'a@b.co' }))).status).toBe(202);
    expect(calls).toHaveLength(1);
  });

  it('confirms a good token and sends a bad one to the expired note', async () => {
    const good = harness({ 'rpc/waitlist_confirm': true });
    const token = 'a'.repeat(43);
    const ok = await good.route(new Request(`https://r.example/api/waitlist?confirm=${token}`));
    expect(ok.headers.get('location')).toBe(CONFIRMED_AT);
    const bad = harness({});
    const no = await bad.route(new Request('https://r.example/api/waitlist?confirm=short'));
    expect(no.headers.get('location')).toBe(EXPIRED_AT);
    expect(bad.calls).toEqual([]);
  });

  it('says unavailable, not broken, when the keys are missing', async () => {
    const route = createWaitlistRoute({ env: () => undefined, fetch });
    expect((await route(post({ email: 'a@b.co' }))).status).toBe(503);
  });
});
