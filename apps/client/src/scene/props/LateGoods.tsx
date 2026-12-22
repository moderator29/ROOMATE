/**
 * The way to the shop's goods: their makers and their label sheet are a
 * download of their own, asked for the first time a place has any.
 *
 * A shop with bare shelves is not a shop, so while they are on their way the
 * door stays shut: they are one of the files `WorldWarmUp` waits for, and one
 * it does not give up on early (`holdDoor`). It opens on full shelves. If they
 * never come it opens all the same, and goods that land after that fade in.
 */

import { lazy, useEffect } from 'react';
import { DefaultLoadingManager } from 'three';
import { holdDoor } from '../../perf/worldLoad.ts';
import { loadChunk } from '../../platform/loadChunk.ts';

const NAME = 'the shop goods';

export const LateGoods = lazy(async () => {
  try {
    return { default: (await loadChunk(() => import('./goods/ShopGoods.tsx'))).ShopGoods };
  } catch (error) {
    /* Counted as any other file that will not come: the shop opens without them. */
    DefaultLoadingManager.itemError(NAME);
    throw error;
  }
});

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
