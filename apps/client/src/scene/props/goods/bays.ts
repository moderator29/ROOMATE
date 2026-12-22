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
