/** Every prop in the kit, in build order: the films' Flat 3B and street rows first. */

import { FLAT_CLOSEUPS } from './flat-closeups.ts';
import { FLAT_KITCHEN } from './flat-kitchen.ts';
import { FLAT_LUXE } from './flat-luxe.ts';
import { FLAT_RECIPES } from './flat-living.ts';
import { FLAT_LIVING_SMALL } from './flat-living-small.ts';
import { FLAT_ROOMS } from './flat-rooms.ts';
import { STREET } from './street.ts';
import { STREET_MORE_RECIPES, STREET_MORE_SOURCED } from './street-more.ts';
import { SHOP } from './shop.ts';
import { FOOD } from './food.ts';
import { SHOP_MORE } from './shop-more.ts';
import { FLAT_SOURCED } from './flat-sourced.ts';
import type { KitProp } from './types.ts';

export const KIT: readonly KitProp[] = [
  ...FLAT_RECIPES,
  ...FLAT_LIVING_SMALL,
  ...FLAT_KITCHEN,
  ...FLAT_ROOMS,
  ...FLAT_CLOSEUPS,
  ...FLAT_SOURCED,
  ...FLAT_LUXE,
  ...STREET,
  ...STREET_MORE_RECIPES,
  ...STREET_MORE_SOURCED,
  ...SHOP,
  ...FOOD,
  ...SHOP_MORE,
];

export function kitById(id: string): KitProp {
  const prop = KIT.find(
    (candidate) => candidate.id === id || candidate.id.replaceAll('/', '-') === id,
  );
  if (prop === undefined) throw new Error(`no kit prop ${id}`);
  return prop;
}
