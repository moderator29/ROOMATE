/**
 * Sending Coin to the raccoon in front of you: the rules, and the two
 * Supabase calls, against a fake Supabase that records what it was asked.
 */

import { describe, expect, it } from 'vitest';
import { COIN_SEND } from '@roomate/content';
import { coinSendIntentSchema } from '@roomate/shared';
import {
  CoinDesk,
  refusalFromSupabase,
  reviewCoinSend,
  supabaseLinkFrom,
  type Fetcher,
  type SendReview,
} from './coin.js';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhIn0.signature-part';

const OK: SendReview = {
  available: true,
  fromId: 'sa',
  toId: 'sb',
  toPresent: true,
  fromProfile: A,
  toProfile: B,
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
    [{ available: false }, 'unavailable'],
    [{ toId: 'sa' }, 'self'],
    [{ toPresent: false }, 'gone'],
    [{ fromProfile: null }, 'sign-in'],
    [{ toProfile: null }, 'sign-in'],
    [{ toProfile: A }, 'self'],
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

  it('accepts who, how much and the token', () => {
    expect(coinSendIntentSchema.safeParse(good).success).toBe(true);
  });

  it.each([
    ['a balance', { ...good, balanceMinor: 99999 }],
    ['a fraction', { ...good, amountMinor: 1.5 }],
    ['nothing', { ...good, amountMinor: 0 }],
    ['a negative', { ...good, amountMinor: -100 }],
    ['no token', { requestId: good.requestId, to: good.to, amountMinor: 1 }],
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

  it('maps what send_coin raises to words a player can use', () => {
    expect(refusalFromSupabase(400, 'not enough Coin: 500 needed, 20 held')).toBe('short');
    expect(refusalFromSupabase(400, 'cannot send Coin to yourself')).toBe('self');
    expect(refusalFromSupabase(401, '')).toBe('sign-in');
    expect(refusalFromSupabase(500, 'boom')).toBe('failed');
  });

  it('asks who a token is, and calls send_coin as the sender', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake: Fetcher = (url, init) => {
      calls.push({ url, init });
      if (url.endsWith('/auth/v1/user')) {
        return Promise.resolve(Response.json({ id: A, email: 'never-read' }));
      }
      return Promise.resolve(Response.json(4200));
    };
    const desk = new CoinDesk({ url: 'https://x.supabase.co', anonKey: 'anon' }, fake);
    expect(await desk.identify(TOKEN)).toBe(A);
    expect(await desk.send(TOKEN, B, 800)).toEqual({ ok: true, balanceMinor: 4200 });

    const rpc = calls[1];
    expect(rpc?.url).toBe('https://x.supabase.co/rest/v1/rpc/send_coin');
    expect(JSON.parse(typeof rpc?.init.body === 'string' ? rpc.init.body : '')).toEqual({
      to_profile: B,
      amount_minor: 800,
    });
    const headers = rpc?.init.headers as Record<string, string>;
    expect(headers['Authorization']).toBe(`Bearer ${TOKEN}`);
    expect(headers['apikey']).toBe('anon');
  });

  it('treats any failure as no identity and no money moved', async () => {
    const down: Fetcher = () => Promise.reject(new Error('offline'));
    const desk = new CoinDesk({ url: 'https://x.supabase.co', anonKey: 'anon' }, down);
    expect(await desk.identify(TOKEN)).toBeNull();
    expect(await desk.send(TOKEN, B, 1)).toEqual({ ok: false, code: 'failed' });

    const short: Fetcher = () =>
      Promise.resolve(
        Response.json({ message: 'not enough Coin: 9 needed, 1 held' }, { status: 400 }),
      );
    expect(
      await new CoinDesk({ url: 'https://x.supabase.co', anonKey: 'a' }, short).send(TOKEN, B, 9),
    ).toEqual({
      ok: false,
      code: 'short',
    });
    expect(await new CoinDesk(null).identify(TOKEN)).toBeNull();
  });

  it('reads the dealt character as the player, and trusts nothing else', async () => {
    const calls: string[] = [];
    const answer =
      (body: unknown, status = 200): Fetcher =>
      (url) => {
        calls.push(url);
        return Promise.resolve(Response.json(body, { status }));
      };
    const link = { url: 'https://x.supabase.co', anonKey: 'anon' };
    expect(
      await new CoinDesk(link, answer({ characterId: 'nurse', spins: 1 })).dealtCharacter(TOKEN),
    ).toBe('nurse');
    expect(calls[0]).toBe('https://x.supabase.co/rest/v1/rpc/spin_state');
    expect(
      await new CoinDesk(link, answer({ characterId: null })).dealtCharacter(TOKEN),
    ).toBeNull();
    expect(
      await new CoinDesk(link, answer({ characterId: 'dog' })).dealtCharacter(TOKEN),
    ).toBeNull();
    expect(
      await new CoinDesk(link, answer({ message: 'not signed in' }, 401)).dealtCharacter(TOKEN),
    ).toBeNull();
    expect(
      await new CoinDesk(link, answer({ characterId: 'boss' })).dealtCharacter(undefined),
    ).toBeNull();
    expect(await new CoinDesk(null).dealtCharacter(TOKEN)).toBeNull();
  });
});
