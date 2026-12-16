/**
 * The wallet: a balance, a ledger, and transfers between players.
 *
 * The founder asked for a wallet with a history and transfers by username.
 * Until now the flat had a single `balance` number on the household and
 * nothing remembered how it got there, so money appeared and disappeared
 * with no account of itself.
 *
 * Rules this file keeps, and tests:
 *
 * - **Money is never created or destroyed by a transfer.** `transfer` moves
 *   an amount out of one wallet and into another in one call that either
 *   fully happens or does not happen at all. There is no path that debits
 *   without crediting.
 * - **A balance never goes negative.** Every debit is checked first and
 *   refused with a reason the interface can show.
 * - **Every movement is written down.** A balance is only ever the running
 *   total of its own ledger, and `balanceAfter` on each entry proves it.
 * - **Nothing here is random or clock-dependent.** Entry ids are a sequence,
 *   times come from the sim clock. `packages/sim` may not call `Math.random`
 *   or `Date.now`, and a ledger has to replay identically on every device.
 *
 * Amounts are integers in minor units throughout, as `packages/content/money`
 * defines them. There is no currency symbol anywhere in this file.
 */

/** Why money moved. The interface groups the ledger by these. */
export type TxnKind =
  | 'earn'
  | 'spend'
  | 'transfer-out'
  | 'transfer-in'
  | 'refund'
  | 'rent'
  | 'bill'
  /** Wallet to savings pot: the coins are still the player's. */
  | 'save'
  /** Savings pot back to the wallet. */
  | 'unsave';

/** Which kinds put coins in rather than taking them out. */
const INCOMING: ReadonlySet<TxnKind> = new Set<TxnKind>([
  'earn',
  'transfer-in',
  'refund',
  'unsave',
]);

/** Moves between the player's own wallet and pot: neither earned nor spent. */
const SAVING: ReadonlySet<TxnKind> = new Set<TxnKind>(['save', 'unsave']);

/**
 * Whether this movement only shifts coins between the player's own pockets.
 * Putting coins by is not spending them, and taking them back is not
 * earning (Lane F, wave 90: saving read as spending on the Jar).
 */
export function isSaving(kind: TxnKind): boolean {
  return SAVING.has(kind);
}

/**
 * Whether this kind of movement puts coins in.
 *
 * One answer, used by the audit below, by the history's filters and by the
 * nightly card. Spelling it out in each place meant an eighth `TxnKind`
 * would have been signed off as valid by an audit that did not know it.
 */
export function isIncoming(kind: TxnKind): boolean {
  return INCOMING.has(kind);
}

/** One line in the history. Written once and never edited. */
export interface Txn {
  /** Unique within a wallet, and ordered: 1, 2, 3. Not random. */
  readonly id: number;
  readonly kind: TxnKind;
  /** Always positive. `kind` says which way it went. */
  readonly amountMinor: number;
  /** The balance once this entry had been applied. Lets a ledger be audited. */
  readonly balanceAfter: number;
  /** Sim time, not wall-clock: the day and the minute within it. */
  readonly day: number;
  readonly minuteOfDay: number;
  /** The other party's username, for a transfer. Empty otherwise. */
  readonly counterparty: string;
  /** What it was for, in a few words: `Instant noodles`, `Rent, week 2`. */
  readonly note: string;
}

export interface Wallet {
  /** The owner's username, normalised. The address other players send to. */
  readonly username: string;
  readonly balanceMinor: number;
  /** Newest last. The interface reverses it; the ledger stays in order. */
  readonly ledger: readonly Txn[];
}

/** When money moved, in sim time. */
export interface WalletClock {
  readonly day: number;
  readonly minuteOfDay: number;
}

/** A move that did not happen, and why, in words a player can read. */
export interface WalletRefusal {
  readonly ok: false;
  readonly reason: string;
}

/** A move that happened. */
export interface WalletChange {
  readonly ok: true;
  readonly wallet: Wallet;
  readonly txn: Txn;
}

export type WalletResult = WalletChange | WalletRefusal;

/** Both sides of a transfer, or the reason it did not happen. */
export interface TransferDone {
  readonly ok: true;
  readonly from: Wallet;
  readonly to: Wallet;
}

export type TransferResult = TransferDone | WalletRefusal;

/** Refusals, as real sentences. No codes reach the screen. */
export const WALLET_REFUSAL = {
  notPositive: 'Enter an amount above zero.',
  notWhole: 'That is not an amount of money.',
  toSelf: 'You cannot send coins to yourself.',
  noSuchName: 'No one goes by that name.',
  short: 'Not enough coins in the jar.',
  noKey: 'That payment could not be checked.',
} as const;

/**
 * How a username is stored and compared.
 *
 * Lowercased and trimmed, so `Ada`, `ada ` and `ADA` are one person and a
 * transfer cannot miss because of a capital letter. Kept here rather than at
 * the call sites so the rule cannot be applied in one place and forgotten in
 * another.
 */
export function normaliseUsername(name: string): string {
  return name.trim().toLowerCase();
}

/** Whether a username is one this game will accept. */
export function isUsername(name: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{2,19}$/.test(normaliseUsername(name));
}

/** A new wallet, with an opening balance and a ledger that explains it. */
export function openWallet(username: string, openingMinor = 0, at?: WalletClock): Wallet {
  const empty: Wallet = {
    username: normaliseUsername(username),
    balanceMinor: 0,
    ledger: [],
  };
  if (openingMinor <= 0) return empty;
  const opened = credit(empty, openingMinor, 'earn', 'Opening balance', at);
  return opened.ok ? opened.wallet : empty;
}

/** Whether an amount is a usable sum of money: whole, and above zero. */
function checkAmount(amountMinor: number): WalletRefusal | null {
  if (!Number.isFinite(amountMinor) || !Number.isInteger(amountMinor)) {
    return { ok: false, reason: WALLET_REFUSAL.notWhole };
  }
  if (amountMinor <= 0) return { ok: false, reason: WALLET_REFUSAL.notPositive };
  return null;
}

/** Writes one entry and returns the wallet it produced. Never used directly outside. */
function append(
  wallet: Wallet,
  kind: TxnKind,
  amountMinor: number,
  signed: number,
  note: string,
  counterparty: string,
  at: WalletClock | undefined,
): WalletChange {
  const balanceAfter = wallet.balanceMinor + signed;
  const txn: Txn = {
    id: wallet.ledger.length + 1,
    kind,
    amountMinor,
    balanceAfter,
    day: at?.day ?? 0,
    minuteOfDay: at?.minuteOfDay ?? 0,
    counterparty,
    note,
  };
  return {
    ok: true,
    wallet: { ...wallet, balanceMinor: balanceAfter, ledger: [...wallet.ledger, txn] },
    txn,
  };
}

/** Money in. */
export function credit(
  wallet: Wallet,
  amountMinor: number,
  kind: Extract<TxnKind, 'earn' | 'refund' | 'transfer-in' | 'unsave'> = 'earn',
  note = '',
  at?: WalletClock,
  counterparty = '',
): WalletResult {
  const bad = checkAmount(amountMinor);
  if (bad) return bad;
  return append(wallet, kind, amountMinor, amountMinor, note, counterparty, at);
}

/** Money out, refused rather than allowed to go negative. */
export function debit(
  wallet: Wallet,
  amountMinor: number,
  kind: Extract<TxnKind, 'spend' | 'rent' | 'bill' | 'transfer-out' | 'save'> = 'spend',
  note = '',
  at?: WalletClock,
  counterparty = '',
): WalletResult {
  const bad = checkAmount(amountMinor);
  if (bad) return bad;
  if (wallet.balanceMinor < amountMinor) {
    return { ok: false, reason: WALLET_REFUSAL.short };
  }
  return append(wallet, kind, amountMinor, -amountMinor, note, counterparty, at);
}

/** Whether this wallet could afford something, without moving anything. */
export function canAfford(wallet: Wallet, amountMinor: number): boolean {
  return checkAmount(amountMinor) === null && wallet.balanceMinor >= amountMinor;
}

/**
 * Send coins to another player, by username.
 *
 * Both sides move together or neither does: the debit is attempted first and
 * the credit cannot fail once it has succeeded, because the amount has
 * already been checked and a credit has no balance condition. That is what
 * makes this safe to call as one step, and the conservation test holds it so.
 */
export function transfer(
  from: Wallet,
  to: Wallet,
  amountMinor: number,
  note = '',
  at?: WalletClock,
): TransferResult {
  const bad = checkAmount(amountMinor);
  if (bad) return bad;
  if (from.username === to.username) {
    return { ok: false, reason: WALLET_REFUSAL.toSelf };
  }
  const out = debit(from, amountMinor, 'transfer-out', note, at, to.username);
  if (!out.ok) return out;
  const inbound = credit(to, amountMinor, 'transfer-in', note, at, from.username);
  /*
   * Unreachable: the amount passed `checkAmount` above and a credit has no
   * other condition. Returning the refusal rather than asserting means that
   * if a future kind of credit ever can fail, this refuses cleanly with the
   * sender untouched instead of losing the money in between.
   */
  if (!inbound.ok) return inbound;
  return { ok: true, from: out.wallet, to: inbound.wallet };
}

/** The ledger newest first, for a history screen. */
export function history(wallet: Wallet, limit?: number): readonly Txn[] {
  const newestFirst = [...wallet.ledger].reverse();
  return limit === undefined ? newestFirst : newestFirst.slice(0, limit);
}

/** Only the entries of one kind: every rent payment, every transfer in. */
export function historyOfKind(wallet: Wallet, kind: TxnKind): readonly Txn[] {
  return history(wallet).filter((txn) => txn.kind === kind);
}

/** Everything exchanged with one other player, both directions. */
export function historyWith(wallet: Wallet, username: string): readonly Txn[] {
  const who = normaliseUsername(username);
  return history(wallet).filter((txn) => txn.counterparty === who);
}

/**
 * Whether a wallet's ledger actually adds up to its balance.
 *
 * A wallet should never fail this. It exists so a save file loaded from disk,
 * or a state arriving over the wire, can be checked before it is trusted —
 * a balance that disagrees with its own history is corrupt, not merely wrong.
 */
export function ledgerBalances(wallet: Wallet): boolean {
  let running = 0;
  for (const txn of wallet.ledger) {
    const signed = isIncoming(txn.kind) ? txn.amountMinor : -txn.amountMinor;
    running += signed;
    if (txn.balanceAfter !== running) return false;
  }
  return running === wallet.balanceMinor;
}
