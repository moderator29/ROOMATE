/**
 * The device client against a room that is not there: what it sends, what
 * it reads, what it tells its listeners, and that it is quiet in solo play
 * and in a room that does not keep the devices.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEVICE_MESSAGE, deviceSetIntentSchema, type DeviceView } from '@roomate/shared';
import { DeviceClient, type DeviceRoom } from './devices.ts';

class FakeRoom implements DeviceRoom {
  readonly sent: { type: string; message: unknown }[] = [];
  state: { devicesLive?: boolean; devices?: Map<string, unknown> } = {};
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
  deliver(payload: unknown): void {
    for (const handler of this.#handlers.get(DEVICE_MESSAGE.answer) ?? []) handler(payload);
  }
  show(devices: Readonly<Record<string, unknown>>, live = true): void {
    this.state = { devicesLive: live, devices: new Map(Object.entries(devices)) };
    for (const callback of this.#onState) callback();
  }
}

const FAN: DeviceView = { objectId: 'fan-living', kind: 'ceiling-fan', setting: 0, targetC: 24 };
const AC: DeviceView = { objectId: 'aircon-living', kind: 'ac-split', setting: 1, targetC: 22 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('with nobody to ask', () => {
  it('answers null and sends nothing with no room', async () => {
    const client = new DeviceClient();
    await expect(client.set('fan-living', 2)).resolves.toBeNull();
    expect(client.live).toBe(false);
    expect(client.all).toEqual({});
    expect(vi.getTimerCount()).toBe(0);
  });

  it('answers null and sends nothing in a room that does not keep the devices', async () => {
    const client = new DeviceClient();
    const room = new FakeRoom();
    client.bind(room);
    room.show({}, false);
    await expect(client.set('fan-living', 2)).resolves.toBeNull();
    expect(room.sent).toEqual([]);
    expect(client.live).toBe(false);
  });
});

describe('reading what the room has', () => {
  it('mirrors the state by object id, tells subscribers, and keeps one value between changes', () => {
    const client = new DeviceClient();
    const room = new FakeRoom();
    const told = vi.fn();
    client.subscribe(told);
    client.bind(room);
    room.show({ 'fan-living': FAN, 'aircon-living': AC });
    expect(client.live).toBe(true);
    expect(client.all).toEqual({ 'fan-living': FAN, 'aircon-living': AC });
    expect(told).toHaveBeenCalledTimes(1);
    const before = client.all;
    room.show({ 'fan-living': { ...FAN }, 'aircon-living': { ...AC } });
    expect(client.all).toBe(before);
    expect(told).toHaveBeenCalledTimes(1);
    room.show({ 'fan-living': { ...FAN, setting: 3 }, 'aircon-living': AC });
    expect(told).toHaveBeenCalledTimes(2);
    expect(client.all['fan-living']?.setting).toBe(3);
    // The one that did not change is the very same object.
    expect(client.all['aircon-living']).toBe(before['aircon-living']);
  });

  it('reads a state that was already there when it bound, and waits for one that is not', () => {
    const late = new FakeRoom();
    late.show({ 'fan-living': { ...FAN, setting: 2 } });
    const client = new DeviceClient();
    client.bind(late);
    expect(client.all['fan-living']?.setting).toBe(2);
    const early = new FakeRoom();
    client.bind(early);
    expect(client.live).toBe(false);
    expect(client.all).toEqual({});
  });

  it('leaves out anything in the state that is not a device', () => {
    const client = new DeviceClient();
    const room = new FakeRoom();
    client.bind(room);
    room.show({ 'fan-living': FAN, nonsense: { objectId: 'nonsense', setting: 'high' } });
    expect(Object.keys(client.all)).toEqual(['fan-living']);
  });
});

describe('setting a device', () => {
  function liveRoom(): { client: DeviceClient; room: FakeRoom } {
    const client = new DeviceClient();
    const room = new FakeRoom();
    client.bind(room);
    room.show({ 'fan-living': FAN, 'aircon-living': AC });
    return { client, room };
  }

  it('sends an ask the server would accept and returns the answer to it', async () => {
    const { client, room } = liveRoom();
    const asked = client.set('fan-living', 3);
    expect(room.sent).toHaveLength(1);
    expect(deviceSetIntentSchema.parse(room.sent[0]?.message)).toEqual({
      objectId: 'fan-living',
      setting: 3,
    });
    room.deliver({ ok: true, objectId: 'fan-living', setting: 3, targetC: 24 });
    await expect(asked).resolves.toEqual({
      ok: true,
      objectId: 'fan-living',
      setting: 3,
      targetC: 24,
    });
  });

  it('sends degrees only when given, and returns a refusal as it came', async () => {
    const { client, room } = liveRoom();
    const asked = client.set('aircon-living', 1, 19);
    expect(room.sent[0]?.message).toEqual({ objectId: 'aircon-living', setting: 1, targetC: 19 });
    room.deliver({ ok: false, objectId: 'aircon-living', code: 'too-far' });
    await expect(asked).resolves.toEqual({ ok: false, objectId: 'aircon-living', code: 'too-far' });
  });

  it('answers two asks for one device in the order they were made, and each device its own', async () => {
    const { client, room } = liveRoom();
    const first = client.set('fan-living', 1);
    const second = client.set('fan-living', 2);
    const other = client.set('aircon-living', 0);
    room.deliver({ ok: true, objectId: 'aircon-living', setting: 0, targetC: 22 });
    room.deliver({ ok: true, objectId: 'fan-living', setting: 1, targetC: 24 });
    room.deliver({ ok: true, objectId: 'fan-living', setting: 2, targetC: 24 });
    await expect(other).resolves.toMatchObject({ objectId: 'aircon-living', setting: 0 });
    await expect(first).resolves.toMatchObject({ setting: 1 });
    await expect(second).resolves.toMatchObject({ setting: 2 });
  });

  it('gives up with null when the room never answers, and when the room goes away', async () => {
    const { client } = liveRoom();
    const silent = client.set('fan-living', 1);
    await vi.advanceTimersByTimeAsync(5000);
    await expect(silent).resolves.toBeNull();
    const pending = client.set('fan-living', 2);
    client.bind(null);
    await expect(pending).resolves.toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('ignores an answer that is not one, and a room it has left', () => {
    const { client, room } = liveRoom();
    room.deliver({ ok: true, objectId: 'fan-living' });
    client.bind(null);
    room.show({ 'fan-living': { ...FAN, setting: 3 } });
    expect(client.live).toBe(false);
    expect(client.all).toEqual({});
  });
});
