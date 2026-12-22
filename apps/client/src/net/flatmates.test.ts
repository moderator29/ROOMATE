/**
 * The room's flatmates as the client reads them, against state recorded
 * from the server.
 *
 * `flatmates.recorded.json` is real: the views `apps/server/src/rooms/
 * flatmates.ts` produced for a flat opening at seven in the morning (seed
 * 7), one frame for each step on which something changed, with one flatmate
 * taken into a comedy bit for three frames and let go again.
 */

import { describe, expect, it, vi } from 'vitest';
import { flatmateStateSchema, type FlatmateState } from '@roomate/shared';
import recorded from './flatmates.recorded.json' with { type: 'json' };
import {
  RoomFlatmates,
  flatmatesSource,
  type FlatmateRoom,
  type FlatmateView,
  type FlatmatesSource,
} from './flatmates.ts';

type Frame = Readonly<Record<string, FlatmateState>>;

const FRAMES: readonly Frame[] = recorded.frames.map((frame) =>
  Object.fromEntries(
    Object.entries(frame.flatmates).map(([id, mate]) => [id, flatmateStateSchema.parse(mate)]),
  ),
);

function frame(index: number): Frame {
  const found = FRAMES[index];
  if (found === undefined) throw new Error(`no frame ${String(index)}`);
  return found;
}

class FakeRoom implements FlatmateRoom {
  state: { flatmatesLive?: boolean; flatmates?: Map<string, unknown> } = {};
  readonly #onState: (() => void)[] = [];

  onStateChange(callback: () => void): void {
    this.#onState.push(callback);
  }

  /** A patch arrives: the room's state as of this frame. */
  show(flatmates: Readonly<Record<string, unknown>>, live = true): void {
    this.state = { flatmatesLive: live, flatmates: new Map(Object.entries(flatmates)) };
    for (const callback of this.#onState) callback();
  }
}

/** A stand-in for the device's own sim. */
function localWith(views: readonly FlatmateView[]): FlatmatesSource & { change(): void } {
  const listeners = new Set<() => void>();
  return {
    flatmates: () => views,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    change: () => {
      for (const listener of listeners) listener();
    },
  };
}

const LOCAL_BOSS: FlatmateView = {
  id: 'boss',
  activity: 'idle',
  at: { x: 1, z: 1 },
  to: null,
  objectId: null,
  verb: null,
  seat: 0,
  since: 0,
  staged: false,
};

describe('the recording', () => {
  it('is what the server sends: every frame passes the shared schema', () => {
    expect(FRAMES.length).toBeGreaterThan(10);
    expect(Object.keys(frame(0)).sort()).toEqual(['billpayer', 'boss', 'bosslady', 'freeloader']);
  });
});

describe('reading the room', () => {
  it('has nobody and is not live with no room, and in a room that does not run the flatmates', () => {
    const source = new RoomFlatmates();
    expect(source.live).toBe(false);
    expect(source.flatmates()).toEqual([]);
    const room = new FakeRoom();
    source.bind(room);
    expect(source.live).toBe(false);
    room.show(frame(5), false);
    expect(source.live).toBe(false);
    expect(source.flatmates()).toEqual([]);
  });

  it('turns a walking leg into where from and where to, and a rest into the thing and the seat', () => {
    const source = new RoomFlatmates();
    const room = new FakeRoom();
    source.bind(room);
    room.show(frame(7));
    const byId = new Map(source.flatmates().map((view) => [view.id, view]));
    const walker = byId.get('boss');
    expect(walker).toMatchObject({ activity: 'walking', objectId: 'laptop-desk-b', staged: false });
    expect(walker?.to).not.toBeNull();
    expect(walker?.to).not.toEqual(walker?.at);
    const sleeper = byId.get('freeloader');
    expect(sleeper).toMatchObject({ activity: 'using', objectId: 'bed-a', seat: 0, to: null });
    expect(sleeper?.verb).not.toBeNull();
    // At rest with nothing in hand, there is no thing and no verb: null, not an empty string.
    room.show(frame(0));
    expect(source.flatmates()[0]).toMatchObject({ activity: 'idle', objectId: null, verb: null });
  });

  it('keeps a stable order, whatever order the state arrives in', () => {
    const source = new RoomFlatmates();
    const room = new FakeRoom();
    source.bind(room);
    room.show(frame(3));
    const ids = source.flatmates().map((view) => view.id);
    expect(ids).toEqual([...ids].sort());
    room.show(Object.fromEntries(Object.entries(frame(3)).reverse()));
    expect(source.flatmates().map((view) => view.id)).toEqual(ids);
  });

  it('through the whole recording, tells its listeners only when somebody changed, and re-uses whoever did not', () => {
    const source = new RoomFlatmates();
    const room = new FakeRoom();
    const told = vi.fn();
    source.subscribe(told);
    source.bind(room);
    room.show(frame(0));
    expect(told).toHaveBeenCalledTimes(1);
    for (let index = 1; index < FRAMES.length; index += 1) {
      const before = new Map(source.flatmates().map((view) => [view.id, view]));
      const calls = told.mock.calls.length;
      room.show(frame(index));
      const changed = Object.keys(frame(index)).filter(
        (id) => JSON.stringify(frame(index)[id]) !== JSON.stringify(frame(index - 1)[id]),
      );
      expect(told.mock.calls.length).toBe(calls + (changed.length > 0 ? 1 : 0));
      for (const view of source.flatmates()) {
        if (!changed.includes(view.id)) expect(view).toBe(before.get(view.id));
      }
      // The same patch again is nothing new.
      const value = source.flatmates();
      room.show({ ...frame(index) });
      expect(source.flatmates()).toBe(value);
    }
  });

  it('drops a flatmate the state no longer has, and anything in it that is not a flatmate', () => {
    const source = new RoomFlatmates();
    const room = new FakeRoom();
    source.bind(room);
    const { boss: _gone, ...rest } = frame(5);
    room.show({ ...rest, nonsense: { id: 'nonsense', activity: 'flying' } });
    expect(source.flatmates().map((view) => view.id)).toEqual(Object.keys(rest).sort());
  });
});

describe('a late joiner', () => {
  it('reads the flat as it stands, from a state that arrived before the listener', () => {
    const room = new FakeRoom();
    room.show(frame(13));
    const source = new RoomFlatmates();
    source.bind(room);
    expect(source.live).toBe(true);
    const there = new RoomFlatmates();
    const from = new FakeRoom();
    there.bind(from);
    for (const state of FRAMES) from.show(state);
    // The same as somebody who watched every step.
    expect(source.flatmates()).toEqual(there.flatmates());
    // Each walker can be placed along their leg: where from, where to, since when.
    for (const view of source.flatmates()) {
      expect(view.since).toBeGreaterThan(0);
      if (view.activity === 'walking') expect(view.to).not.toBeNull();
    }
  });

  it('waits for a state that has not been decoded yet', () => {
    const room = new FakeRoom();
    const source = new RoomFlatmates();
    source.bind(room);
    expect(source.live).toBe(false);
    room.show(frame(2));
    expect(source.live).toBe(true);
  });
});

describe('a flatmate entering a comedy bit', () => {
  it('is marked staged for as long as the bit has them, and stops changing', () => {
    const source = new RoomFlatmates();
    const room = new FakeRoom();
    source.bind(room);
    const staged = (index: number): FlatmateView | undefined => {
      room.show(frame(index));
      return source.flatmates().find((view) => view.id === 'billpayer');
    };
    expect(staged(7)?.staged).toBe(false);
    const entered = staged(8);
    expect(entered?.staged).toBe(true);
    // While the bit runs the others go on, and this one is the very same object.
    expect(staged(9)).toBe(entered);
    expect(staged(10)).toBe(entered);
    const released = staged(11);
    expect(released?.staged).toBe(false);
    expect(released).not.toBe(entered);
  });
});

describe('choosing between the room and the device', () => {
  it('reads the device alone, the room in a flat that runs them, and the device again on leaving', () => {
    const local = localWith([LOCAL_BOSS]);
    const room = new RoomFlatmates();
    const source = flatmatesSource(local, room);
    const told = vi.fn();
    const stop = source.subscribe(told);
    expect(source.flatmates()).toEqual([LOCAL_BOSS]);

    const shared = new FakeRoom();
    room.bind(shared);
    shared.show(frame(7));
    expect(told).toHaveBeenCalled();
    expect(source.flatmates().map((view) => view.id)).toEqual(Object.keys(frame(7)).sort());

    room.bind(null);
    expect(source.flatmates()).toEqual([LOCAL_BOSS]);
    const calls = told.mock.calls.length;
    local.change();
    expect(told.mock.calls.length).toBe(calls + 1);
    stop();
    local.change();
    expect(told.mock.calls.length).toBe(calls + 1);
  });

  it('falls back to the device in a flat whose server has the switch off', () => {
    const local = localWith([LOCAL_BOSS]);
    const room = new RoomFlatmates();
    const source = flatmatesSource(local, room);
    const shared = new FakeRoom();
    room.bind(shared);
    shared.show({}, false);
    expect(room.live).toBe(false);
    expect(source.flatmates()).toEqual([LOCAL_BOSS]);
    // And if that server is restarted with it on, the room's take over.
    shared.show(frame(1), true);
    expect(source.flatmates()).toHaveLength(4);
  });

  it('ignores a room it has left', () => {
    const room = new RoomFlatmates();
    const old = new FakeRoom();
    room.bind(old);
    old.show(frame(3));
    room.bind(null);
    old.show(frame(4));
    expect(room.live).toBe(false);
    expect(room.flatmates()).toEqual([]);
  });
});
