/**
 * The purse's rules, as functions of a record and a request.
 *
 * Nothing here touches a store, a socket or a clock: the caller passes the
 * time in and writes what comes back. So the whole of "what happens to a
 * balance" can be tested in a millisecond, and the only thing left for the
 * service to get right is writing it once.
 *
 * The order every request goes through is the same:
 *
 * 1. Was this press answered before? Then that answer again, nothing written.
 * 2. Ask the rule what the thing costs or pays. The client never says.
 * 3. Check what a rule cannot know: the balance, a once-only earning, the
 *    hourly ceiling.
 * 4. One new record: the entry, the balance, what is owned, together.
 */

import { PURSE, PURSE_SERVER } from '@roomate/content';
import type { PurseRules } from '@roomate/sim';
import type {
  PurseAnswer,
  PurseEntry,
  PurseEntryKind,
  PurseIntent,
  PurseView,
} from '@roomate/shared';

/** Everything the server keeps about one player's purse. */
export interface PurseRecord {
  readonly playerId: string;
  /** Goes up by one on every write. The store refuses a write from a stale one. */
  readonly version: number;
  readonly balanceMinor: number;
  /** Item id to how many they own. */
  readonly owned: Readonly<Record<string, number>>;
  /** Oldest first, the newest `PURSE_SERVER.entriesKept`. */
  readonly entries: readonly PurseEntry[];
  /** Once-only earnings already paid, oldest first. */
  readonly onceKeys: readonly string[];
  readonly claimedLocal: boolean;
  /** For a guest: a hash of the secret their browser holds. Never the secret. */
  readonly secretHash?: string | undefined;
}

export interface Decision {
  readonly answer: PurseAnswer;
  /** The record to write, or undefined when nothing changes. */
  readonly next?: PurseRecord;
}

function iso(now: number): string {
  return new Date(now).toISOString();
}

/** A new purse, opened with the starting balance as its first ledger line. */
export function openRecord(playerId: string, now: number, secretHash?: string): PurseRecord {
  const entry: PurseEntry = {
    intentId: `open-${playerId}`,
    kind: 'open',
    type: 'open',
    id: 'start',
    count: 1,
    amountMinor: PURSE.start,
    balanceMinor: PURSE.start,
    label: 'start',
    at: iso(now),
  };
  return {
    playerId,
    version: 1,
    balanceMinor: PURSE.start,
    owned: {},
    entries: [entry],
    onceKeys: [],
    claimedLocal: false,
    secretHash,
  };
}

export function viewOf(record: PurseRecord): PurseView {
  return {
    playerId: record.playerId,
    balanceMinor: record.balanceMinor,
    owned: { ...record.owned },
    entries: record.entries.slice(-PURSE_SERVER.entriesShown).reverse(),
    claimedLocal: record.claimedLocal,
  };
}

/** The balance the entries add up to. A record whose balance differs is corrupt. */
export function ledgerSum(record: PurseRecord): number {
  return record.entries.reduce((sum, entry) => sum + entry.amountMinor, 0);
}

function replay(record: PurseRecord, entry: PurseEntry): PurseAnswer {
  return {
    ok: true,
    replayed: true,
    entry,
    balanceMinor: record.balanceMinor,
    owned: { ...record.owned },
  };
}

function refuse(
  record: PurseRecord,
  code: Extract<PurseAnswer, { ok: false }>['code'],
  shortByMinor?: number,
): Decision {
  return {
    answer: {
      ok: false,
      code,
      balanceMinor: record.balanceMinor,
      ...(shortByMinor === undefined ? {} : { shortByMinor }),
    },
  };
}

interface Movement {
  readonly intentId: string;
  readonly kind: PurseEntryKind;
  readonly type: string;
  readonly id: string;
  readonly count: number;
  readonly amountMinor: number;
  readonly label: string;
  readonly grants?: Readonly<Record<string, number>> | undefined;
  readonly onceKey?: string | undefined;
  readonly claimedLocal?: boolean;
}

/** The one place a record changes: entry, balance and owned, together. */
function commit(record: PurseRecord, move: Movement, now: number): Decision {
  const balanceMinor = record.balanceMinor + move.amountMinor;
  const entry: PurseEntry = {
    intentId: move.intentId,
    kind: move.kind,
    type: move.type,
    id: move.id,
    count: move.count,
    amountMinor: move.amountMinor,
    balanceMinor,
    label: move.label,
    at: iso(now),
  };
  const owned: Record<string, number> = { ...record.owned };
  for (const [itemId, count] of Object.entries(move.grants ?? {})) {
    if (Number.isInteger(count) && count > 0) owned[itemId] = (owned[itemId] ?? 0) + count;
  }
  const onceKeys =
    move.onceKey === undefined
      ? record.onceKeys
      : [...record.onceKeys, move.onceKey].slice(-PURSE_SERVER.onceKeysKept);
  const next: PurseRecord = {
    ...record,
    version: record.version + 1,
    balanceMinor,
    owned,
    entries: [...record.entries, entry].slice(-PURSE_SERVER.entriesKept),
    onceKeys,
    claimedLocal: move.claimedLocal ?? record.claimedLocal,
  };
  return { answer: { ok: true, replayed: false, entry, balanceMinor, owned }, next };
}

/** What this player earned in the hour before `now`, from the kept entries. */
function earnedLastHour(record: PurseRecord, now: number): number {
  const since = now - 3_600_000;
  let total = 0;
  for (const entry of record.entries) {
    if (entry.kind === 'earn' && Date.parse(entry.at) > since) total += entry.amountMinor;
  }
  return total;
}

/** Decide one spend or earn. */
export function decideIntent(
  record: PurseRecord,
  intent: PurseIntent,
  rules: PurseRules,
  now: number,
): Decision {
  const before = record.entries.find((entry) => entry.intentId === intent.intentId);
  if (before !== undefined) {
    // The same press again gets the same answer. The same id for another
    // thing is not a repeat: answering it with the first receipt would tell
    // the client it had bought something it had not.
    const same =
      before.kind === intent.kind &&
      before.type === intent.what.type &&
      before.id === intent.what.id &&
      before.count === (intent.what.count ?? 1);
    return same ? { answer: replay(record, before) } : refuse(record, 'mismatch');
  }

  const rule = rules[intent.kind][intent.what.type];
  if (rule === undefined) return refuse(record, 'unknown');
  const count = intent.what.count ?? 1;
  const quote = rule(
    {
      type: intent.what.type,
      id: intent.what.id,
      count,
      params: intent.what.params ?? {},
      dayKey: iso(now).slice(0, 10),
    },
    { balanceMinor: record.balanceMinor, owned: record.owned },
  );
  if (!quote.ok) return refuse(record, quote.code);
  // A rule is trusted for the price, not for arithmetic: a broken one must
  // not be able to mint coins or write a fraction of one.
  if (!Number.isSafeInteger(quote.amountMinor) || quote.amountMinor <= 0) {
    return refuse(record, 'invalid');
  }

  if (intent.kind === 'spend') {
    if (quote.amountMinor > record.balanceMinor) {
      return refuse(record, 'short', quote.amountMinor - record.balanceMinor);
    }
    return commit(
      record,
      {
        intentId: intent.intentId,
        kind: 'spend',
        type: intent.what.type,
        id: intent.what.id,
        count,
        amountMinor: -quote.amountMinor,
        label: quote.label,
        grants: quote.grants,
      },
      now,
    );
  }

  if (quote.onceKey !== undefined && record.onceKeys.includes(quote.onceKey)) {
    return refuse(record, 'done-already');
  }
  if (earnedLastHour(record, now) + quote.amountMinor > PURSE_SERVER.earnPerHourMinor) {
    return refuse(record, 'limit');
  }
  return commit(
    record,
    {
      intentId: intent.intentId,
      kind: 'earn',
      type: intent.what.type,
      id: intent.what.id,
      count,
      amountMinor: quote.amountMinor,
      label: quote.label,
      onceKey: quote.onceKey,
    },
    now,
  );
}

/**
 * The one-time claim of what a browser held before the purse moved here.
 *
 * The stated balance, up to the cap, replaces the starting balance the purse
 * was opened with, once and never again. The entry's label keeps the stated figure, so a player above the
 * cap can be made whole later from the record rather than from their word.
 */
export function decideClaimLocal(
  record: PurseRecord,
  intentId: string,
  statedMinor: number,
  now: number,
): Decision {
  const before = record.entries.find((entry) => entry.intentId === intentId);
  if (before !== undefined) return { answer: replay(record, before) };
  if (record.claimedLocal) return refuse(record, 'claimed');
  const granted = Math.min(statedMinor, PURSE_SERVER.claimCapMinor);
  // What the browser held stands in for the starting balance this purse was
  // opened with; anything earned or spent here since then is kept. A purse
  // never goes below nothing.
  const change = Math.max(granted - PURSE.start, -record.balanceMinor);
  return commit(
    record,
    {
      intentId,
      kind: 'claim-local',
      type: 'claim-local',
      id: 'browser',
      count: 1,
      amountMinor: change,
      label: `stated ${String(statedMinor)}, granted ${String(granted)}`,
      claimedLocal: true,
    },
    now,
  );
}
