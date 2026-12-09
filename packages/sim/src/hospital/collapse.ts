/**
 * Going down, and coming round at the Mend.
 *
 * When Health — the HUD's own meter, the average of energy and hygiene —
 * reaches `MEND.collapse.atHealth`, a raccoon goes down wherever they are and
 * wakes in a bed at the Mend with the needs lifted to a floor and a bill.
 * The bill is `splitBill`'s, the same rule the illness chapter's carried-in
 * bill keeps: the purse pays what it holds, the flat finds the rest, and the
 * difference is shown rather than quietly forgiven.
 */

import { MEND, NEED_KEYS, type NeedKey } from '@roomate/content';
import { splitBill, type BillSplit } from '../life/bill.js';
import { hudMeters, type Needs } from '../needs/needs.js';

/**
 * Whether this raccoon has gone down.
 *
 * A reading with every meter at exactly zero is the game store's opening
 * value before the flat has run, not a raccoon at death's door, and is
 * never taken for a collapse.
 */
export function hasCollapsed(needs: Needs): boolean {
  const blank = NEED_KEYS.every((key) => needs[key] === 0);
  if (blank) return false;
  return hudMeters(needs).health <= MEND.collapse.atHealth;
}

export interface WakeUp {
  /** The needs lifted to the wake floor; anything already above it is left. */
  readonly needs: Needs;
  /** How much each need moved, for the caller to apply as deltas. */
  readonly deltas: Partial<Record<NeedKey, number>>;
  readonly bill: BillSplit;
  readonly billMinor: number;
}

/** Come round in a bed: needs up to the floor, and the bill split against the purse. */
export function wakeAtMend(needs: Needs, purseMinor: number): WakeUp {
  const out: Record<NeedKey, number> = { ...needs };
  const deltas: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const floor = MEND.collapse.wakeFloor[key];
    if (floor !== undefined && out[key] < floor) {
      deltas[key] = floor - out[key];
      out[key] = floor;
    }
  }
  const billMinor = MEND.collapse.billMinor;
  return { needs: out, deltas, bill: splitBill(billMinor, purseMinor), billMinor };
}
