/**
 * The purse: read, decide, write once.
 *
 * `ledger.ts` decides; the store keeps. This is the loop between them. It
 * reads the player's record, asks the ledger, and writes the result only if
 * nobody else wrote in between. If somebody did, it reads again and decides
 * again from the new record, so a second server process, or a second tab,
 * can never make a balance be written from a stale read.
 */

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { PurseRules } from '@roomate/sim';
import type {
  PurseAnswer,
  PurseClaimLocal,
  PurseGuest,
  PurseIntent,
  PurseView,
} from '@roomate/shared';
import {
  decideClaimLocal,
  decideIntent,
  openRecord,
  viewOf,
  type Decision,
  type PurseRecord,
} from './ledger.js';
import type { PurseStore } from './store.js';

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

export class Purse {
  readonly #store: PurseStore;
  readonly #rules: PurseRules;
  readonly #now: () => number;
  /** The tail of each player's queue of decisions. */
  readonly #turns = new Map<string, Promise<void>>();

  constructor(store: PurseStore, rules: PurseRules, now: () => number = Date.now) {
    this.#store = store;
    this.#rules = rules;
    this.#now = now;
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

  /** The record, opened with the starting balance the first time it is asked for. */
  async #recordOf(playerId: string): Promise<PurseRecord> {
    const found = await this.#store.read(playerId);
    if (found !== null) return found;
    // A guest's purse is opened by `openGuest` and nowhere else: an id that
    // names no record is not a guest, so there is nothing to open here.
    if (!playerId.startsWith('u_')) throw new Error('No such purse.');
    const opened = openRecord(playerId, this.#now());
    if (await this.#store.write(opened, null)) return opened;
    const raced = await this.#store.read(playerId);
    if (raced === null) throw new PurseBusy();
    return raced;
  }

  async view(playerId: string): Promise<PurseView> {
    return viewOf(await this.#recordOf(playerId));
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

  #apply(playerId: string, decide: (record: PurseRecord) => Decision): Promise<PurseAnswer> {
    return this.#inTurn(playerId, async () => {
      for (let attempt = 0; attempt < WRITE_TRIES; attempt += 1) {
        const record = await this.#recordOf(playerId);
        const decision = decide(record);
        if (decision.next === undefined) return decision.answer;
        if (await this.#store.write(decision.next, record.version)) return decision.answer;
      }
      throw new PurseBusy();
    });
  }

  intent(playerId: string, intent: PurseIntent): Promise<PurseAnswer> {
    return this.#apply(playerId, (record) =>
      decideIntent(record, intent, this.#rules, this.#now()),
    );
  }

  claimLocal(playerId: string, claim: PurseClaimLocal): Promise<PurseAnswer> {
    return this.#apply(playerId, (record) =>
      decideClaimLocal(record, claim.intentId, claim.statedMinor, this.#now()),
    );
  }
}
