/**
 * What happens when a bill is bigger than the jar.
 *
 * A Spell can end with a bill — being carried into the Mend costs 560 — and
 * a raccoon who has just missed two days of work may not have it. Silently
 * clamping the purse at zero and forgiving the rest is the one outcome that
 * must never happen: coins that vanish unrecorded break the economy every
 * other lane is balanced against.
 *
 * So an unpayable bill is a thing that happens in the flat, not an error.
 * **The others cover the difference, and they mention it.** The raccoon
 * pays what they have, the flat pays the rest, and every roommate's bond
 * drops by `LIFE.care.bondIfCovered` — which is less than looking after
 * somebody is worth, so a flat that nursed you through it still comes out
 * ahead. Nobody is ever left with a debt they cannot see.
 *
 * Pure, integer minor units, no clamping anywhere else.
 */

import { LIFE } from '@roomate/content';

export interface BillSplit {
  /** What the raccoon paid out of their own purse. */
  readonly paidMinor: number;
  /** What the flat had to find. Zero when the bill was covered in full. */
  readonly coveredMinor: number;
  /** Bond off every roommate when the flat had to step in. */
  readonly bondEach: number;
}

/** Split a bill between the purse and the rest of the flat. */
export function splitBill(amountMinor: number, purseMinor: number): BillSplit {
  const owed = Math.max(0, Math.round(amountMinor));
  const purse = Math.max(0, Math.round(purseMinor));
  const paidMinor = Math.min(owed, purse);
  const coveredMinor = owed - paidMinor;
  return {
    paidMinor,
    coveredMinor,
    bondEach: coveredMinor > 0 ? LIFE.care.bondIfCovered : 0,
  };
}
