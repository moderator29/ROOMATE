/**
 * The money history: filters, days, totals and the few insights worth showing.
 *
 * `wallet.ts` writes the ledger. This reads it, and it is all the History
 * screen needs: the three filters (All, In, Out), the day groups the list is
 * cut into, and the totals strip above them.
 *
 * It owns no state and changes nothing. Every function here takes a ledger
 * and returns a view of it, so the screen can re-derive on every render and
 * never hold a stale copy of the player's money.
 *
 * There are no labels in this file. A day heading, a kind name and a
 * currency-free amount all belong to `packages/content`, which is where the
 * game's words live.
 */

import { isIncoming, isSaving, type Txn, type TxnKind } from './wallet.js';

/** The three tabs above the list. */
export type HistoryFilter = 'all' | 'in' | 'out';

export { isIncoming };

/** One tab's worth of the ledger, in the order it was written. */
export function filterLedger(ledger: readonly Txn[], filter: HistoryFilter): readonly Txn[] {
  if (filter === 'all') return ledger;
  const wantIn = filter === 'in';
  return ledger.filter((txn) => isIncoming(txn.kind) === wantIn);
}

/** What a stretch of history adds up to. The strip above the list. */
export interface Totals {
  readonly inMinor: number;
  readonly outMinor: number;
  /** In minus out. Negative is a bad week, and the screen may say so. */
  readonly netMinor: number;
  readonly count: number;
}

export function totals(ledger: readonly Txn[]): Totals {
  let inMinor = 0;
  let outMinor = 0;
  for (const txn of ledger) {
    // Putting coins by, or taking them back, is neither in nor out.
    if (isSaving(txn.kind)) continue;
    if (isIncoming(txn.kind)) inMinor += txn.amountMinor;
    else outMinor += txn.amountMinor;
  }
  return { inMinor, outMinor, netMinor: inMinor - outMinor, count: ledger.length };
}

/** A day's entries, with that day's own totals. */
export interface DayGroup {
  readonly day: number;
  /** Newest first within the day: the list reads downwards into the past. */
  readonly entries: readonly Txn[];
  readonly totals: Totals;
}

/**
 * Cut a ledger into days, newest day first.
 *
 * The screen never groups by hand. Doing it here means the heading, the
 * per-day total and the order can only ever agree with each other.
 */
export function groupByDay(ledger: readonly Txn[]): readonly DayGroup[] {
  const byDay = new Map<number, Txn[]>();
  for (const txn of ledger) {
    const bucket = byDay.get(txn.day);
    if (bucket === undefined) byDay.set(txn.day, [txn]);
    else bucket.push(txn);
  }
  return [...byDay.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([day, entries]) => {
      const newestFirst = [...entries].sort((a, b) => b.minuteOfDay - a.minuteOfDay || b.id - a.id);
      return { day, entries: newestFirst, totals: totals(entries) };
    });
}

/**
 * Search the history by what it was for, or who it was with.
 *
 * Plain substring, like the shop's search: someone typing a roommate's name
 * wants every line with that roommate on it, in order.
 */
export function searchLedger(ledger: readonly Txn[], query: string): readonly Txn[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [];
  return ledger.filter(
    (txn) =>
      txn.note.toLowerCase().includes(needle) || txn.counterparty.toLowerCase().includes(needle),
  );
}

/** Everything on one day. */
export function ledgerForDay(ledger: readonly Txn[], day: number): readonly Txn[] {
  return ledger.filter((txn) => txn.day === day);
}

/** Everything from `day` back `days` days: the week, the month. */
export function ledgerSince(ledger: readonly Txn[], today: number, days: number): readonly Txn[] {
  return ledger.filter((txn) => today - txn.day < days);
}

/** How much went out today, of every kind: rent, shopping, sends. */
export function spentOnDay(ledger: readonly Txn[], day: number): number {
  return totals(ledgerForDay(ledger, day)).outMinor;
}

/**
 * How much was *sent to other players* today.
 *
 * The daily cap in `safety.ts` uses this rather than `spentOnDay`: a cap that
 * counted rent and the week's shopping refused a five-coin send on rent day
 * and blamed the player for sending too much.
 */
export function sentOnDay(ledger: readonly Txn[], day: number): number {
  return ledgerForDay(ledger, day)
    .filter((txn) => txn.kind === 'transfer-out')
    .reduce((sum, txn) => sum + txn.amountMinor, 0);
}

/**
 * The ledger with the newest entry first.
 *
 * `filterLedger` keeps the order the ledger was written in, because that is
 * the order a balance is derived in. Every list a player reads runs the other
 * way, so the screen reverses once, here, rather than in each tab.
 */
export function newestFirst(ledger: readonly Txn[]): readonly Txn[] {
  return [...ledger].sort((a, b) => b.day - a.day || b.minuteOfDay - a.minuteOfDay || b.id - a.id);
}

/** One person the player deals with, and how much has passed between them. */
export interface Contact {
  readonly username: string;
  readonly sentMinor: number;
  readonly receivedMinor: number;
  /** How many lines mention them: how well the player knows them. */
  readonly times: number;
  /** The last day anything passed between them. */
  readonly lastDay: number;
}

/**
 * Everyone the player has exchanged coins with, busiest first.
 *
 * This is the Send screen's recent list, and it is also what makes the
 * anti-scam check in `safety.ts` possible: a name that has never appeared
 * here is a stranger, and the screen should say so before the coins go.
 */
export function contacts(ledger: readonly Txn[]): readonly Contact[] {
  const found = new Map<string, { sent: number; got: number; times: number; lastDay: number }>();
  for (const txn of ledger) {
    const who = txn.counterparty;
    if (who === '') continue;
    const row = found.get(who) ?? { sent: 0, got: 0, times: 0, lastDay: txn.day };
    if (isIncoming(txn.kind)) row.got += txn.amountMinor;
    else row.sent += txn.amountMinor;
    row.times += 1;
    row.lastDay = Math.max(row.lastDay, txn.day);
    found.set(who, row);
  }
  return [...found.entries()]
    .map(([username, row]) => ({
      username,
      sentMinor: row.sent,
      receivedMinor: row.got,
      times: row.times,
      lastDay: row.lastDay,
    }))
    .sort((a, b) => b.times - a.times || a.username.localeCompare(b.username));
}

/** Whether these two have ever exchanged coins before. */
export function isKnownContact(ledger: readonly Txn[], username: string): boolean {
  return ledger.some((txn) => txn.counterparty === username);
}

/** What the coins went on, dearest kind first: the pie on the money screen. */
export function spendByKind(
  ledger: readonly Txn[],
): readonly { kind: TxnKind; amountMinor: number }[] {
  const sums = new Map<TxnKind, number>();
  for (const txn of ledger) {
    if (isIncoming(txn.kind) || isSaving(txn.kind)) continue;
    sums.set(txn.kind, (sums.get(txn.kind) ?? 0) + txn.amountMinor);
  }
  return [...sums.entries()]
    .map(([kind, amountMinor]) => ({ kind, amountMinor }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

/** The single biggest thing that left the wallet, for the week's summary. */
export function biggestSpend(ledger: readonly Txn[]): Txn | undefined {
  let worst: Txn | undefined;
  for (const txn of ledger) {
    if (isIncoming(txn.kind) || isSaving(txn.kind)) continue;
    if (worst === undefined || txn.amountMinor > worst.amountMinor) worst = txn;
  }
  return worst;
}

/**
 * The average that leaves per day over a stretch, in minor units.
 *
 * Rounded down, because a "you spend about this much a day" line that reads
 * higher than the truth makes the player distrust the whole screen.
 */
export function dailyBurn(ledger: readonly Txn[], today: number, days: number): number {
  if (days <= 0) return 0;
  return Math.floor(totals(ledgerSince(ledger, today, days)).outMinor / days);
}

/**
 * How many days the balance lasts at the current rate, or `Infinity`.
 *
 * The number behind "at this rate, rent is a problem on Thursday" — the line
 * that makes a player change what they are doing.
 */
export function daysOfRunway(balanceMinor: number, burnPerDayMinor: number): number {
  if (burnPerDayMinor <= 0) return Number.POSITIVE_INFINITY;
  return Math.floor(balanceMinor / burnPerDayMinor);
}
