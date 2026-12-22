/**
 * The purse's rules, as functions of a record and a request.
 *
 * Nothing here touches a store, a socket or a clock: the caller passes the
 * time in and writes what comes back. So the whole of "what happens to a
 * balance" can be tested in a millisecond, and the only thing left for the
 * service to get right is writing it once.
 *
 * The money itself is the simulation's: a `Wallet` with its ledger and an
 * `Inventory`, held together with the receipt book as commerce's `Till`.
 * This file never does arithmetic on a balance. It calls `buyOnce` for a
 * thing from the catalogue, `credit` and `debit` for everything else, and
 * keeps beside each ledger line what the simulation has no place for: which
 * press it answered and when, in real time.
 *
 * The order every request goes through is the same:
 *
 * 1. Was this press answered before? Then that answer again, nothing written.
 * 2. Ask the rule what the thing costs or pays. The client never says.
 * 3. Check what a rule cannot know: a once-only earning, the hourly ceiling.
 * 4. One new record: the coins, the things and the receipt, together.
 */

import { CLOCK, PURSE, PURSE_SERVER, buyable, slotFor } from '@roomate/content';
import { NO_SPINS, type SpinBook } from './spin.js';
import {
  EMPTY_GARAGE,
  acquire,
  buyOnce,
  firstPlace,
  ownedOnce,
  paidWorkLeft,
  priceAt,
  type Seller,
  stacksInBag,
  credit,
  debit,
  emptyInventory,
  isIncoming,
  moveItem,
  newPlayedBook,
  playDay,
  playedKey,
  prizesDue,
  openWallet,
  planOutfit,
  wornOutfit,
  type CounterReceipt,
  type Garage,
  type HotelStay,
  type Inventory,
  type NightTicket,
  type PastEarning,
  type PlayedBook,
  type PurseRules,
  type Till,
  type Txn,
  type Wallet,
  type WalletClock,
} from '@roomate/sim';
import {
  purseLifeSchema,
  type PurseAnswer,
  type PurseClaimLocal,
  type PurseEntry,
  type PurseEntryKind,
  type PurseIntent,
  type PurseRefusal,
  type PurseView,
  type PurseWearSlot,
  type PurseWorkLeft,
  type PurseWorn,
  type PurseWornAnswer,
} from '@roomate/shared';

/** What the simulation's ledger line has no place for, kept beside it. */
export interface Mark {
  /** The press this line answered. */
  readonly intentId: string;
  /** What it was for: `item`, `chore`, `ticket`, `gift`, `open`, `claim-local`. */
  readonly type: string;
  readonly id: string;
  readonly count: number;
  /** Real time it was written, in milliseconds. */
  readonly at: number;
}

/**
 * What a player bought inside a flat that is not a catalogue item. Each is
 * the simulation's own value, written only by the room after its rule said
 * yes. Their days are days of the flat's own calendar.
 */
export interface FlatThings {
  readonly garage: Garage;
  readonly tickets: readonly NightTicket[];
  readonly counter: readonly CounterReceipt[];
  /** `venue:night` keys the door has let this player in on. */
  readonly admissions: readonly string[];
  readonly stays: readonly HotelStay[];
  readonly barServed: readonly string[];
}

export const NO_FLAT_THINGS: FlatThings = {
  garage: EMPTY_GARAGE,
  tickets: [],
  counter: [],
  admissions: [],
  stays: [],
  barServed: [],
};

/** One life after the first: the server's number for it, and the device's mark. */
export interface Life {
  readonly number: number;
  readonly mark: string;
  /** Real time the server first heard of it. */
  readonly at: number;
}

/** Everything the server keeps about one player's purse. */
export interface PurseRecord {
  readonly playerId: string;
  /** Goes up by one on every write. The store refuses a write from a stale one. */
  readonly version: number;
  /** Real time the purse was opened. Day 1 of its own clock. */
  readonly openedAt: number;
  /** The coins, the things and the receipt book: commerce's shape, stored whole. */
  readonly till: Till;
  /** One per ledger line, in the same order. */
  readonly marks: readonly Mark[];
  readonly flat: FlatThings;
  /** Every once-only earning already paid, oldest first. Never trimmed. */
  readonly onceKeys: readonly string[];
  readonly claimedLocal: boolean;
  /** The character spin: what was dealt, and a spin begun and not revealed. */
  readonly spin: SpinBook;
  /**
   * Coins taken from this purse for another and not yet written there. The
   * taking and the owing are one write; the giving follows and is safe to
   * repeat. See `Purse.give`.
   */
  readonly owed: readonly Owed[];
  /**
   * The lives this player has started since the first, oldest first, each
   * written with the first thing it was paid for. Only the newest are kept.
   */
  readonly lives: readonly Life[];
  /** Real days played, by the server's clock. In every life. */
  readonly played: PlayedBook;
  /** For a guest: a hash of the secret their browser holds. Never the secret. */
  readonly secretHash?: string | undefined;
}

/** Coins on their way to another purse. */
export interface Owed {
  /** One per transfer. The line it becomes in the other purse carries it. */
  readonly transferId: string;
  readonly to: string;
  readonly amountMinor: number;
  readonly note: string;
  /** What it was: `gift`. */
  readonly type: string;
  readonly id: string;
}

export interface Decision<A = PurseAnswer> {
  readonly answer: A;
  /** The record to write, or undefined when nothing changes. */
  readonly next?: PurseRecord;
}

const DAY_MS = 86_400_000;

/**
 * The purse's own clock, for the simulation's ledger: day 1 is the day the
 * purse was opened. A flat passes its own calendar instead when the rule it
 * runs judges by the flat's date.
 */
export function purseClock(record: Pick<PurseRecord, 'openedAt'>, now: number): WalletClock {
  const day = Math.floor(now / DAY_MS) - Math.floor(record.openedAt / DAY_MS) + 1;
  const minuteOfDay = Math.floor((now % DAY_MS) / 60_000);
  return { day: Math.max(1, day), minuteOfDay };
}

export function balanceOf(record: PurseRecord): number {
  return record.till.holdings.wallet.balanceMinor;
}

/** Item id to how many, across every place they are kept. */
export function ownedCounts(inventory: Inventory): Record<string, number> {
  const out: Record<string, number> = {};
  for (const line of inventory.items) out[line.itemId] = (out[line.itemId] ?? 0) + line.count;
  return out;
}

/** What the raccoon has on: at most one item to a slot. */
export function wornOf(record: PurseRecord): PurseWorn {
  return { ...wornOutfit(record.till.holdings.inventory) };
}

/** A new purse, opened with the starting balance as its first ledger line. */
export function openRecord(playerId: string, now: number, secretHash?: string): PurseRecord {
  const wallet = openWallet(playerId, PURSE.start, { day: 1, minuteOfDay: 0 });
  return {
    playerId,
    version: 1,
    openedAt: now,
    till: { holdings: { wallet, inventory: emptyInventory() }, receipts: [] },
    marks: [{ intentId: `open-${playerId}`, type: 'open', id: 'start', count: 1, at: now }],
    flat: NO_FLAT_THINGS,
    onceKeys: [],
    claimedLocal: false,
    spin: NO_SPINS,
    owed: [],
    lives: [],
    // Only an account can have a count from before the server kept one.
    played: newPlayedBook(playerId.startsWith('u_')),
    secretHash,
  };
}

function kindOf(txn: Txn, mark: Mark): PurseEntryKind {
  if (mark.type === 'open') return 'open';
  if (mark.type === 'claim-local') return 'claim-local';
  if (txn.kind === 'transfer-in' || txn.kind === 'transfer-out') return txn.kind;
  return isIncoming(txn.kind) ? 'earn' : 'spend';
}

/** One ledger line as the wire carries it. */
function entryOf(txn: Txn, mark: Mark): PurseEntry {
  return {
    intentId: mark.intentId,
    kind: kindOf(txn, mark),
    type: mark.type,
    id: mark.id,
    count: mark.count,
    amountMinor: isIncoming(txn.kind) ? txn.amountMinor : -txn.amountMinor,
    balanceMinor: txn.balanceAfter,
    label: txn.note,
    at: new Date(mark.at).toISOString(),
  };
}

/** Every ledger line, oldest first. */
export function entriesOf(record: PurseRecord): PurseEntry[] {
  const out: PurseEntry[] = [];
  record.till.holdings.wallet.ledger.forEach((txn, index) => {
    const mark = record.marks[index];
    if (mark !== undefined) out.push(entryOf(txn, mark));
  });
  return out;
}

/**
 * What the owner sees. `before` pages back through the ledger: lines older
 * than that many from the newest.
 */
export function viewOf(record: PurseRecord, before = 0, limit?: number): PurseView {
  const all = entriesOf(record);
  const size = Math.min(limit ?? PURSE_SERVER.entriesShown, PURSE_SERVER.entriesShown);
  const end = Math.max(0, all.length - Math.max(0, before));
  const page = all.slice(Math.max(0, end - size), end).reverse();
  const inventory = record.till.holdings.inventory;
  return {
    playerId: record.playerId,
    balanceMinor: balanceOf(record),
    owned: ownedCounts(inventory),
    lines: inventory.items.map((line) => ({ ...line })),
    worn: wornOf(record),
    entries: page,
    entriesTotal: all.length,
    claimedLocal: record.claimedLocal,
  };
}

/** Whether the simulation's own ledger adds up to the balance it states. */
export function ledgerSum(record: PurseRecord): number {
  return entriesOf(record).reduce((sum, entry) => sum + entry.amountMinor, 0);
}

function refuse(record: PurseRecord, code: PurseRefusal, shortByMinor?: number): Decision {
  return {
    answer: {
      ok: false,
      code,
      balanceMinor: balanceOf(record),
      ...(shortByMinor === undefined || shortByMinor <= 0 ? {} : { shortByMinor }),
    },
  };
}

function done(record: PurseRecord, entry: PurseEntry, replayed: boolean): PurseAnswer {
  const receipt = record.till.receipts.find((kept) => kept.intentId === entry.intentId);
  return {
    ok: true,
    replayed,
    entry,
    balanceMinor: balanceOf(record),
    owned: ownedCounts(record.till.holdings.inventory),
    ...(receipt === undefined ? {} : { receipt }),
  };
}

/** What changed, handed to `adopt`. Anything left out stays as it was. */
export interface Change {
  readonly wallet?: Wallet;
  readonly inventory?: Inventory;
  readonly till?: Till;
  readonly flat?: FlatThings;
  readonly onceKey?: string | undefined;
  readonly claimedLocal?: boolean;
  readonly spin?: SpinBook;
  readonly owed?: readonly Owed[];
  readonly lives?: readonly Life[];
  readonly played?: PlayedBook;
}

/**
 * The one place a record changes.
 *
 * Every ledger line the change added is marked with the press it answered
 * and the time, so the marks and the ledger can never be different lengths.
 */
export function adopt(
  record: PurseRecord,
  change: Change,
  mark: Omit<Mark, 'at'>,
  now: number,
): PurseRecord {
  const till: Till = change.till ?? {
    holdings: {
      wallet: change.wallet ?? record.till.holdings.wallet,
      inventory: change.inventory ?? record.till.holdings.inventory,
    },
    receipts: record.till.receipts,
  };
  const added = till.holdings.wallet.ledger.length - record.marks.length;
  const marks = [...record.marks];
  for (let i = 0; i < added; i += 1) marks.push({ ...mark, at: now });
  return {
    ...record,
    version: record.version + 1,
    till,
    marks,
    flat: change.flat ?? record.flat,
    onceKeys: change.onceKey === undefined ? record.onceKeys : [...record.onceKeys, change.onceKey],
    claimedLocal: change.claimedLocal ?? record.claimedLocal,
    spin: change.spin ?? record.spin,
    owed: change.owed ?? record.owed,
    lives: change.lives ?? record.lives,
    played: change.played ?? record.played,
  };
}

/** The newest ledger line of a record, as the wire carries it. */
function lastEntry(record: PurseRecord): PurseEntry | undefined {
  const txn = record.till.holdings.wallet.ledger.at(-1);
  const mark = record.marks.at(-1);
  return txn === undefined || mark === undefined ? undefined : entryOf(txn, mark);
}

/** The line a press already wrote, if it wrote one. */
function answeredBefore(record: PurseRecord, intentId: string): PurseEntry | undefined {
  const index = record.marks.findIndex((mark) => mark.intentId === intentId);
  const txn = record.till.holdings.wallet.ledger[index];
  const mark = record.marks[index];
  return txn === undefined || mark === undefined ? undefined : entryOf(txn, mark);
}

/** Everything this purse has been paid for, for a rule that counts. */
function earningsOf(record: PurseRecord): PastEarning[] {
  const found: PastEarning[] = [];
  record.till.holdings.wallet.ledger.forEach((txn, index) => {
    const mark = record.marks[index];
    if (txn.kind !== 'earn' || mark === undefined) return;
    found.push({ type: mark.type, id: mark.id, day: purseSimDay(record, mark.at) });
  });
  return found;
}

/**
 * Which life an ask comes from, and the lives as they would be written if it
 * is paid. A mark not heard before is a new life and gets the next number. No
 * mark is the first life: a raccoon from before lives were counted. Null for
 * a mark that is not one.
 */
function lifeOf(
  record: PurseRecord,
  params: PurseIntent['what']['params'],
  now: number,
): { readonly number: number; readonly lives: readonly Life[] } | null {
  const said = params?.['life'];
  if (said === undefined) return { number: 1, lives: record.lives };
  const mark = purseLifeSchema.safeParse(said);
  if (!mark.success) return null;
  const known = record.lives.find((life) => life.mark === mark.data);
  if (known !== undefined) return { number: known.number, lives: record.lives };
  const number = (record.lives.at(-1)?.number ?? 1) + 1;
  return {
    number,
    lives: [...record.lives, { number, mark: mark.data, at: now }].slice(-PURSE_SERVER.livesKept),
  };
}

/** Earnings the hourly ceiling does not weigh: given once, and not by how fast somebody plays. */
const NOT_WORK: ReadonlySet<string> = new Set(['open', 'claim-local', 'played']);

/** What this player earned in the hour before `now`. */
function earnedLastHour(record: PurseRecord, now: number): number {
  const since = now - 3_600_000;
  let total = 0;
  record.till.holdings.wallet.ledger.forEach((txn, index) => {
    const mark = record.marks[index];
    if (mark === undefined || mark.at <= since) return;
    if (txn.kind === 'earn' && !NOT_WORK.has(mark.type)) {
      total += txn.amountMinor;
    }
  });
  return total;
}

/**
 * Who is selling, from what the client named. At most one of `venueId`,
 * `brandId` and `stallId`; none is the corner shop at the catalogue's price.
 * Null for a seller named badly: two at once, or not a string.
 */
function sellerOf(params: Readonly<Record<string, string | number | boolean>>): Seller | null {
  const named = (['venue', 'brand', 'stall'] as const).filter(
    (kind) => params[`${kind}Id`] !== undefined,
  );
  if (named.length === 0) return { kind: 'shop' };
  const kind = named[0];
  if (named.length > 1 || kind === undefined) return null;
  const id = params[`${kind}Id`];
  return typeof id === 'string' ? { kind, id } : null;
}

/** Buy a thing from the catalogue: commerce's `buyOnce`, and nothing else. */
function decideItem(record: PurseRecord, intent: PurseIntent, now: number): Decision {
  const count = intent.what.count ?? 1;
  /*
   * A shop charges what it shows: the price is `priceAt`, the one function
   * the screen also calls, for the seller the client names: a venue, a
   * brand's shelves or a market stall. A seller this server does not know
   * sells nothing. Whether the thing is on sale at all is `buyOnce`'s.
   */
  const seller = sellerOf(intent.what.params ?? {});
  if (seller === null) return refuse(record, 'unknown');
  let unitPriceMinor: number | undefined;
  if (seller.kind !== 'shop') {
    unitPriceMinor = priceAt(intent.what.id, seller);
    if (unitPriceMinor === undefined) return refuse(record, 'unknown');
  }
  const result = buyOnce(
    record.till,
    { id: intent.intentId, itemId: intent.what.id, count },
    purseClock(record, now),
    unitPriceMinor,
  );
  // A till code is already a wire code: one list, in `packages/shared`.
  if (!result.ok) return refuse(record, result.code, result.shortByMinor);
  if (result.replayed) {
    const before = answeredBefore(record, intent.intentId);
    return before === undefined
      ? refuse(record, 'invalid')
      : { answer: done(record, before, true) };
  }
  const next = adopt(
    record,
    { till: result.till },
    { intentId: intent.intentId, type: 'item', id: intent.what.id, count },
    now,
  );
  const entry = lastEntry(next);
  return entry === undefined
    ? refuse(record, 'invalid')
    : { answer: done(next, entry, false), next };
}

/** Decide one spend or earn. */
export function decideIntent(
  record: PurseRecord,
  intent: PurseIntent,
  rules: PurseRules,
  now: number,
): Decision {
  const count = intent.what.count ?? 1;
  const before = answeredBefore(record, intent.intentId);
  if (before !== undefined) {
    // The same press again gets the same answer. The same id for another
    // thing is not a repeat: answering it with the first receipt would tell
    // the client it had bought something it had not.
    const same =
      before.kind === intent.kind &&
      before.type === intent.what.type &&
      before.id === intent.what.id &&
      before.count === count;
    return same ? { answer: done(record, before, true) } : refuse(record, 'mismatch');
  }

  if (intent.kind === 'spend' && intent.what.type === 'item') {
    return decideItem(record, intent, now);
  }

  const rule = rules[intent.kind][intent.what.type];
  if (rule === undefined) return refuse(record, 'unknown');
  const life = lifeOf(record, intent.what.params, now);
  if (life === null) return refuse(record, 'invalid');
  const day = purseSimDay(record, now);
  const paidFor = earningsOf(record);
  const quote = rule(
    {
      type: intent.what.type,
      id: intent.what.id,
      count,
      params: intent.what.params ?? {},
      dayKey: new Date(now).toISOString().slice(0, 10),
    },
    {
      balanceMinor: balanceOf(record),
      owned: ownedCounts(record.till.holdings.inventory),
      day,
      life: life.number,
      earned: paidFor,
    },
  );
  if (!quote.ok) return refuse(record, quote.code);
  // A rule is trusted for the price, not for arithmetic: a broken one must
  // not be able to mint coins or write a fraction of one.
  if (!Number.isSafeInteger(quote.amountMinor) || quote.amountMinor <= 0) {
    return refuse(record, 'invalid');
  }

  const wallet = record.till.holdings.wallet;
  const clock = purseClock(record, now);
  const mark = { intentId: intent.intentId, type: intent.what.type, id: intent.what.id, count };

  if (intent.kind === 'spend') {
    if (quote.amountMinor > wallet.balanceMinor) {
      return refuse(record, 'short', quote.amountMinor - wallet.balanceMinor);
    }
    const paid = debit(wallet, quote.amountMinor, 'spend', quote.label, clock);
    if (!paid.ok) return refuse(record, 'invalid');
    const next = adopt(record, { wallet: paid.wallet }, mark, now);
    const entry = lastEntry(next);
    return entry === undefined
      ? refuse(record, 'invalid')
      : { answer: done(next, entry, false), next };
  }

  if (quote.onceKey !== undefined && record.onceKeys.includes(quote.onceKey)) {
    return refuse(record, 'done-already');
  }
  if (
    quote.oncePerDay === true &&
    paidFor.some((line) => line.type === intent.what.type && line.day === day)
  ) {
    return refuse(record, 'limit');
  }
  if (earnedLastHour(record, now) + quote.amountMinor > PURSE_SERVER.earnPerHourMinor) {
    return refuse(record, 'limit');
  }
  const earned = credit(wallet, quote.amountMinor, 'earn', quote.label, clock);
  if (!earned.ok) return refuse(record, 'invalid');
  const next = adopt(
    record,
    { wallet: earned.wallet, onceKey: quote.onceKey, lives: life.lives },
    mark,
    now,
  );
  const entry = lastEntry(next);
  return entry === undefined
    ? refuse(record, 'invalid')
    : { answer: done(next, entry, false), next };
}

/**
 * What the browser says it owned, kept as far as it can be true.
 *
 * A thing the catalogue does not sell is dropped. A thing owned once is one,
 * and not a second. Anything else is held to a count. What it says it was
 * wearing goes on, one thing to a slot. Nothing here costs or pays: the
 * things are carried over, not bought.
 */
function carryOwned(
  inventory: Inventory,
  owned: NonNullable<PurseClaimLocal['owned']>,
  day: number,
): { inventory: Inventory; kept: number } {
  let next = inventory;
  let kept = 0;
  const slotsFilled = new Set<string>(Object.keys(wornOutfit(inventory)));
  for (const line of owned.slice(0, PURSE_SERVER.claimLines)) {
    const item = buyable(line.itemId);
    if (item === undefined) continue;
    const once = ownedOnce(item);
    if (once && next.items.some((have) => have.itemId === line.itemId)) continue;
    const slot = slotFor(line.itemId);
    const wear = line.worn === true && slot !== undefined && !slotsFilled.has(slot);
    const got = acquire(next, line.itemId, day, {
      count: once ? 1 : Math.min(line.count, PURSE_SERVER.claimCountPerLine),
      paidMinor: 0,
      place: wear ? 'worn' : firstPlace(item),
      stack: !wear && stacksInBag(item),
    });
    if (!got.ok) continue;
    next = got.inventory;
    kept += 1;
    if (wear) slotsFilled.add(slot);
  }
  return { inventory: next, kept };
}

/**
 * The one-time claim of what a browser held before the purse moved here.
 *
 * The stated balance, up to what an honest player could have earned
 * (`PURSE_SERVER.claimCapMinor`), replaces the starting balance the purse was
 * opened with, and the things the browser owned are carried over with it,
 * once and never again. The line's label keeps the stated figure, so a
 * claim above the start is on the record and a player above the cap can be
 * made whole from it rather than from their word.
 *
 * `open` is the server's switch. While it is off the claim is refused and
 * not used up, so no browser can be told its save was claimed before the
 * client can send all of it.
 */
export function decideClaimLocal(
  record: PurseRecord,
  claim: PurseClaimLocal,
  now: number,
  open: boolean,
): Decision {
  const { intentId, statedMinor } = claim;
  const before = answeredBefore(record, intentId);
  if (before !== undefined) {
    return before.type === 'claim-local'
      ? { answer: done(record, before, true) }
      : refuse(record, 'mismatch');
  }
  if (record.claimedLocal) return refuse(record, 'claimed');
  if (!open) return refuse(record, 'not-open');
  const wallet = record.till.holdings.wallet;
  const granted = Math.min(statedMinor, PURSE_SERVER.claimCapMinor);
  // What the browser held stands in for the starting balance this purse was
  // opened with; anything earned or spent here since then is kept. A purse
  // never goes below nothing.
  const change = Math.max(granted - PURSE.start, -wallet.balanceMinor);
  const clock = purseClock(record, now);
  const stated = claim.owned ?? [];
  const carried = carryOwned(record.till.holdings.inventory, stated, clock.day);
  const label = `stated ${String(statedMinor)}, granted ${String(granted)}, things ${String(carried.kept)} of ${String(stated.length)}`;
  const mark = { intentId, type: 'claim-local', id: 'browser', count: 1 };
  if (change === 0) {
    // Nothing to move, and a ledger has no line for nothing. The claim is
    // still used up, and the things still come over.
    const next = adopt(record, { inventory: carried.inventory, claimedLocal: true }, mark, now);
    const entry: PurseEntry = {
      intentId,
      kind: 'claim-local',
      type: 'claim-local',
      id: 'browser',
      count: 1,
      amountMinor: 0,
      balanceMinor: wallet.balanceMinor,
      label,
      at: new Date(now).toISOString(),
    };
    return { answer: done(next, entry, false), next };
  }
  const moved =
    change > 0
      ? credit(wallet, change, 'earn', label, clock)
      : debit(wallet, -change, 'spend', label, clock);
  if (!moved.ok) return refuse(record, 'invalid');
  const next = adopt(
    record,
    { wallet: moved.wallet, inventory: carried.inventory, claimedLocal: true },
    mark,
    now,
  );
  const entry = lastEntry(next);
  return entry === undefined
    ? refuse(record, 'invalid')
    : { answer: done(next, entry, false), next };
}

/**
 * A record whose count of days has moved on, with any milepost it reached.
 *
 * It is the same write as whatever made the day played, so its version goes
 * up by one however many lines are added. Each prize is a once-key of the
 * purse for ever: starting over does not bring it round again.
 */
export function withDays(
  record: PurseRecord,
  written: PurseRecord,
  played: PlayedBook,
  paysPrizes: boolean,
  now: number,
): PurseRecord {
  const nobody = { intentId: '', type: '', id: '', count: 1 };
  let next = played === written.played ? written : adopt(written, { played }, nobody, now);
  for (const prize of paysPrizes ? prizesDue(next.played, next.onceKeys) : []) {
    const key = playedKey(prize.days);
    const label = `${String(prize.days)} days played`;
    const wallet = next.till.holdings.wallet;
    const paid = credit(wallet, prize.rewardMinor, 'earn', label, purseClock(next, now));
    if (!paid.ok) continue;
    const mark = { intentId: key, type: 'played', id: String(prize.days), count: 1 };
    next = adopt(next, { wallet: paid.wallet, onceKey: key }, mark, now);
  }
  return next === record ? record : { ...next, version: record.version + 1 };
}

/** The day is played, because the server has just settled something in it. */
export function withToday(
  record: PurseRecord,
  written: PurseRecord,
  paysPrizes: boolean,
  now: number,
): PurseRecord {
  return withDays(record, written, playDay(written.played, now), paysPrizes, now);
}

/** A chore the room watched a player do, start to finish. */
export interface SeenChore {
  /** Which chore on the rota. */
  readonly choreId: string;
  /** The thing they held to do it: the reason on the ledger line. */
  readonly objectId: string;
}

/**
 * Pay the wage for a chore the room saw done.
 *
 * Once per chore per sim day of the purse's own life (`purseSimDay`), the
 * same clock the day bonus is paid on, whichever flat it was done in: a
 * player in two flats in one sim day is paid for the dishes once, not once
 * in each. The hourly ceiling is the limit on abuse. The amount is the economy's chore wage;
 * nothing the client sent is in scope. Null means nothing was paid.
 */
export function decideSeenChore(
  record: PurseRecord,
  chore: SeenChore,
  now: number,
): Decision<PurseEntry | null> {
  const key = `${chore.choreId}:own-day-${String(purseSimDay(record, now))}`;
  const onceKey = `chore:${key}`;
  if (record.onceKeys.includes(onceKey)) return { answer: null };
  if (earnedLastHour(record, now) + PURSE.choreWage > PURSE_SERVER.earnPerHourMinor) {
    return { answer: null };
  }
  const paid = credit(
    record.till.holdings.wallet,
    PURSE.choreWage,
    'earn',
    `${chore.choreId}, at ${chore.objectId}`,
    purseClock(record, now),
  );
  if (!paid.ok) return { answer: null };
  const next = adopt(
    record,
    { wallet: paid.wallet, onceKey },
    { intentId: `seen-${key}`, type: 'chore', id: chore.choreId, count: 1 },
    now,
  );
  return { answer: lastEntry(next) ?? null, next };
}

/** How long one sim day lasts in real time, in milliseconds. */
const SIM_DAY_MS = CLOCK.secondsPerSimHour * 24 * 1000;

/**
 * Which sim day of its own life a purse is in: 1 from the moment it was
 * opened, and one more for every sim day's length of real time since. It
 * runs whether or not the player is in a room, and is the same in every flat.
 */
export function purseSimDay(record: Pick<PurseRecord, 'openedAt'>, now: number): number {
  return Math.floor(Math.max(0, now - record.openedAt) / SIM_DAY_MS) + 1;
}

/** How much paid work this purse's day still holds, and when the next day starts. */
export function workLeftOf(record: PurseRecord, now: number): Omit<PurseWorkLeft, 'settles'> {
  const day = purseSimDay(record, now);
  return {
    ...paidWorkLeft({ day, earned: earningsOf(record) }),
    nextDayInMs: Math.max(1, Math.ceil(record.openedAt + day * SIM_DAY_MS - now)),
  };
}

/**
 * Pay the bonus for a day the room saw end clean.
 *
 * Once per sim day of the purse's own life (`purseSimDay`), whichever
 * flat's day it was: a player in two flats, or one who hops between flats
 * as their days end, is paid one bonus for each sim day that really passes
 * and no more. The amount is the economy's day bonus. Null means nothing
 * was paid.
 */
export function decideSeenDay(record: PurseRecord, now: number): Decision<PurseEntry | null> {
  const id = `own-day-${String(purseSimDay(record, now))}`;
  const onceKey = `day-bonus:${id}`;
  if (record.onceKeys.includes(onceKey)) return { answer: null };
  if (earnedLastHour(record, now) + PURSE.dayBonus > PURSE_SERVER.earnPerHourMinor) {
    return { answer: null };
  }
  const paid = credit(
    record.till.holdings.wallet,
    PURSE.dayBonus,
    'earn',
    'A clean day',
    purseClock(record, now),
  );
  if (!paid.ok) return { answer: null };
  const next = adopt(
    record,
    { wallet: paid.wallet, onceKey },
    { intentId: `seen-day-bonus:${id}`, type: 'day-bonus', id, count: 1 },
    now,
  );
  return { answer: lastEntry(next) ?? null, next };
}

/** Coin out of a purse and into a flat's rent jar. */
export interface JarPay {
  readonly intentId: string;
  /** Which home's jar. Kept on the ledger line's mark, so the jar can prove what it was sent. */
  readonly homeId: string;
  readonly amountMinor: number;
  /** `jar` for Coin the player chose to put in; `rent` for a share taken on rent day. */
  readonly type: 'jar' | 'rent';
  readonly label: string;
}

export type JarPayAnswer =
  | {
      readonly ok: true;
      readonly replayed: boolean;
      readonly amountMinor: number;
      readonly balanceMinor: number;
    }
  | { readonly ok: false; readonly code: PurseRefusal; readonly balanceMinor: number };

/**
 * Take Coin from a purse for a rent jar: one ledger line, once per intent.
 *
 * The line is the proof the Coin left. The room then counts it into the jar
 * under the same intent id (`HomeRecord.paidIn`), so a payment is never in
 * both places and never in neither: if the room dies between the two, the
 * line is still here and is counted when the player next walks in.
 */
export function decideJarPay(
  record: PurseRecord,
  pay: JarPay,
  now: number,
): Decision<JarPayAnswer> {
  const balanceMinor = balanceOf(record);
  const no = (code: PurseRefusal): Decision<JarPayAnswer> => ({
    answer: { ok: false, code, balanceMinor },
  });
  const before = answeredBefore(record, pay.intentId);
  if (before !== undefined) {
    const same =
      before.type === pay.type &&
      before.id === pay.homeId &&
      before.amountMinor === -pay.amountMinor;
    return same
      ? { answer: { ok: true, replayed: true, amountMinor: pay.amountMinor, balanceMinor } }
      : no('mismatch');
  }
  if (!Number.isSafeInteger(pay.amountMinor) || pay.amountMinor <= 0) return no('invalid');
  if (pay.amountMinor > balanceMinor) return no('short');
  const paid = debit(
    record.till.holdings.wallet,
    pay.amountMinor,
    'rent',
    pay.label,
    purseClock(record, now),
  );
  if (!paid.ok) return no('invalid');
  const next = adopt(
    record,
    { wallet: paid.wallet },
    { intentId: pay.intentId, type: pay.type, id: pay.homeId, count: 1 },
    now,
  );
  return {
    answer: {
      ok: true,
      replayed: false,
      amountMinor: pay.amountMinor,
      balanceMinor: balanceOf(next),
    },
    next,
  };
}

/** What a transfer out of this purse was: who it was for, and how much. */
export interface PastTransfer {
  readonly to: string;
  readonly amountMinor: number;
  /** What it was: the gift's id, or `send`. */
  readonly id: string;
}

/** The transfer this purse made under that id, or undefined if it made none. */
export function transferOf(record: PurseRecord, transferId: string): PastTransfer | undefined {
  const index = record.marks.findIndex((mark) => mark.intentId === transferId);
  const mark = record.marks[index];
  const txn = record.till.holdings.wallet.ledger[index];
  if (mark === undefined || txn === undefined) return undefined;
  return { to: txn.counterparty, amountMinor: txn.amountMinor, id: mark.id };
}

/** Every payment this purse made into that home's jar since `since`, oldest first. */
export function jarPaymentsOf(
  record: PurseRecord,
  homeId: string,
  since: number,
): { readonly intentId: string; readonly amountMinor: number }[] {
  const found: { intentId: string; amountMinor: number }[] = [];
  record.marks.forEach((mark, index) => {
    if (mark.id !== homeId || mark.at < since) return;
    if (mark.type !== 'jar' && mark.type !== 'rent') return;
    const txn = record.till.holdings.wallet.ledger[index];
    if (txn !== undefined) found.push({ intentId: mark.intentId, amountMinor: txn.amountMinor });
  });
  return found;
}

function wornRefusal(
  record: PurseRecord,
  code: Extract<PurseWornAnswer, { ok: false }>['code'],
): Decision<PurseWornAnswer> {
  return { answer: { ok: false, code, worn: wornOf(record) } };
}

/** Move lines on and off the raccoon until the inventory matches the outfit. */
function dress(record: PurseRecord, outfit: PurseWorn, now: number): Decision<PurseWornAnswer> {
  let inventory = record.till.holdings.inventory;
  const plan = planOutfit(inventory, outfit);
  for (const slot of plan.takeOff) {
    const line = inventory.items.find(
      (item) => item.place === 'worn' && slotFor(item.itemId) === slot,
    );
    if (line === undefined) continue;
    const moved = moveItem(inventory, line.id, 'carried');
    if (moved.ok) inventory = moved.inventory;
  }
  for (const lineId of plan.putOn) {
    // One to a slot: whatever is in the way comes off first.
    const line = inventory.items.find((item) => item.id === lineId);
    const slot = line === undefined ? undefined : slotFor(line.itemId);
    const inTheWay = inventory.items.find(
      (item) => item.place === 'worn' && slotFor(item.itemId) === slot,
    );
    if (inTheWay !== undefined) {
      const off = moveItem(inventory, inTheWay.id, 'carried');
      if (off.ok) inventory = off.inventory;
    }
    const on = moveItem(inventory, lineId, 'worn');
    if (on.ok) inventory = on.inventory;
  }
  if (inventory === record.till.holdings.inventory) {
    return { answer: { ok: true, worn: wornOf(record) } };
  }
  // No coins move, so no ledger line and no mark: the mark is never used.
  const next = adopt(record, { inventory }, { intentId: '', type: '', id: '', count: 1 }, now);
  return { answer: { ok: true, worn: wornOf(next) }, next };
}

/** Put on a thing the player owns. Whatever was in that slot comes off. */
export function decideWear(
  record: PurseRecord,
  itemId: string,
  now: number,
): Decision<PurseWornAnswer> {
  const slot = slotFor(itemId);
  if (buyable(itemId) === undefined || slot === undefined) return wornRefusal(record, 'unknown');
  const owned = record.till.holdings.inventory.items.some((item) => item.itemId === itemId);
  if (!owned) return wornRefusal(record, 'not-owned');
  return dress(record, { ...wornOf(record), [slot]: itemId }, now);
}

/** Take off whatever is in one slot. */
export function decideTakeOff(
  record: PurseRecord,
  slot: PurseWearSlot,
  now: number,
): Decision<PurseWornAnswer> {
  const worn = wornOf(record);
  if (worn[slot] === undefined) return wornRefusal(record, 'not-worn-there');
  const outfit: PurseWorn = Object.fromEntries(
    Object.entries(worn).filter(([wornSlot]) => wornSlot !== slot),
  );
  return dress(record, outfit, now);
}
