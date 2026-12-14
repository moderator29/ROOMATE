/**
 * Which object stands in for a thing that is not furniture.
 *
 * Furniture has its own entry in `PLACEABLES`, with its kind and size. A
 * pot of noodles, a bag of coffee or a tin of beans does not: it is bought,
 * carried and eaten, never put down. The flat still draws objects that
 * read as them (a bowl, a mug, a bottle on a shelf), so a picture of one of
 * those stands in, at the size the thing really is. Anything with no stand-in
 * here keeps its line icon.
 */

import {
  foodFor,
  getShopItem,
  placeableFor,
  type FoodTag,
  type ObjectKind,
  type ShopItemDef,
} from '@roomate/content';

export interface PropShape {
  readonly kind: ObjectKind;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly solid: boolean;
}

const shape = (kind: ObjectKind, width: number, depth: number, height: number): PropShape => ({
  kind,
  width,
  depth,
  height,
  solid: false,
});

const BOWL = shape('bowl', 0.18, 0.18, 0.09);
const MUG = shape('mug', 0.1, 0.1, 0.12);
const BOTTLE = shape('bottle', 0.08, 0.08, 0.3);

/** Shop things by the icon the catalogue already gives them. */
const BY_ICON: Partial<Record<ShopItemDef['icon'], PropShape>> = {
  noodles: BOWL,
  snack: BOWL,
  coffee: MUG,
  kettle: shape('kettle', 0.2, 0.2, 0.26),
  speaker: shape('speaker', 0.3, 0.25, 0.4),
  clock: shape('clock', 0.3, 0.05, 0.3),
};

/** Groceries by what they are for in a recipe. */
const BY_TAG: Readonly<Record<FoodTag, PropShape>> = {
  starch: BOWL,
  veg: BOWL,
  protein: BOWL,
  fat: BOTTLE,
  flavour: BOTTLE,
  sweet: BOWL,
  drink: BOTTLE,
};

/** The object a picture of this thing is made from, or undefined. */
export function propShapeFor(itemId: string): PropShape | undefined {
  const placeable = placeableFor(itemId);
  if (placeable !== undefined) return placeable;
  const icon = getShopItem(itemId)?.icon;
  const byIcon = icon === undefined ? undefined : BY_ICON[icon];
  if (byIcon !== undefined) return byIcon;
  const tag = foodFor(itemId)?.tags[0];
  return tag === undefined ? undefined : BY_TAG[tag];
}
