/**
 * Keeping a household for a room: take it, save it, give it back.
 *
 * One room keeps a household at a time. A room takes a lease when the
 * flat's owner walks in, renews it with every save, and lets go when it
 * closes. A second room for the same home (the owner in two tabs, or the
 * same flat opened through two server processes) is told the home is taken
 * and keeps notes of its own that are never saved: two rooms never merge
 * two jars. A room whose process died stops renewing, and the lease runs
 * out by itself.
 */

import { HOME_SERVER } from '@roomate/content';
import type { SimClock } from '@roomate/sim';
import { MemoryHomeStore, type HomeStore } from './store.js';
import type { HomeRecord, Member, SavedDevice, StoredHousehold } from './record.js';

/** What a room hands over to be kept. */
export interface HomeState {
  readonly household: StoredHousehold;
  readonly clock: SimClock;
  readonly paidIn: readonly string[];
  readonly members: readonly Member[];
  readonly devices: readonly SavedDevice[];
  /** The home those devices are in, by interior id. */
  readonly place: string;
}

const TRIES = 5;

export class Homes {
  readonly #store: HomeStore;
  readonly #now: () => number;

  constructor(store: HomeStore, now: () => number = Date.now) {
    this.#store = store;
    this.#now = now;
  }

  #lease(by: string): { by: string; until: number } {
    return { by, until: this.#now() + HOME_SERVER.leaseSeconds * 1000 };
  }

  #heldByAnother(record: HomeRecord, by: string): boolean {
    return record.lease !== null && record.lease.by !== by && record.lease.until > this.#now();
  }

  /**
   * Take the household for the room `by`. The saved one if there is one,
   * else `fresh` saved as the first. `busy` when another room has it.
   */
  async take(homeId: string, by: string, fresh: () => HomeState): Promise<HomeRecord | 'busy'> {
    for (let attempt = 0; attempt < TRIES; attempt += 1) {
      const stored = await this.#store.read(homeId);
      if (stored !== null && this.#heldByAnother(stored, by)) return 'busy';
      const next: HomeRecord =
        stored === null
          ? { homeId, version: 1, ...fresh(), lease: this.#lease(by), savedAt: this.#now() }
          : { ...stored, version: stored.version + 1, lease: this.#lease(by) };
      if (await this.#store.write(next, stored?.version ?? null)) return next;
    }
    return 'busy';
  }

  /**
   * Save what the room has, and renew its lease. False when the room no
   * longer holds the home (its lease ran out and another room took it):
   * nothing is written and the room must stop treating the home as its own.
   */
  async save(homeId: string, by: string, state: HomeState): Promise<boolean> {
    for (let attempt = 0; attempt < TRIES; attempt += 1) {
      const stored = await this.#store.read(homeId);
      if (stored === null || stored.lease?.by !== by) return false;
      const next: HomeRecord = {
        homeId,
        version: stored.version + 1,
        household: state.household,
        clock: state.clock,
        members: state.members,
        devices: state.devices,
        place: state.place,
        paidIn: state.paidIn.slice(-HOME_SERVER.paidInKept),
        lease: this.#lease(by),
        savedAt: this.#now(),
      };
      if (await this.#store.write(next, stored.version)) return true;
    }
    return false;
  }

  /** Let go, so the next room does not wait for the lease to run out. */
  async release(homeId: string, by: string): Promise<void> {
    for (let attempt = 0; attempt < TRIES; attempt += 1) {
      const stored = await this.#store.read(homeId);
      if (stored === null || stored.lease?.by !== by) return;
      const next: HomeRecord = { ...stored, version: stored.version + 1, lease: null };
      if (await this.#store.write(next, stored.version)) return;
    }
  }
}

let shared = new Homes(new MemoryHomeStore());

export function sharedHomes(): Homes {
  return shared;
}

export function setSharedHomes(homes: Homes): void {
  shared = homes;
}
