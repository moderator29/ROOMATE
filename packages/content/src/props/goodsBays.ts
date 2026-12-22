/**
 * What stands on a bay of shop shelving: named stock lists, shelf by shelf
 * from the bottom, left to right.
 *
 * A shop room stocks a bay by placing an object of kind `goods-bay-<name>`
 * (width, depth and height from `GOODS_BAY`); the client builds the fixture,
 * the goods, their second rows and a priced ticket under each. A shelf holds
 * what fits in the bay's width: the client's test builds every list here and
 * fails by name when one is too full.
 */

import type { GoodsId } from './goods.js';

export interface GoodsStocked {
  readonly id: GoodsId;
  /** Radians it is turned on the shelf: a watering can shown end on. */
  readonly turn?: number;
}

const shelf = (...ids: readonly GoodsId[]): readonly GoodsStocked[] => ids.map((id) => ({ id }));

export const GOODS_BAYS = {
  /** A little of everything: the corner shop's one bay. */
  general: [
    shelf(
      'towel-set',
      'cushion-pair',
      'laundry-powder',
      'washing-up-liquid',
      'surface-spray',
      'bleach-bottle',
      'dish-sponges',
    ),
    [
      ...shelf(
        'desk-radio-fm',
        'bluetooth-speaker-small',
        'herb-pots',
        'small-succulent',
        'desk-cactus',
        'plant-pot-clay',
      ),
      { id: 'watering-can', turn: 1.15 },
    ],
    shelf(
      'kettle-fast',
      'toaster-two',
      'cook-pot-big',
      'mug-set',
      'bowl-set',
      'plate-set',
      'lunch-flask',
    ),
    shelf(
      'framed-print',
      'bedside-lamp',
      'wall-clock-round',
      'vase-tall',
      'photo-frames',
      'candle-set',
      'reed-diffuser',
    ),
  ],
} as const satisfies Record<string, readonly (readonly GoodsStocked[])[]>;

export type GoodsBayName = keyof typeof GOODS_BAYS;
/** The object kind a room places to get that bay, stocked. */
export type GoodsBayKind = `goods-bay-${GoodsBayName}`;

export const GOODS_BAY_NAMES = Object.keys(GOODS_BAYS) as readonly GoodsBayName[];
