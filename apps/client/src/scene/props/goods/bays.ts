/** The stocked bays a shop room can place, one object kind for each stock list. */

import { GOODS_BAY_NAMES, GOODS_BAYS, type GoodsBayKind } from '@roomate/content';
import type { Part } from '../shapes.tsx';
import { bayParts, stockParts } from './shelf.ts';

export const GOODS_BAY_BUILDERS = Object.fromEntries(
  GOODS_BAY_NAMES.map((name) => [
    `goods-bay-${name}`,
    (): Part[] => [...bayParts(), ...stockParts(GOODS_BAYS[name])],
  ]),
) as Record<GoodsBayKind, () => Part[]>;

/** The same bays in their light models: a quarter of the weight, and alike from the play camera. */
export const LIGHT_BAY_BUILDERS = Object.fromEntries(
  GOODS_BAY_NAMES.map((name) => [
    `goods-bay-${name}`,
    (): Part[] => [...bayParts(false), ...stockParts(GOODS_BAYS[name], 'none')],
  ]),
) as Record<GoodsBayKind, () => Part[]>;

/** Bays a room may hold in full; with more than these in it, every one is light. */
export const FULL_BAYS = 2;
