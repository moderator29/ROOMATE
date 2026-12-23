/**
 * The object a picture of a thing is made from: the thing itself, or nothing.
 *
 * A picture is rendered from the game's own model of that exact thing. That
 * is a placeable that is truly it (`hasOwnObject`), or a food with a row in
 * the shared food registry (`FOOD_PROPS`). There are no stand-ins: a thing
 * with no model of its own has no picture, and `Thumb` draws nothing.
 */

import {
  type BuiltKind,
  FOOD_PROPS,
  hasGoodsModel,
  hasOwnObject,
  isGoodsKind,
  placeableFor,
  PRODUCE_PROPS,
  sameGood,
} from '@roomate/content';

/** What the prop builders need to draw one free-standing object. */
export interface PropShape {
  readonly kind: BuiltKind;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly solid: boolean;
}

/** The object a picture of this thing is made from, or undefined. */
export function propShapeFor(itemId: string): PropShape | undefined {
  if (hasOwnObject(itemId)) {
    const own = placeableFor(itemId);
    if (own === undefined) return undefined;
    const { kind } = own;
    /* No placeable is drawn by a shop good's maker: those come late, with the shop. */
    if (isGoodsKind(kind)) return undefined;
    return { ...own, kind };
  }
  const food = FOOD_PROPS[itemId];
  if (food === undefined) return undefined;
  return {
    kind: food.kind,
    width: food.width,
    depth: food.depth,
    height: food.height,
    solid: false,
  };
}

/**
 * The small picture of this thing, as a path under public, if the game has a
 * model to have taken it of. One file a thing (`pnpm goods-pictures`), the
 * same one in a shop's list and in the bag, so whatever is on the screen is
 * all that is fetched and nothing is fetched twice.
 */
export function bakedPictureFor(itemId: string): string | undefined {
  const good = sameGood(itemId);
  const modelled = hasGoodsModel(good) || Object.hasOwn(PRODUCE_PROPS, good);
  if (!modelled && propShapeFor(good) === undefined) return undefined;
  return `/assets/goods/${good}.webp`;
}
