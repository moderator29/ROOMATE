/** What the registry says of one shop good, before it is measured. */

import type { GoodsTone } from './goodsTones.js';

/** Which part of a shop a thing is shelved in. */
export type GoodsAisle =
  | 'kitchen'
  | 'home'
  | 'soft'
  | 'plants'
  | 'cleaning'
  | 'bath'
  | 'tech'
  | 'tools'
  | 'desk'
  | 'hobby'
  | 'travel'
  | 'odd';

/**
 * How a paw takes it (the five grips of the held-object plan): round its
 * side, by its handle, between thumb and fingers, flat on a palm, or in both.
 */
export type GoodsHold = 'cylinder' | 'handle' | 'pinch' | 'tray' | 'two-paw';

export interface GoodsRow {
  readonly aisle: GoodsAisle;
  readonly hold: GoodsHold;
  /** Its colourways: the body's colour first, then what trims it. Two to four. */
  readonly ways: readonly (readonly GoodsTone[])[];
}

export const row = (
  aisle: GoodsAisle,
  hold: GoodsHold,
  ...ways: readonly (readonly GoodsTone[])[]
): GoodsRow => ({ aisle, hold, ways });
