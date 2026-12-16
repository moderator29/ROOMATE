/**
 * Earnings that must never be paid twice.
 *
 * Some money is owed for a thing that happened once: a story reward, a
 * shift's wage. The client pays it and then records that it was paid, in two
 * saves. If the second save is lost (a closed tab, a full disk, a second tab
 * holding an older copy), the debt is still on the books and would be paid
 * again on the next load.
 *
 * So each such earning carries a key, and the wallet's owner keeps the keys
 * it has been paid under. A key it has seen pays nothing and says so, which
 * lets the caller close the debt without moving a coin. The key is checked
 * and written in the same move as the money, so the two can never disagree.
 */

import {
  credit,
  openWallet,
  transfer,
  WALLET_REFUSAL,
  type Txn,
  type Wallet,
  type WalletClock,
} from './wallet.js';

/**
 * How many keys are kept. Each one names a single earning, so this is a
 * long tail of history; the oldest go first, by which time nothing can still
 * owe them.
 */
export const EARNING_KEYS_KEPT = 500;

export type CreditOnceResult =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly keys: readonly string[];
      /** The entry written, or null when the key had already been paid. */
      readonly txn: Txn | null;
    }
  | { readonly ok: false; readonly reason: string };

/** Money in, at most once per key. */
export function creditOnce(
  wallet: Wallet,
  keys: readonly string[],
  key: string,
  amountMinor: number,
  note: string,
  at: WalletClock,
): CreditOnceResult {
  if (key.length === 0) return { ok: false, reason: WALLET_REFUSAL.noKey };
  if (keys.includes(key)) return { ok: true, wallet, keys, txn: null };
  const moved = credit(wallet, amountMinor, 'earn', note, at);
  if (!moved.ok) return moved;
  return {
    ok: true,
    wallet: moved.wallet,
    keys: [...keys, key].slice(-EARNING_KEYS_KEPT),
    txn: moved.txn,
  };
}

/**
 * Coins out to another wallet, at most once per key: a second press of the
 * same Send (a double tap, a retry after a slow screen) moves nothing.
 * Only the sender's side is returned; the receiving wallet is the sim's to
 * hold, and for now the only reachable ones are the flat's roommates.
 */
export function transferOnce(
  wallet: Wallet,
  keys: readonly string[],
  key: string,
  to: string,
  amountMinor: number,
  note: string,
  at: WalletClock,
): CreditOnceResult {
  if (key.length === 0) return { ok: false, reason: WALLET_REFUSAL.noKey };
  if (keys.includes(key)) return { ok: true, wallet, keys, txn: null };
  const moved = transfer(wallet, openWallet(to), amountMinor, note, at);
  if (!moved.ok) return moved;
  const txn = moved.from.ledger.at(-1) ?? null;
  return {
    ok: true,
    wallet: moved.from,
    keys: [...keys, key].slice(-EARNING_KEYS_KEPT),
    txn,
  };
}

/** The key a story mission's reward is paid under. One per mission, ever. */
export function storyRewardKey(missionId: string): string {
  return `story:${missionId}`;
}
