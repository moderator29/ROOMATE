/**
 * Sending Coin to the raccoon in front of you: the rules a room applies
 * before the purse moves anything, and asking Supabase who a token is.
 */

import { describe, expect, it } from 'vitest';
import { COIN_SEND } from '@roomate/content';
import { coinSendIntentSchema } from '@roomate/shared';
import {
  CoinDesk,
  reviewCoinSend,
  supabaseLinkFrom,
  type Fetcher,
  type SendReview,
} from './coin.js';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhIn0.signature-part';

const OK: SendReview = {
  fromId: 'sa',
  toId: 'sb',
  toPresent: true,
  fromPurse: `u_${A}`,
  toPurse: `u_${B}`,
  toOpenTo: 'anyone',
  mutedEitherWay: false,
  apartMetres: 1,
  amountMinor: 1000,
  lastSendAt: null,
  now: 10_000,
};

describe('reviewCoinSend', () => {
  it('lets a close, signed-in, open pair through', () => {
    expect(reviewCoinSend(OK)).toBeNull();
  });

  it.each<[Partial<SendReview>, string]>([
    [{ toId: 'sa' }, 'self'],
    [{ toPresent: false }, 'gone'],
    // A visit's pocket money is not Coin: no purse that lasts on either side.
    [{ fromPurse: null }, 'sign-in'],
    [{ toPurse: null }, 'sign-in'],
    [{ toPurse: `u_${A}` }, 'self'],
    [{ toOpenTo: 'nobody' }, 'closed'],
    // Audit 2026-12-09, finding 11: "Friends" and a mute are both a no.
    [{ toOpenTo: 'friends' }, 'closed'],
    [{ mutedEitherWay: true }, 'closed'],
    [{ apartMetres: COIN_SEND.reachMetres + 0.1 }, 'too-far'],
    [{ amountMinor: COIN_SEND.maxMinor + 1 }, 'too-much'],
    [{ lastSendAt: 10_000 - COIN_SEND.cooldownMs + 1 }, 'too-soon'],
  ])('refuses %o as %s', (change, code) => {
    expect(reviewCoinSend({ ...OK, ...change })).toBe(code);
  });
});

describe('the intent on the wire', () => {
  const good = { requestId: 'req-123456', to: 'sb', amountMinor: 500, accessToken: TOKEN };

  it('accepts who and how much, with or without the token an older client sends', () => {
    expect(coinSendIntentSchema.safeParse(good).success).toBe(true);
    const { accessToken: _dropped, ...bare } = good;
    expect(coinSendIntentSchema.safeParse(bare).success).toBe(true);
  });

  it.each([
    ['a balance', { ...good, balanceMinor: 99999 }],
    ['a fraction', { ...good, amountMinor: 1.5 }],
    ['nothing', { ...good, amountMinor: 0 }],
    ['a negative', { ...good, amountMinor: -100 }],
    ['a bad token', { ...good, accessToken: 'drop table;' }],
    ['a profile id', { ...good, toProfile: B }],
  ])('refuses %s', (_why, payload) => {
    expect(coinSendIntentSchema.safeParse(payload).success).toBe(false);
  });
});

describe('Supabase', () => {
  it('needs both the address and the key', () => {
    expect(supabaseLinkFrom({})).toBeNull();
    expect(supabaseLinkFrom({ SUPABASE_URL: 'https://x.supabase.co' })).toBeNull();
    expect(
      supabaseLinkFrom({ SUPABASE_URL: 'javascript:alert(1)', SUPABASE_ANON_KEY: 'k' }),
    ).toBeNull();
    expect(
      supabaseLinkFrom({ SUPABASE_URL: 'https://x.supabase.co/', SUPABASE_ANON_KEY: 'k' }),
    ).toEqual({ url: 'https://x.supabase.co', anonKey: 'k' });
  });

  it('asks who a token is, as that player', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake: Fetcher = (url, init) => {
      calls.push({ url, init });
      return Promise.resolve(Response.json({ id: A, email: 'never-read' }));
    };
    const desk = new CoinDesk({ url: 'https://x.supabase.co', anonKey: 'anon' }, fake);
    expect(await desk.identify(TOKEN)).toBe(A);
    expect(calls[0]?.url).toBe('https://x.supabase.co/auth/v1/user');
    const headers = calls[0]?.init.headers as Record<string, string>;
    expect(headers['Authorization']).toBe(`Bearer ${TOKEN}`);
    expect(headers['apikey']).toBe('anon');
  });

  it('treats any failure as no identity', async () => {
    const down: Fetcher = () => Promise.reject(new Error('offline'));
    const desk = new CoinDesk({ url: 'https://x.supabase.co', anonKey: 'anon' }, down);
    expect(await desk.identify(TOKEN)).toBeNull();
    const refused: Fetcher = () =>
      Promise.resolve(Response.json({ message: 'bad jwt' }, { status: 401 }));
    expect(
      await new CoinDesk({ url: 'https://x.supabase.co', anonKey: 'a' }, refused).identify(TOKEN),
    ).toBeNull();
    expect(await new CoinDesk(null).identify(TOKEN)).toBeNull();
    expect(
      await new CoinDesk({ url: 'https://x.supabase.co', anonKey: 'a' }, down).identify(undefined),
    ).toBeNull();
  });
});
