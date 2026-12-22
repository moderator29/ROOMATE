/**
 * The hold client against a room that is not there: what it sends, when it
 * asks again, what it tells its listeners, and that it is quiet in solo play.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOLDS } from '@roomate/content';
import { HOLD_MESSAGE, claimIntentSchema, type HoldView } from '@roomate/shared';
import { HoldClient, type HoldRoom } from './holds.ts';

interface Sent {
  readonly type: string;
  readonly message: unknown;
}

class FakeRoom implements HoldRoom {
  readonly sessionId = 'me';
  readonly sent: Sent[] = [];
  state: { holds?: Map<string, HoldView> } = { holds: new Map() };
  readonly #handlers = new Map<string, ((payload: unknown) => void)[]>();
  readonly #onState: (() => void)[] = [];

  send(type: string, message: unknown): void {
    this.sent.push({ type, message });
  }
  onMessage(type: string, callback: (payload: unknown) => void): void {
    this.#handlers.set(type, [...(this.#handlers.get(type) ?? []), callback]);
  }
  onStateChange(callback: () => void): void {
    this.#onState.push(callback);
  }

  deliver(type: string, payload: unknown): void {
    for (const handler of this.#handlers.get(type) ?? []) handler(payload);
  }
  setHolds(holds: Record<string, HoldView>): void {
    this.state = { holds: new Map(Object.entries(holds)) };
    for (const callback of this.#onState) callback();
  }
  claims(): { requestId: string; objectId: string; verb: string; seat?: number | undefined }[] {
    return this.sent
      .filter((entry) => entry.type === HOLD_MESSAGE.claim)
      .map((entry) => claimIntentSchema.parse(entry.message));
  }
  /** Answer the newest claim the way the server would. */
  say(answer: { ok: true; phase: 'approach' | 'settled' } | { ok: false; code: string }): void {
    const last = this.claims().at(-1);
    if (last === undefined) throw new Error('nothing was claimed');
    this.deliver(HOLD_MESSAGE.claimResult, {
      requestId: last.requestId,
      objectId: last.objectId,
      ...(answer.ok ? { seat: 0, ...answer } : answer),
    });
  }
}

const SOFA: HoldView = { objectId: 'sofa', seat: 0, by: 'me', verb: 'sit', phase: 'settled' };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('with no room (solo play)', () => {
  it('answers null, sends nothing and holds nothing', async () => {
    const client = new HoldClient();
    await expect(client.claim('sofa', 'sit')).resolves.toBeNull();
    client.release();
    client.release('sofa');
    expect(client.holds).toEqual({});
    expect(client.holdersOf('sofa')).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('claiming', () => {
  it('sends a claim the server would accept and returns the answer to it', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const asked = client.claim('sofa', 'sit');
    expect(room.claims()).toHaveLength(1);
    expect(room.claims()[0]).toMatchObject({ objectId: 'sofa', verb: 'sit' });
    room.say({ ok: true, phase: 'approach' });
    await expect(asked).resolves.toMatchObject({ ok: true, phase: 'approach', objectId: 'sofa' });
  });

  it('sends the seat only when one is named', () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('bench', 'sit', 2);
    void client.claim('sofa', 'sit');
    expect(room.claims()[0]?.seat).toBe(2);
    expect(room.sent[1]?.message).not.toHaveProperty('seat');
  });

  it('gives a different request id to every press', () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    void client.claim('sofa', 'sit');
    const [first, second] = room.claims();
    expect(first?.requestId).not.toBe(second?.requestId);
  });

  it('says there was no answer, which is a no, when the room never answers', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const asked = client.claim('sofa', 'sit');
    await vi.advanceTimersByTimeAsync(5000);
    await expect(asked).resolves.toEqual({ ok: false, objectId: 'sofa', code: 'no-answer' });
    // The server may have said yes to nobody listening: it is told to let go, and is not asked again.
    expect(room.sent.at(-1)).toEqual({ type: HOLD_MESSAGE.release, message: { objectId: 'sofa' } });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(room.claims()).toHaveLength(1);
  });

  it('lets go of a seat granted after it was given up on, and never keeps it alive', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const asked = client.claim('sofa', 'sit');
    await vi.advanceTimersByTimeAsync(5000);
    await expect(asked).resolves.toMatchObject({ code: 'no-answer' });
    const before = room.sent.length;
    room.say({ ok: true, phase: 'settled' });
    expect(room.sent.slice(before)).toEqual([
      { type: HOLD_MESSAGE.release, message: { objectId: 'sofa' } },
    ]);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(room.claims()).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not take the late answer to an old press for the answer to a new one', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    await vi.advanceTimersByTimeAsync(5000);
    const late = room.claims()[0]?.requestId;
    const again = client.claim('sofa', 'sit');
    room.deliver(HOLD_MESSAGE.claimResult, {
      ok: true,
      requestId: late,
      objectId: 'sofa',
      seat: 0,
      phase: 'settled',
    });
    room.say({ ok: false, code: 'taken' });
    await expect(again).resolves.toMatchObject({ ok: false, code: 'taken' });
    await vi.advanceTimersByTimeAsync(120_000);
    expect(room.claims()).toHaveLength(2);
  });

  it('returns a refusal and does not ask again', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const asked = client.claim('sofa', 'sit');
    room.say({ ok: false, code: 'taken' });
    await expect(asked).resolves.toMatchObject({ ok: false, code: 'taken' });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(room.claims()).toHaveLength(1);
  });
});

describe('keeping a hold', () => {
  it('asks again every second while walking, so the server sees the arrival', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    room.say({ ok: true, phase: 'approach' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(room.claims()).toHaveLength(2);
    room.say({ ok: true, phase: 'approach' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(room.claims()).toHaveLength(3);
  });

  it('asks again every renew interval once settled, and not sooner', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    room.say({ ok: true, phase: 'settled' });
    await vi.advanceTimersByTimeAsync(HOLDS.renewSeconds * 1000 - 1);
    expect(room.claims()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(room.claims()).toHaveLength(2);
    room.say({ ok: true, phase: 'settled' });
    await vi.advanceTimersByTimeAsync(HOLDS.renewSeconds * 1000);
    expect(room.claims()).toHaveLength(3);
  });

  it('keeps asking when an ask goes unanswered, as on a dropped socket', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    room.say({ ok: true, phase: 'approach' });
    await vi.advanceTimersByTimeAsync(1000 + 5000 + 1000);
    expect(room.claims()).toHaveLength(3);
  });

  it('treats asked-too-soon as still holding', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    room.say({ ok: true, phase: 'approach' });
    await vi.advanceTimersByTimeAsync(1000);
    room.say({ ok: false, code: 'too-soon' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(room.claims()).toHaveLength(3);
  });

  it('stops on release and tells the server', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    room.say({ ok: true, phase: 'settled' });
    client.release('sofa');
    expect(room.sent.at(-1)).toEqual({ type: HOLD_MESSAGE.release, message: { objectId: 'sofa' } });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(room.claims()).toHaveLength(1);
  });

  it('releases everything with no name', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    room.say({ ok: true, phase: 'settled' });
    client.release();
    expect(room.sent.at(-1)).toEqual({ type: HOLD_MESSAGE.release, message: {} });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(room.claims()).toHaveLength(1);
  });

  it('stops when the server lets go, and says why', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const ended = vi.fn();
    client.onHoldEnded(ended);
    void client.claim('sofa', 'sit');
    room.say({ ok: true, phase: 'settled' });
    room.deliver(HOLD_MESSAGE.holdEnded, { objectId: 'sofa', seat: 0, why: 'walked-away' });
    expect(ended).toHaveBeenCalledWith({ objectId: 'sofa', seat: 0, why: 'walked-away' });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(room.claims()).toHaveLength(1);
  });

  it('stops when the room goes away, and answers what was waiting', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    void client.claim('sofa', 'sit');
    room.say({ ok: true, phase: 'settled' });
    const waiting = client.claim('bed-a', 'sleep');
    client.bind(null);
    await expect(waiting).resolves.toMatchObject({ ok: false, code: 'no-answer' });
    expect(vi.getTimerCount()).toBe(0);
    room.deliver(HOLD_MESSAGE.holdEnded, { objectId: 'sofa', seat: 0, why: 'dropped' });
    room.setHolds({ sofa: SOFA });
    expect(client.holds).toEqual({});
  });
});

describe('what the room holds', () => {
  it('mirrors the state, tells subscribers, and keeps one value between changes', () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    const seen = vi.fn();
    client.subscribe(seen);
    client.bind(room);
    expect(client.holds).toEqual({});
    room.setHolds({ sofa: SOFA });
    expect(client.holds).toEqual({ sofa: SOFA });
    expect(seen).toHaveBeenCalledTimes(1);
    const before = client.holds;
    room.setHolds({ sofa: { ...SOFA } });
    expect(client.holds).toBe(before);
    expect(seen).toHaveBeenCalledTimes(1);
    room.setHolds({ sofa: { ...SOFA, phase: 'approach' } });
    expect(seen).toHaveBeenCalledTimes(2);
  });

  it('reads a state that was already there when it bound', () => {
    const room = new FakeRoom();
    room.state = { holds: new Map([['sofa', SOFA]]) };
    const client = new HoldClient();
    client.bind(room);
    expect(client.myHold('sofa')).toEqual(SOFA);
  });

  it('lists the holders of a shared thing seat by seat, and knows which is mine', () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const other: HoldView = { ...SOFA, seat: 1, by: 'them' };
    room.setHolds({ 'sofa#1': other, sofa: SOFA });
    expect(client.holdersOf('sofa').map((hold) => hold.by)).toEqual(['me', 'them']);
    expect(client.myHold('sofa')).toEqual(SOFA);
    expect(client.myHold('bed-a')).toBeNull();
  });

  it('waits for a state that has not been decoded yet', () => {
    const room = new FakeRoom();
    room.state = {};
    const client = new HoldClient();
    client.bind(room);
    expect(client.holds).toEqual({});
  });

  it('stops telling a subscriber that left', () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    const seen = vi.fn();
    client.subscribe(seen)();
    client.bind(room);
    room.setHolds({ sofa: SOFA });
    expect(seen).not.toHaveBeenCalled();
  });
});

describe('a watched chore', () => {
  it('reaches its listeners, and nothing malformed does', () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const done = vi.fn();
    const stop = client.onChoreDone(done);
    room.deliver(HOLD_MESSAGE.choreDone, { objectId: 'sink', choreId: 'dishes', paid: 'yes' });
    expect(done).not.toHaveBeenCalled();
    const good = { objectId: 'sink', choreId: 'dishes', paid: true, amountMinor: 1200 };
    room.deliver(HOLD_MESSAGE.choreDone, good);
    expect(done).toHaveBeenCalledWith(good);
    stop();
    room.deliver(HOLD_MESSAGE.choreDone, good);
    expect(done).toHaveBeenCalledTimes(1);
  });
});

describe('a press too soon after another', () => {
  it('is asked again after the cooldown, and the caller sees only the real answer', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const asked = client.claim('sofa', 'sit');
    room.say({ ok: false, code: 'too-soon' });
    await vi.advanceTimersByTimeAsync(HOLDS.cooldownMs + 50);
    expect(room.claims()).toHaveLength(2);
    room.say({ ok: true, phase: 'settled' });
    await expect(asked).resolves.toMatchObject({ ok: true, phase: 'settled' });
  });

  it('gives up after a few tries and holds nothing', async () => {
    const room = new FakeRoom();
    const client = new HoldClient();
    client.bind(room);
    const asked = client.claim('sofa', 'sit');
    for (let press = 0; press < 3; press += 1) {
      room.say({ ok: false, code: 'too-soon' });
      await vi.advanceTimersByTimeAsync(HOLDS.cooldownMs + 50);
    }
    await expect(asked).resolves.toMatchObject({ ok: false, code: 'too-soon' });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(room.claims()).toHaveLength(3);
  });
});
