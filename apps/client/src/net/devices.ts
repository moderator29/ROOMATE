/**
 * The client's side of the devices a flat's room keeps: a fan, the AC, the
 * television. The wire contract is `packages/shared/src/devices.ts`; this
 * file is the one place in the client that speaks it.
 *
 * With no room, or in a room that does not keep the devices, everything is
 * quiet: `set` answers `null`, `live` is false and `all` is empty, so a
 * caller keeps its own settings exactly as it does today.
 */

import {
  DEVICE_MESSAGE,
  deviceAnswerSchema,
  deviceStateSchema,
  type DeviceAnswer,
  type DeviceView,
} from '@roomate/shared';

/** The little of a Colyseus room this file uses, so a test can stand in for one. */
export interface DeviceRoom {
  readonly state: unknown;
  send(type: string, message: unknown): void;
  onMessage(type: string, callback: (payload: unknown) => void): unknown;
  onStateChange(callback: () => void): unknown;
}

/** What every device in the flat is set to, by object id. */
export type DevicesById = Readonly<Record<string, DeviceView>>;

interface RawState {
  readonly devicesLive?: boolean;
  readonly devices?: { forEach: (callback: (device: unknown, id: string) => void) => void };
}

/** A set nobody answers is given up on, so a caller is never left waiting. */
const ANSWER_WAIT_MS = 5000;
const NOTHING: DevicesById = Object.freeze({});

interface Waiting {
  readonly resolve: (answer: DeviceAnswer | null) => void;
  readonly timer: ReturnType<typeof setTimeout>;
}

export class DeviceClient {
  #room: DeviceRoom | null = null;
  /** Goes up on every bind, so a listener on an old room knows to keep quiet. */
  #binding = 0;
  #live = false;
  #all: DevicesById = NOTHING;
  /** The room answers one object at a time, in the order asked. */
  readonly #waiting = new Map<string, Waiting[]>();
  readonly #listeners = new Set<() => void>();

  /** Follow this room, or none. The connection calls it on join and on leave. */
  bind(room: DeviceRoom | null): void {
    this.#binding += 1;
    const binding = this.#binding;
    for (const [objectId, queue] of [...this.#waiting]) {
      for (const waiting of queue) this.#settle(objectId, waiting, null);
    }
    this.#room = room;
    this.#set(false, NOTHING);
    if (room === null) return;
    room.onMessage(DEVICE_MESSAGE.answer, (payload) => {
      if (this.#binding !== binding) return;
      const answer = deviceAnswerSchema.safeParse(payload);
      if (!answer.success) return;
      const first = this.#waiting.get(answer.data.objectId)?.[0];
      if (first !== undefined) this.#settle(answer.data.objectId, first, answer.data);
    });
    room.onStateChange(() => {
      if (this.#binding === binding) this.#read(room);
    });
    this.#read(room);
  }

  /** True when the room in hand keeps the flat's devices. */
  get live(): boolean {
    return this.#live;
  }

  /** What each device is set to, as the room has it. The same value until something changes. */
  get all(): DevicesById {
    return this.#all;
  }

  /** Told when `all` or `live` would answer differently. Fits `useSyncExternalStore`. */
  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  /**
   * Ask the room to set a device. The answer is the room's; `null` means
   * there is nobody to ask (no room, or a room that does not keep the
   * devices) or no answer came: set your own, as today.
   */
  set(objectId: string, setting: number, targetC?: number): Promise<DeviceAnswer | null> {
    const room = this.#room;
    if (room === null || !this.#live) return Promise.resolve(null);
    return new Promise((resolve) => {
      const waiting: Waiting = {
        resolve,
        timer: setTimeout(() => this.#settle(objectId, waiting, null), ANSWER_WAIT_MS),
      };
      this.#waiting.set(objectId, [...(this.#waiting.get(objectId) ?? []), waiting]);
      room.send(DEVICE_MESSAGE.set, {
        objectId,
        setting,
        ...(targetC === undefined ? {} : { targetC }),
      });
    });
  }

  #settle(objectId: string, waiting: Waiting, answer: DeviceAnswer | null): void {
    clearTimeout(waiting.timer);
    const left = (this.#waiting.get(objectId) ?? []).filter((other) => other !== waiting);
    if (left.length === 0) this.#waiting.delete(objectId);
    else this.#waiting.set(objectId, left);
    waiting.resolve(answer);
  }

  #read(room: DeviceRoom): void {
    const state = room.state as RawState | null | undefined;
    const raw = state?.devices;
    // The schema arrives in pieces: until the map is decoded there is nothing to read.
    if (state?.devicesLive !== true || raw === undefined || typeof raw.forEach !== 'function') {
      this.#set(false, NOTHING);
      return;
    }
    const next: Record<string, DeviceView> = {};
    raw.forEach((device, id) => {
      const parsed = deviceStateSchema.safeParse(device);
      if (!parsed.success) return;
      const was = this.#all[id];
      const same =
        was !== undefined &&
        was.kind === parsed.data.kind &&
        was.setting === parsed.data.setting &&
        was.targetC === parsed.data.targetC;
      next[id] = same ? was : { ...parsed.data };
    });
    this.#set(true, next);
  }

  #set(live: boolean, next: DevicesById): void {
    const ids = Object.keys(next);
    const unchanged =
      live === this.#live &&
      ids.length === Object.keys(this.#all).length &&
      ids.every((id) => next[id] === this.#all[id]);
    if (unchanged) return;
    this.#live = live;
    this.#all = ids.length === 0 ? NOTHING : next;
    for (const listener of [...this.#listeners]) listener();
  }
}

/** The game's one device client. `HouseConnection` binds it to the room it is in. */
export const devices = new DeviceClient();
