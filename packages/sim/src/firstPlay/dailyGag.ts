/**
 * Today's gag in a flat (`DAILY_GAGS`): picked from the house seed and the
 * real day, so two tabs on the same flat agree, and never yesterday's. Pure.
 *
 * The days run in blocks as long as the list; each block is the whole list in
 * a shuffled order of its own, so every gag comes round once a block, and a
 * block never opens with the bit that closed the one before.
 */

import { DAILY_GAGS, type DailyGag } from '@roomate/content';
import { createRng, nextInt, type RngState } from '../core/rng.js';

/** The block's order before the seam is fixed: a seeded shuffle of the indices. */
function shuffled(houseSeed: number, block: number, length: number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  let rng: RngState = createRng((houseSeed ^ Math.imul(block + 1, 0x9e3779b1)) >>> 0);
  for (let i = length - 1; i > 0; i -= 1) {
    const roll = nextInt(rng, i + 1);
    rng = roll.state;
    const swap = order[roll.value] ?? i;
    order[roll.value] = order[i] ?? swap;
    order[i] = swap;
  }
  return order;
}

/** The block's order, its first two swapped if it would repeat the last block's end. */
function blockOrder(houseSeed: number, block: number, length: number): number[] {
  const order = shuffled(houseSeed, block, length);
  const before = shuffled(houseSeed, block - 1, length);
  if (length > 1 && order[0] === before[length - 1]) {
    const first = order[0] ?? 0;
    order[0] = order[1] ?? first;
    order[1] = first;
  }
  return order;
}

export function dailyGag(
  houseSeed: number,
  day: number,
  gags: readonly DailyGag[] = DAILY_GAGS,
): DailyGag {
  const first = gags[0];
  if (first === undefined) throw new Error('no daily gags');
  const n = gags.length;
  const block = Math.floor(day / n);
  const index = blockOrder(houseSeed, block, n)[day - block * n] ?? 0;
  return gags[index] ?? first;
}
