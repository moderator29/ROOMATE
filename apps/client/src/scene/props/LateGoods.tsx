/**
 * The way to the shop's goods: their makers and their label sheet are a
 * download of their own, asked for the first time a place has any.
 *
 * A shop with bare shelves is not a shop, so while they are on their way the
 * door stays shut (`GoodsComing`, `perf/worldLoad.ts`): it opens on full
 * shelves and nothing appears behind him.
 */

import { lazy, useEffect } from 'react';
import { DefaultLoadingManager } from 'three';
import { holdDoor } from '../../perf/worldLoad.ts';
import { loadChunk } from '../../platform/loadChunk.ts';

const NAME = 'the shop goods';

export const LateGoods = lazy(async () => ({
  default: (await loadChunk(() => import('./goods/ShopGoods.tsx'))).ShopGoods,
}));

/** Stands in for the goods until they stand on their shelves; goes in the same breath, or when they fail. */
export function GoodsComing(): null {
  useEffect(() => {
    DefaultLoadingManager.itemStart(NAME);
    const letOpen = holdDoor();
    return () => {
      DefaultLoadingManager.itemEnd(NAME);
      letOpen();
    };
  }, []);
  return null;
}
