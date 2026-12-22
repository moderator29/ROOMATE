/**
 * The way to the shop's goods: their makers and their label sheet are a
 * download of their own, asked for the first time a place has any.
 *
 * A shop with bare shelves is not a shop, so they count as part of the place:
 * `PlaceComing` stands in for them, and the door waits for them as it waits
 * for the place itself. It opens on full shelves. If they never come it opens
 * all the same, and goods that land after that fade in.
 */

import { lazy } from 'react';
import { loadChunk } from '../../platform/loadChunk.ts';

export const LateGoods = lazy(async () => ({
  default: (await loadChunk(() => import('./goods/ShopGoods.tsx'))).ShopGoods,
}));
