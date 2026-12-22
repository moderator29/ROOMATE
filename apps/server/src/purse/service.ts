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

import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import {
  STARTER_PURSE_RULES,
  carryOver,
  credit,
  daysShown,
  playMinute,
  type DaysBefore,
  type PurseRules,
} from '@roomate/sim';
import type {
  PurseAnswer,
  PurseClaimLocal,
  PurseEntry,
  PurseGuest,
  PurseIntent,
  PursePays,
  PursePlayed,
  PurseView,
  PurseWearSlot,
  PurseWorkLeft,
  PurseWornAnswer,
  SpinBeginAnswer,
  SpinRevealAnswer,
  SpinState,
} from '@roomate/shared';
import {
  adopt,
  balanceOf,
  decideSeenChore,
  decideSeenDay,
  decideJarPay,
  type JarPay,
  type JarPayAnswer,
  decideClaimLocal,
  decideIntent,
  decideTakeOff,
  decideWear,
  openRecord,
  purseClock,
  viewOf,
  withDays,
  withToday,
  workLeftOf,
  type Decision,
  type PurseRecord,
  type SeenChore,
} from './ledger.js';
import { beginSpin, revealSpin, spinState } from './spin.js';
import { MemoryPurseStore, type PurseStore } from './store.js';

/** How many times a write is retried when somebody else wrote first. */
const WRITE_TRIES = 5;

/** What `serverCoins` switches on, by the intent's type. */
const SERVER_COIN_TYPES: ReadonlySet<string> = new Set(['shift', 'odd-job', 'roster']);

/** What the server settles that makes today a day played. A chore counts when the room saw it done. */
const MAKES_A_DAY: ReadonlySet<string> = new Set(['shift', 'odd-job']);

/** How long after the old count could not be read it is asked for again, in milliseconds. */
const OLD_COUNT_AGAIN_MS = 5 * 60_000;

/**
 * Reads the days an account had played before the server counted them. Null
 * for a player it does not know; throws when it could not be asked, which is
 * not the same thing.
 */
export type ReadDaysBefore = (profileId: string) => Promise<DaysBefore | null>;

/** How long after a debt could not be paid it is tried again, in milliseconds. */
const SETTLE_AGAIN_MS = 2000;

/** For a write that moves no coins: no ledger line is added, so the mark is never used. */
const NO_MARK = { intentId: '', type: '', id: '', count: 1 } as const;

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
  readonly #serverChores: boolean;
  readonly #serverHousehold: boolean;
  readonly #serverCoins: boolean;
  readonly #gifts: boolean;
  readonly #daysBefore: ReadDaysBefore | null;
  /** Not before this is the old count asked for again, after it could not be read. */
  #oldCountFrom = 0;
  /** The tail of each player's queue of decisions. */
  readonly #turns = new Map<string, Promise<void>>();
  readonly #listeners = new Set<Listener>();
  /** Tells the other server processes a purse was written, when there are any. */
  #publish: ((playerId: string) => void) | null = null;

  /**
   * `claimOpen` switches on the one-time claim of a browser's old save. Off
   * unless said, so a server cannot take claims before the client can send
   * the whole save, wardrobe included.
   *
   * `serverChores` says who pays a chore's wage, and it is one or the other,
   * never both. Off: the device asks (`earn`, type `chore`) and a chore the
   * room watches is noted and not paid. On: the room pays what it watches,
   * and the device's ask is refused. There is no setting in which one chore
   * can be paid by both.
   *
   * `serverHousehold` is the same switch for the day bonus. Off: the device
   * asks (`earn`, type `day-bonus`) and a day the room saw end is noted and
   * not paid. On: the room pays the days it saw end clean, and the device's
   * ask is refused.
   *
   * `serverCoins` is the switch for everything else a player is paid or
   * charged for (`docs/team/purse-contract.md`, section 8a). Off: those asks
   * are refused with `not-open`, nothing is written, and the device settles
   * them as it always did. On: the server's rule settles them, once for each
   * id. The prizes for days played go by the same switch.
   *
   * `gifts` is only said here, not kept: the room refuses or allows them.
   *
   * `daysBefore` reads an account's old count of days. Without it an account
   * is never told a number, and its page goes on as it did.
   */
  constructor(
    store: PurseStore,
    rules: PurseRules,
    now: () => number = Date.now,
    options: {
      readonly claimOpen?: boolean;
      readonly serverChores?: boolean;
      readonly serverHousehold?: boolean;
      readonly serverCoins?: boolean;
      readonly gifts?: boolean;
      readonly daysBefore?: ReadDaysBefore;
    } = {},
  ) {
    this.#store = store;
    this.#rules = rules;
    this.#now = now;
    this.#claimOpen = options.claimOpen ?? false;
    this.#serverChores = options.serverChores ?? false;
    this.#serverHousehold = options.serverHousehold ?? false;
    this.#serverCoins = options.serverCoins ?? false;
    this.#gifts = options.gifts ?? false;
    this.#daysBefore = options.daysBefore ?? null;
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

  /**
   * Join this purse to the other server processes.
   *
   * After every write here the player's id is published; a process that
   * hears another's reads the record again and tells its own listeners. The
   * bus carries an id and nothing else: the record always comes from the
   * store, so a message nobody should have sent can only cause a read.
   */
  share(bus: {
    publish: (playerId: string) => void;
    subscribe: (heard: (playerId: string) => void) => void;
  }): void {
    this.#publish = bus.publish;
    bus.subscribe((playerId) => {
      if (isSessionPurse(playerId) || this.#listeners.size === 0) return;
      this.#store
        .read(playerId)
        .then((record) => {
          if (record !== null) this.#notify(record);
        })
        .catch((error: unknown) => {
          console.error('Could not read a purse another process wrote:', error);
        });
    });
  }

  #tell(record: PurseRecord): void {
    this.#notify(record);
    if (!isSessionPurse(record.playerId)) this.#publish?.(record.playerId);
  }

  #notify(record: PurseRecord): void {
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
    return this.show(await this.arrive(playerId), before, limit);
  }

  /** A record as its owner sees it, with which payments are live and the days played. */
  show(record: PurseRecord, before?: number, limit?: number): PurseView {
    return { ...viewOf(record, before, limit), ...this.#told(record) };
  }

  /** The payments this server makes now, by name. */
  get pays(): PursePays[] {
    return [
      ...(this.#serverCoins ? (['work', 'days-played'] as const) : []),
      ...(this.#serverChores ? (['chores'] as const) : []),
      ...(this.#serverHousehold ? (['day-bonus'] as const) : []),
      ...(this.#gifts ? (['gifts'] as const) : []),
    ];
  }

  #told(record: PurseRecord): PursePlayed {
    // A visit has no days: it is gone when the player leaves.
    const days = isSessionPurse(record.playerId) ? null : daysShown(record.played, this.#now());
    return { pays: this.pays, ...(days === null ? {} : { days }) };
  }

  /** The player says he is there. Counted once a minute at the most, by this server's clock. */
  async minute(playerId: string): Promise<PursePlayed> {
    await this.arrive(playerId);
    return this.apply(playerId, (record) => {
      const now = this.#now();
      const next = withDays(record, record, playMinute(record.played, now), this.#serverCoins, now);
      return next === record ? { answer: this.#told(record) } : { answer: this.#told(next), next };
    });
  }

  /**
   * Bring an account's old count of days into its purse, once. When it cannot
   * be read nothing is written and nothing is said: it is asked again later.
   */
  async #bringOldDays(playerId: string): Promise<void> {
    if (this.#daysBefore === null || this.#now() < this.#oldCountFrom) return;
    let before: DaysBefore | null;
    try {
      before = await this.#daysBefore(playerId.slice('u_'.length));
    } catch (error) {
      this.#oldCountFrom = this.#now() + OLD_COUNT_AGAIN_MS;
      console.error('The old count of days could not be read yet:', error);
      return;
    }
    await this.apply<null>(playerId, (record) => {
      const played = carryOver(record.played, before);
      if (played === record.played) return { answer: null };
      const now = this.#now();
      return { answer: null, next: withDays(record, record, played, this.#serverCoins, now) };
    });
  }

  /**
   * The record of a player who has just turned up, with what they owe paid.
   *
   * A debt is left by a process that died between the two writes of a gift.
   * If it cannot be paid now either, it stays written down and the player is
   * let in all the same.
   */
  async arrive(playerId: string): Promise<PurseRecord> {
    const record = await this.read(playerId);
    const waits = record.played.waiting !== null && this.#daysBefore !== null;
    if (record.owed.length === 0 && !waits) return record;
    if (waits) await this.#bringOldDays(playerId);
    if (record.owed.length > 0) await this.#settleOrLater(playerId);
    return this.read(playerId);
  }

  /** Pay what is owed; when it cannot be written, try once more shortly. Never throws. */
  async #settleOrLater(playerId: string, again = true): Promise<number[]> {
    try {
      return await this.settle(playerId);
    } catch (error) {
      console.error('Coin owed to another purse could not be paid yet:', error);
      if (again) {
        setTimeout(() => void this.#settleOrLater(playerId, false), SETTLE_AGAIN_MS).unref();
      }
      return [];
    }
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
    return this.#inTurn(playerId, () => {
      const store = this.#storeFor(playerId);
      const attempt = async (): Promise<A> => {
        for (let tried = 0; tried < WRITE_TRIES; tried += 1) {
          const record = await this.read(playerId);
          const decision = decide(record);
          if (decision.next === undefined) return decision.answer;
          if (await store.write(decision.next, record.version)) {
            this.#tell(decision.next);
            return decision.answer;
          }
          // Lost to another process. Two that lose to each other and try
          // again at once would lose to each other again: step back for a
          // moment that is different for each, and longer every time.
          await new Promise((resolve) => setTimeout(resolve, (tried + 1) * (5 + randomInt(20))));
        }
        throw new PurseBusy();
      };
      /*
       * Where the store can hold the record against other processes, the
       * read, the decision and the write are one step and the write cannot
       * lose: without it, two processes pressing for one player could each
       * lose every one of their tries to the other and answer "busy" for a
       * purse that was never stuck (found by the two-store test under load).
       */
      return store.alone === undefined ? attempt() : store.alone(playerId, attempt);
    });
  }

  /** Whether this purse pays chores the room watches, rather than ones the device reports. */
  get paysSeenChores(): boolean {
    return this.#serverChores;
  }

  /** Whether the room's household is the one that counts: its jar, its day bonus. */
  get keepsHousehold(): boolean {
    return this.#serverHousehold;
  }

  /**
   * A day the room saw end clean. Pays the bonus, once for the purse's day,
   * when this purse pays for the room's household; otherwise pays nothing.
   */
  seenDay(playerId: string): Promise<PurseEntry | null> {
    if (!this.#serverHousehold) return Promise.resolve(null);
    return this.apply(playerId, (record) => decideSeenDay(record, this.#now()));
  }

  /** Coin out of this purse for a flat's rent jar. The room counts it in. */
  jarPay(playerId: string, pay: JarPay): Promise<JarPayAnswer> {
    return this.apply(playerId, (record) => decideJarPay(record, pay, this.#now()));
  }

  /** What paid work the player's day still holds, by the count the rules themselves use. */
  async workLeft(playerId: string): Promise<PurseWorkLeft> {
    const record = await this.read(playerId);
    return { settles: this.#serverCoins, ...workLeftOf(record, this.#now()) };
  }

  intent(playerId: string, intent: PurseIntent): Promise<PurseAnswer> {
    return this.apply(playerId, (record) => {
      // The other half of `serverHousehold`: when the room pays the day, the device cannot.
      if (this.#serverHousehold && intent.kind === 'earn' && intent.what.type === 'day-bonus') {
        return { answer: { ok: false, code: 'unknown', balanceMinor: balanceOf(record) } };
      }
      if (!this.#serverCoins && SERVER_COIN_TYPES.has(intent.what.type)) {
        return { answer: { ok: false, code: 'not-open', balanceMinor: balanceOf(record) } };
      }
      // The other half of `serverChores`: when the room pays, the device cannot.
      if (this.#serverChores && intent.kind === 'earn' && intent.what.type === 'chore') {
        return { answer: { ok: false, code: 'unknown', balanceMinor: balanceOf(record) } };
      }
      const now = this.#now();
      const decided = decideIntent(record, intent, this.#rules, now);
      const { answer, next } = decided;
      if (next === undefined || !answer.ok || !MAKES_A_DAY.has(intent.what.type)) return decided;
      const after = withToday(record, next, this.#serverCoins, now);
      return { answer: { ...answer, balanceMinor: balanceOf(after) }, next: after };
    });
  }

  /**
   * A chore the room watched through. Pays the wage, once for its key, when
   * this purse pays watched chores; otherwise pays nothing and says so.
   */
  seenChore(playerId: string, chore: SeenChore): Promise<PurseEntry | null> {
    if (!this.#serverChores) return Promise.resolve(null);
    return this.apply(playerId, (record) => {
      const now = this.#now();
      const { answer, next } = decideSeenChore(record, chore, now);
      return next === undefined
        ? { answer }
        : { answer, next: withToday(record, next, this.#serverCoins, now) };
    });
  }

  claimLocal(playerId: string, claim: PurseClaimLocal): Promise<PurseAnswer> {
    return this.apply(playerId, (record) =>
      decideClaimLocal(record, claim, this.#now(), this.#claimOpen),
    );
  }

  /**
   * Take coins from one purse for another, as one write.
   *
   * `decide` takes the coins and, in the same record, writes that they are
   * owed to the other purse. That one write is the gift: from then on the
   * coins are either in the other purse or owed to it, never nowhere, and
   * there is nothing to undo. `settle` then writes them into the other
   * purse, marked with the transfer's id so that doing it twice does it
   * once, and clears the debt. If the process dies in between, the debt is
   * still in the record and is settled the next time the purse is read.
   *
   * Throws only when nothing was written. Returns the giver's answer and,
   * when it was settled now, what the taker has afterwards; null means the
   * coins are owed and will be paid.
   */
  async give<A>(
    fromId: string,
    decide: (record: PurseRecord) => Decision<A>,
  ): Promise<{ answer: A; takerBalanceMinor: number | null }> {
    const answer = await this.apply(fromId, decide);
    // Taken and owed is given: that the second write has to wait is not a no.
    const balances = await this.#settleOrLater(fromId);
    return { answer, takerBalanceMinor: balances.at(-1) ?? null };
  }

  /** Write everything this purse owes into the purses it is owed to. */
  async settle(fromId: string): Promise<number[]> {
    const balances: number[] = [];
    const owing = (await this.read(fromId)).owed;
    for (const debt of owing) {
      let paid: number | null;
      try {
        paid = await this.apply<number>(debt.to, (record) => {
          const wallet = record.till.holdings.wallet;
          // Written before, by a run that died before it could clear the debt.
          if (record.marks.some((mark) => mark.intentId === debt.transferId)) {
            return { answer: wallet.balanceMinor };
          }
          const got = credit(
            wallet,
            debt.amountMinor,
            'transfer-in',
            debt.note,
            purseClock(record, this.#now()),
            fromId.toLowerCase(),
          );
          if (!got.ok) return { answer: wallet.balanceMinor };
          return {
            answer: got.wallet.balanceMinor,
            next: adopt(
              record,
              { wallet: got.wallet },
              { intentId: debt.transferId, type: debt.type, id: debt.id, count: 1 },
              this.#now(),
            ),
          };
        });
      } catch (error) {
        if (error instanceof PurseBusy) throw error;
        // The other purse is gone: a visit that ended. The coins come home.
        paid = null;
      }
      await this.apply<null>(fromId, (record) => {
        const owed = record.owed.filter((other) => other.transferId !== debt.transferId);
        if (owed.length === record.owed.length) return { answer: null };
        if (paid !== null) {
          return { answer: null, next: adopt(record, { owed }, NO_MARK, this.#now()) };
        }
        const back = credit(
          record.till.holdings.wallet,
          debt.amountMinor,
          'refund',
          debt.note,
          purseClock(record, this.#now()),
        );
        return {
          answer: null,
          next: adopt(
            record,
            back.ok ? { owed, wallet: back.wallet } : { owed },
            { intentId: `back-${debt.transferId}`, type: debt.type, id: debt.id, count: 1 },
            this.#now(),
          ),
        };
      });
      if (paid !== null) balances.push(paid);
    }
    return balances;
  }

  /** Where this player stands with the character spin. */
  async spinState(playerId: string): Promise<SpinState> {
    const record = await this.read(playerId);
    return spinState(record.spin, playerId, this.#now());
  }

  /** Begin a spin: the server fixes its secret and promises it. */
  spinBegin(playerId: string): Promise<SpinBeginAnswer> {
    const secret = randomBytes(32).toString('hex');
    return this.apply(playerId, (record) => {
      const step = beginSpin(record.spin, playerId, secret, this.#now());
      return step.next === undefined
        ? { answer: step.answer }
        : { answer: step.answer, next: adopt(record, { spin: step.next }, NO_MARK, this.#now()) };
    });
  }

  /** Reveal the spin that was begun, with the device's own seed. */
  spinReveal(playerId: string, clientSeed: string): Promise<SpinRevealAnswer> {
    return this.apply(playerId, (record) => {
      const step = revealSpin(record.spin, playerId, clientSeed, this.#now());
      return step.next === undefined
        ? { answer: step.answer }
        : { answer: step.answer, next: adopt(record, { spin: step.next }, NO_MARK, this.#now()) };
    });
  }

  wear(playerId: string, itemId: string): Promise<PurseWornAnswer> {
    return this.apply(playerId, (record) => decideWear(record, itemId, this.#now()));
  }

  takeOff(playerId: string, slot: PurseWearSlot): Promise<PurseWornAnswer> {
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
