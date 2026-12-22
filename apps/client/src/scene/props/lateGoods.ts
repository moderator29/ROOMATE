/**
 * The way to the shop's goods: their makers and their label sheet are a
 * download of their own, asked for the first time a place has any.
 *
 * It is counted with the files the scene is waiting for
 * (`perf/WorldWarmUp.tsx`), so the card over a shop lifts on full shelves.
 */

import { lazy } from 'react';
import { DefaultLoadingManager } from 'three';
import { loadChunk } from '../../platform/loadChunk.ts';

const NAME = 'the shop goods';

export const LateGoods = lazy(async () => {
  DefaultLoadingManager.itemStart(NAME);
  try {
    const { ShopGoods } = await loadChunk(() => import('./goods/ShopGoods.tsx'));
    return { default: ShopGoods };
  } finally {
    DefaultLoadingManager.itemEnd(NAME);
  }
});
