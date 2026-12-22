/**
 * The flatmates, from the room.
 *
 * In a shared flat the server simulates the flatmates once for everybody
 * (`docs/team/flatmates-contract.md`). This file is the client's reading of
 * that: `state.flatmates` made into the one shape a flatmate is drawn from,
 * whoever worked it out. Alone, with no room, the device's own sim fills
 * the same shape, and `flatmatesSource` picks between the two, so nothing
 * that draws a flatmate knows or cares which it is reading.
 *
 * What comes from the room is a leg to walk or a thing to be on, never a
 * position per frame: the device walks the body along the leg at the
 * walking pace and seats it with the same call it uses for a player.
 *
 * Nothing in `scene/` is imported here, and nothing there imports this yet:
 * the swap is the bodies lane's.
 */

import { flatmateStateSchema } from '@roomate/shared';

/** One flatmate, as anything that draws one reads them. */
export interface FlatmateView {
  /** Their character id, as content names them. */
  readonly id: string;
  readonly activity: 'idle' | 'walking' | 'using';
  /** Where they were when this leg, or this use, began. */
  readonly at: { readonly x: number; readonly z: number };
  /** Where this leg ends, or null when they are not walking anywhere. */
  readonly to: { readonly x: number; readonly z: number } | null;
  /** The thing in use, or being walked to. */
  readonly objectId: string | null;
  readonly verb: string | null;
  readonly seat: number;
  /** The sim minute this leg or this use began, for placing a body part-way along. */
  readonly since: number;
  /** A comedy bit is directing them: play the stage's directions, not this. */
  readonly staged: boolean;
}

export interface FlatmatesSource {
  /** Every flatmate, in a stable order. The same value until something changes. */
  flatmates(): readonly FlatmateView[];
  /** Told when `flatmates()` would answer differently. Fits `useSyncExternalStore`. */
  subscribe(listener: () => void): () => void;
}

/** The little of a Colyseus room this file uses, so a test can stand in for one. */
export interface FlatmateRoom {
  readonly state: unknown;
  onStateChange(callback: () => void): unknown;
}

interface RawState {
  readonly flatmatesLive?: boolean;
  readonly flatmates?: { forEach: (callback: (mate: unknown, id: string) => void) => void };
}

const NOBODY: readonly FlatmateView[] = Object.freeze([]);

function same(a: FlatmateView, b: FlatmateView): boolean {
  return (
    a.id === b.id &&
    a.activity === b.activity &&
    a.at.x === b.at.x &&
    a.at.z === b.at.z &&
    a.to?.x === b.to?.x &&
    a.to?.z === b.to?.z &&
    a.objectId === b.objectId &&
    a.verb === b.verb &&
    a.seat === b.seat &&
    a.since === b.since &&
    a.staged === b.staged
  );
}

/** The room's flatmates. `HouseConnection` binds it to the room it is in. */
export class RoomFlatmates implements FlatmatesSource {
  /** Goes up on every bind, so a listener on an old room knows to keep quiet. */
  #binding = 0;
  #live = false;
  #views: readonly FlatmateView[] = NOBODY;
  readonly #listeners = new Set<() => void>();

  /** Follow this room, or none. Called on join and on leave. */
  bind(room: FlatmateRoom | null): void {
    this.#binding += 1;
    const binding = this.#binding;
    this.#set(false, NOBODY);
    if (room === null) return;
    room.onStateChange(() => {
      if (this.#binding === binding) this.#read(room);
    });
    this.#read(room);
  }

  /**
   * True when the room in hand simulates the flatmates. False in solo play,
   * in a shared place, and in a flat whose server leaves them to the device.
   */
  get live(): boolean {
    return this.#live;
  }

  flatmates(): readonly FlatmateView[] {
    return this.#views;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  #read(room: FlatmateRoom): void {
    const state = room.state as RawState | null | undefined;
    const raw = state?.flatmates;
    // The schema arrives in pieces: until the map is decoded there is nothing to read.
    if (state?.flatmatesLive !== true || raw === undefined || typeof raw.forEach !== 'function') {
      this.#set(false, NOBODY);
      return;
    }
    const before = new Map(this.#views.map((view) => [view.id, view]));
    const next: FlatmateView[] = [];
    raw.forEach((mate) => {
      const parsed = flatmateStateSchema.safeParse(mate);
      if (!parsed.success) return;
      const read = parsed.data;
      const view: FlatmateView = {
        id: read.id,
        activity: read.activity,
        at: { x: read.atX, z: read.atZ },
        to: read.walking ? { x: read.toX, z: read.toZ } : null,
        objectId: read.objectId === '' ? null : read.objectId,
        verb: read.verb === '' ? null : read.verb,
        seat: read.seat,
        since: read.since,
        staged: read.staged,
      };
      // A flatmate who has not changed keeps the very same object, so a
      // component that draws one does not draw them again for a neighbour's step.
      const was = before.get(view.id);
      next.push(was !== undefined && same(was, view) ? was : view);
    });
    next.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    this.#set(true, next);
  }

  #set(live: boolean, views: readonly FlatmateView[]): void {
    const unchanged =
      live === this.#live &&
      views.length === this.#views.length &&
      views.every((view, index) => view === this.#views[index]);
    if (unchanged) return;
    this.#live = live;
    this.#views = views.length === 0 ? NOBODY : views;
    for (const listener of [...this.#listeners]) listener();
  }
}

/** The game's one reading of the room's flatmates. */
export const roomFlatmates = new RoomFlatmates();

/**
 * The flatmates to draw: the room's when the room runs them, else `local`,
 * the device's own. It moves between the two by itself as the player joins
 * and leaves, and tells its subscribers when it does.
 */
export function flatmatesSource(
  local: FlatmatesSource,
  room: RoomFlatmates = roomFlatmates,
): FlatmatesSource {
  return {
    flatmates: () => (room.live ? room.flatmates() : local.flatmates()),
    subscribe: (listener) => {
      const stops = [room.subscribe(listener), local.subscribe(listener)];
      return () => {
        for (const stop of stops) stop();
      };
    },
  };
}
