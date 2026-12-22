/**
 * The way to the shop's goods: their makers and their label sheet are a
 * download of their own, asked for the first time a place has any.
 *
 * They fill the shop and are not the shop: `GoodsComing` stands in for them, the
 * door waits a few seconds, then opens on bare shelves. Goods that land after
 * that fade in.
 */

import { lazy } from 'react';
import { loadChunk } from '../../platform/loadChunk.ts';

export const LateGoods = lazy(async () => ({
  default: (await loadChunk(() => import('./goods/ShopGoods.tsx'))).ShopGoods,
}));
