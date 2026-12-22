/**
 * The mirror against a pretend server that keeps one purse the way the
 * contract says: one answer per intent id, a refusal that moves nothing.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PurseAnswer, PurseEntry, PurseIntent, PurseView } from '@roomate/shared';
import {
  createServerPurse,
  guestIdentity,
  guestKey,
  holdFromRoom,
  httpPurseTransport,
  lastSaid,
  usePurseMirror,
  type PurseTransport,
  type Sent,
} from './serverPurse.ts';

const AT = { day: 2, minuteOfDay: 600 };
const CAP = 12_000;

interface Pretend {
  readonly transport: PurseTransport;
  /** Drop the next n requests on the floor, as a dead connection does. */
  drop: number;
  readonly intents: PurseIntent[];
  balance: number;
}

function pretendServer(balance: number): Pretend {
  const answers = new Map<string, PurseAnswer>();
  const entries: PurseEntry[] = [];
  const owned: Record<string, number> = {};
  const lost = <T>(): Sent<T> => ({ sent: false });
  const view = (): PurseView => ({
    playerId: 'guest-1',
    balanceMinor: server.balance,
    owned: { ...owned },
    lines: Object.keys(owned).map((itemId, index) => ({
      id: index + 1,
      itemId,
      count: 1,
      place: 'carried' as const,
      acquiredDay: 1,
      paidMinor: CAP,
      stacks: false,
    })),
    worn: {},
    entries: [...entries].reverse(),
    entriesTotal: entries.length,
    claimedLocal: false,
  });
  const server: Pretend = {
    drop: 0,
    intents: [],
    balance,
    transport: {
      guest: () =>
        Promise.resolve({ sent: true, body: { playerId: 'guest-1', secret: 's'.repeat(32) } }),
      view: () => Promise.resolve(server.drop-- > 0 ? lost() : { sent: true, body: view() }),
      workLeft: () => Promise.resolve({ sent: false }),
      minute: () => Promise.resolve({ sent: false }),
      intent: (_identity, intent) => {
        if (server.drop-- > 0) return Promise.resolve(lost());
        server.intents.push(intent);
        const before = answers.get(intent.intentId);
        if (before !== undefined) {
          return Promise.resolve({
            sent: true,
            body: before.ok ? { ...before, replayed: true } : before,
          });
        }
        let answer: PurseAnswer;
        if (server.balance < CAP) {
          answer = {
            ok: false,
            code: 'short',
            balanceMinor: server.balance,
            shortByMinor: CAP - server.balance,
          };
        } else {
          server.balance -= CAP;
          owned[intent.what.id] = 1;
          const entry: PurseEntry = {
            intentId: intent.intentId,
            kind: 'spend',
            type: 'item',
            id: intent.what.id,
            count: 1,
            amountMinor: -CAP,
            balanceMinor: server.balance,
            label: 'Flat cap',
            at: '2026-12-22T10:00:00.000Z',
          };
          entries.push(entry);
          answer = {
            ok: true,
            replayed: false,
            entry,
            balanceMinor: server.balance,
            owned: { ...owned },
          };
          answers.set(intent.intentId, answer);
        }
        return Promise.resolve({ sent: true, body: answer });
      },
    },
  };
  return server;
}

function purseOn(server: Pretend): ReturnType<typeof createServerPurse> {
  return createServerPurse({
    transport: server.transport,
    identity: () => Promise.resolve('Guest guest-1.secret'),
  });
}

const ASK = { intentId: 'intent-test-0001', itemId: 'flat-cap', count: 1 };

beforeEach(() => {
  usePurseMirror.setState({ view: null, phase: 'empty' });
});

describe('the server purse, mirrored', () => {
  it('sends a thing and never an amount', async () => {
    const server = pretendServer(50_000);
    await purseOn(server).buy({ ...ASK, venueId: 'clothing-stall' }, AT);
    expect(server.intents[0]).toEqual({
      intentId: ASK.intentId,
      kind: 'spend',
      what: { type: 'item', id: 'flat-cap', count: 1, params: { venueId: 'clothing-stall' } },
    });
    expect(JSON.stringify(server.intents[0])).not.toMatch(/price|amount|minor/i);
  });

  it('draws the balance the server answered with, and the lines it holds', async () => {
    const server = pretendServer(50_000);
    const done = await purseOn(server).buy(ASK, AT);
    if (!done.ok) throw new Error(done.reason);
    expect(done.receipt.paidMinor).toBe(CAP);
    expect(done.receipt.leftMinor).toBe(38_000);
    const view = usePurseMirror.getState().view;
    expect(view?.balanceMinor).toBe(38_000);
    expect(view?.lines.map((line) => line.itemId)).toEqual(['flat-cap']);
    expect(usePurseMirror.getState().phase).toBe('ready');
  });

  it('a lost request is offline with a retry, and the retry is the one purchase', async () => {
    const server = pretendServer(50_000);
    const purse = purseOn(server);
    server.drop = 1;
    const lost = await purse.buy(ASK, AT);
    expect(lost.ok ? null : [lost.code, lost.retry]).toEqual(['offline', true]);
    expect(server.balance).toBe(50_000);

    const first = await purse.buy(ASK, AT);
    const again = await purse.buy(ASK, AT);
    if (!first.ok || !again.ok) throw new Error('refused');
    expect(again.replayed).toBe(true);
    expect(server.balance).toBe(38_000);
  });

  it('a refusal shows the reason, the gap and the server balance, with no retry', async () => {
    const server = pretendServer(9_000);
    const purse = purseOn(server);
    await purse.refresh();
    const done = await purse.buy(ASK, AT);
    expect(done.ok ? null : [done.code, done.shortByMinor, done.retry]).toEqual([
      'short',
      3_000,
      false,
    ]);
    expect(usePurseMirror.getState().view?.balanceMinor).toBe(9_000);
  });

  it('with no identity nothing is sent', async () => {
    const server = pretendServer(50_000);
    const purse = createServerPurse({
      transport: server.transport,
      identity: () => Promise.resolve(null),
    });
    const done = await purse.buy(ASK, AT);
    expect(done.ok ? '' : done.code).toBe('offline');
    expect(server.intents).toHaveLength(0);
  });
});

describe('the purse over HTTP', () => {
  it('treats a 503, a thrown fetch and a body off its schema as not sent', async () => {
    const reply = (status: number, body: unknown): Promise<Response> =>
      Promise.resolve(new Response(JSON.stringify(body), { status }));
    const down = httpPurseTransport('http://game', () => reply(503, {}));
    expect((await down.view('Guest a.b')).sent).toBe(false);
    const dead = httpPurseTransport('http://game', () => Promise.reject(new Error('offline')));
    expect((await dead.view('Guest a.b')).sent).toBe(false);
    const odd = httpPurseTransport('http://game', () => reply(200, { balance: 'lots' }));
    expect((await odd.view('Guest a.b')).sent).toBe(false);
  });

  it('sends the identity as the Authorization header and the intent as the body', async () => {
    const seen: { url: string; init: RequestInit | undefined }[] = [];
    const transport = httpPurseTransport('http://game', (url, init) => {
      seen.push({ url, init });
      return Promise.resolve(
        new Response(JSON.stringify({ ok: false, code: 'unknown', balanceMinor: 0 }), {
          status: 200,
        }),
      );
    });
    const got = await transport.intent('Guest a.b', {
      intentId: 'intent-test-0001',
      kind: 'spend',
      what: { type: 'item', id: 'flat-cap' },
    });
    expect(got.sent).toBe(true);
    expect(seen[0]?.url).toBe('http://game/purse/intents');
    expect(new Headers(seen[0]?.init?.headers).get('Authorization')).toBe('Guest a.b');
  });
});

describe('this browser as a guest', () => {
  function browserWith(initial: Record<string, string> = {}): Map<string, string> {
    const map = new Map(Object.entries(initial));
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => {
          map.set(key, value);
        },
      },
    });
    return map;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks the server for a key once, keeps it, and uses the same one in a room and over HTTP', async () => {
    const kept = browserWith();
    const server = pretendServer(0);
    let minted = 0;
    const transport: PurseTransport = {
      ...server.transport,
      guest: () => {
        minted += 1;
        return server.transport.guest();
      },
    };
    const first = await guestKey(transport);
    const again = await guestKey(transport);
    expect(first).toEqual(again);
    expect(minted).toBe(1);
    expect(kept.size).toBe(1);
    expect(await guestIdentity(transport)).toBe(
      `Guest ${first?.playerId ?? ''}.${first?.secret ?? ''}`,
    );
  });

  it('treats a hand-edited key as no key, and has none when the server is away', async () => {
    browserWith({ 'roomate.purse.guest.v1': '{"playerId":7}' });
    const away: PurseTransport = {
      ...pretendServer(0).transport,
      guest: () => Promise.resolve({ sent: false }),
    };
    expect(await guestKey(away)).toBeNull();
    expect(await guestIdentity(away)).toBeNull();
  });
});

describe('what a room says about the purse', () => {
  const view = (playerId: string, balanceMinor: number): PurseView => ({
    playerId,
    balanceMinor,
    owned: {},
    lines: [],
    worn: {},
    entries: [],
    entriesTotal: 0,
    claimedLocal: false,
    pays: ['work', 'a-name-from-a-later-server'],
  });

  it('is held whole and kept for the next visit, and a visit’s pocket money is not', () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => kept.set(key, value),
      },
    });
    usePurseMirror.setState({ view: null, phase: 'empty' });
    expect(lastSaid()).toBeNull();
    holdFromRoom(view('g_somebody-here', 70_000));
    expect(usePurseMirror.getState().view?.balanceMinor).toBe(70_000);
    expect(lastSaid()).toBe(70_000);
    holdFromRoom(view('s_a-visit', 32_000));
    holdFromRoom({ balanceMinor: 5 });
    expect(lastSaid()).toBe(70_000);
    vi.unstubAllGlobals();
  });
});
