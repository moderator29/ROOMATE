/**
 * The purse: read, decide, write once.
 *
 * `ledger.ts` decides; the store keeps. This is the loop between them. It
 * reads the player's record, asks the ledger, and writes the result only if
 * nobody else wrote in between. If somebody did, it reads again and decides
 * again from the new record, so a second server process, or a second tab,
 * can never make a balance be written from a stale read.
 *
 * The routes and the rooms both come through here, so a thing bought at a
 * till over HTTP and a ticket bought in a flat over the socket spend the
 * same coins.
 */

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { WearSlot } from '@roomate/content';
import { STARTER_PURSE_RULES, type PurseRules } from '@roomate/sim';
import type {
  PurseAnswer,
  PurseClaimLocal,
  PurseGuest,
  PurseIntent,
  PurseView,
  PurseWornAnswer,
} from '@roomate/shared';
import {
  decideClaimLocal,
  decideIntent,
  decideTakeOff,
  decideWear,
  openRecord,
  viewOf,
  type Decision,
  type PurseRecord,
} from './ledger.js';
import { MemoryPurseStore, type PurseStore } from './store.js';

/** How many times a write is retried when somebody else wrote first. */
const WRITE_TRIES = 5;

/** Thrown when a write kept losing. Nothing was written; the caller may retry. */
export class PurseBusy extends Error {
  constructor() {
    super('The purse could not be written just now.');
    this.name = 'PurseBusy';
  }
}

function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

/** The id an account's purse is kept under. */
export function accountPlayerId(profileId: string): string {
  return `u_${profileId}`;
}

/**
 * Whether this purse lasts only as long as one connection.
 *
 * A client that names no account and no guest purse still gets pocket money
 * for the visit, as it always did. It is kept in memory, it dies with the
 * connection, and nothing in it can ever reach a purse that lasts: see
 * `mayGive`.
 */
export function isSessionPurse(playerId: string): boolean {
  return playerId.startsWith('s_');
}

/**
 * Whether coins may move from one purse to another.
 *
 * A visit's pocket money is handed out fresh every time somebody walks in.
 * If it could be given to a purse that lasts, walking in and out would mint
 * coins for ever. So it may go to another visit's pocket and nowhere else.
 */
export function mayGive(fromId: string, toId: string): boolean {
  return !isSessionPurse(fromId) || isSessionPurse(toId);
}

type Listener = (record: PurseRecord) => void;

export class Purse {
  readonly #store: PurseStore;
  /** Pocket money for visits with no purse of their own. Never written to disk. */
  readonly #visits = new MemoryPurseStore();
  readonly #rules: PurseRules;
  readonly #now: () => number;
  readonly #claimOpen: boolean;
  /** The tail of each player's queue of decisions. */
  readonly #turns = new Map<string, Promise<void>>();
  readonly #listeners = new Set<Listener>();

  /**
   * `claimOpen` switches on the one-time claim of a browser's old save. Off
   * unless said, so a server cannot take claims before the client can send
   * the whole save, wardrobe included.
   */
  constructor(
    store: PurseStore,
    rules: PurseRules,
    now: () => number = Date.now,
    options: { readonly claimOpen?: boolean } = {},
  ) {
    this.#store = store;
    this.#rules = rules;
    this.#now = now;
    this.#claimOpen = options.claimOpen ?? false;
  }

  #storeFor(playerId: string): PurseStore {
    return isSessionPurse(playerId) ? this.#visits : this.#store;
  }

  /** Be told after every write, with the record as written. Returns the way to stop. */
  onChange(listener: Listener): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  #tell(record: PurseRecord): void {
    for (const listener of this.#listeners) {
      try {
        listener(record);
      } catch (error) {
        // A listener is somebody drawing a number. It must not undo a write.
        console.error('A purse listener failed:', error);
      }
    }
  }

  /** Open a purse for a browser with no account, and hand it its secret once. */
  async openGuest(): Promise<PurseGuest> {
    const playerId = `g_${randomBytes(16).toString('base64url')}`;
    const secret = randomBytes(32).toString('base64url');
    const written = await this.#store.write(
      openRecord(playerId, this.#now(), hashSecret(secret)),
      null,
    );
    if (!written) throw new PurseBusy();
    return { playerId, secret };
  }

  /** Whether this is the secret that guest's browser was given. */
  async isGuest(playerId: string, secret: string): Promise<boolean> {
    if (!playerId.startsWith('g_')) return false;
    const record = await this.#store.read(playerId);
    if (record?.secretHash === undefined) return false;
    const given = Buffer.from(hashSecret(secret), 'hex');
    const kept = Buffer.from(record.secretHash, 'hex');
    return given.length === kept.length && timingSafeEqual(given, kept);
  }

  /** Pocket money for one visit by a client with no purse of its own. */
  async openVisit(sessionId: string): Promise<PurseRecord> {
    const record = openRecord(`s_${sessionId}`, this.#now());
    await this.#visits.write(record, null);
    return record;
  }

  /** The visit is over: its pocket money goes with it. */
  closeVisit(playerId: string): void {
    if (isSessionPurse(playerId)) this.#visits.forget(playerId);
  }

  /** The record, opened with the starting balance the first time an account asks. */
  async read(playerId: string): Promise<PurseRecord> {
    const found = await this.#storeFor(playerId).read(playerId);
    if (found !== null) return found;
    // A guest's purse is opened by `openGuest`, a visit's by `openVisit`: an
    // id of theirs that names no record is nobody's, and nothing is opened.
    if (!playerId.startsWith('u_')) throw new Error('No such purse.');
    const opened = openRecord(playerId, this.#now());
    if (await this.#store.write(opened, null)) return opened;
    const raced = await this.#store.read(playerId);
    if (raced === null) throw new PurseBusy();
    return raced;
  }

  async view(playerId: string, before?: number, limit?: number): Promise<PurseView> {
    return viewOf(await this.read(playerId), before, limit);
  }

  /**
   * One decision at a time for each player in this process.
   *
   * The store's version check is what makes two processes safe, and it
   * would make this one correct too, but by making every loser read and
   * decide again: twenty presses at once meant most of them ran out of
   * tries and were told the purse was busy. Lining them up here means a
   * write in this process only ever loses to another process.
   */
  #inTurn<T>(playerId: string, work: () => Promise<T>): Promise<T> {
    const result = (this.#turns.get(playerId) ?? Promise.resolve()).then(work);
    const settled = result.then(
      () => undefined,
      () => undefined,
    );
    this.#turns.set(playerId, settled);
    void settled.then(() => {
      if (this.#turns.get(playerId) === settled) this.#turns.delete(playerId);
    });
    return result;
  }

  /**
   * Read the player's record, decide, and write what was decided, once.
   *
   * `decide` may run more than once, each time on a fresher record, so it
   * must be a function of the record it is given and nothing it remembers.
   */
  apply<A>(playerId: string, decide: (record: PurseRecord) => Decision<A>): Promise<A> {
    return this.#inTurn(playerId, async () => {
      const store = this.#storeFor(playerId);
      for (let attempt = 0; attempt < WRITE_TRIES; attempt += 1) {
        const record = await this.read(playerId);
        const decision = decide(record);
        if (decision.next === undefined) return decision.answer;
        if (await store.write(decision.next, record.version)) {
          this.#tell(decision.next);
          return decision.answer;
        }
      }
      throw new PurseBusy();
    });
  }

  intent(playerId: string, intent: PurseIntent): Promise<PurseAnswer> {
    return this.apply(playerId, (record) => decideIntent(record, intent, this.#rules, this.#now()));
  }

  claimLocal(playerId: string, claim: PurseClaimLocal): Promise<PurseAnswer> {
    return this.apply(playerId, (record) =>
      decideClaimLocal(record, claim, this.#now(), this.#claimOpen),
    );
  }

  wear(playerId: string, itemId: string): Promise<PurseWornAnswer> {
    return this.apply(playerId, (record) => decideWear(record, itemId, this.#now()));
  }

  takeOff(playerId: string, slot: WearSlot): Promise<PurseWornAnswer> {
    return this.apply(playerId, (record) => decideTakeOff(record, slot, this.#now()));
  }
}

/**
 * The purse this process uses.
 *
 * The routes are handed one; a room is built by the matchmaker and cannot be
 * handed anything, so it asks here. Until the server sets one, it is a purse
 * in memory, which is what a test of a room wants.
 */
let shared: Purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);

export function sharedPurse(): Purse {
  return shared;
}

export function setSharedPurse(purse: Purse): void {
  shared = purse;
}
