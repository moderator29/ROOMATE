/**
 * Writing a server amount of Coin on a screen.
 *
 * The two halves of the game currently keep different scales, and this is
 * the one place that knows it.
 *
 * - `packages/content/src/money.ts` sets `COIN_MINOR` to 100, so the local
 *   purse holds hundredths of a Coin and `formatCoinsFull` divides by a
 *   hundred.
 * - The database holds whole Coin in its minor units: `economy_settings`
 *   opens a wallet at 500 and the welcome notification the same transaction
 *   writes reads "500 Coin to start". `shop_items` prices run 30 to 1500 and
 *   the shop is meant to read 30 Coin for a coffee and 1500 for a sofa.
 *
 * So a server amount must not go through `formatCoinsFull`: 500 would read
 * as 5. It is grouped as the whole number it is. One function, one comment,
 * one line to change on the day the two scales are reconciled — which they
 * should be, and the decision belongs to whoever owns the ledger, not to a
 * screen. No arithmetic happens here either way: the number is printed, not
 * converted, so nothing in the client can disagree with the ledger.
 */

import { formatNumber } from '@roomate/content';

/** A balance, a price or a ledger line, exactly as the server states it. */
export function formatCoin(amountMinor: number): string {
  return formatNumber(Math.trunc(amountMinor));
}
