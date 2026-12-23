/**
 * What eating a line off a brand's menu does to a raccoon.
 *
 * By what kind of line it is, not dish by dish: a burger and a bowl of
 * noodles both fill him, a coffee wakes him. The figures sit beside the
 * larder's and the corner shop's (instant noodles are 34), so a hot meal
 * cooked for him is worth a little more than one out of a packet, and he
 * pays for it. A combo is what it is made of.
 */

import type { NeedKey } from '../needs.js';
import type { Brand, MenuKind, MenuLine } from './types.js';

export type Nourishment = Readonly<Partial<Record<NeedKey, number>>>;

export const MENU_NOURISH: Readonly<Record<Exclude<MenuKind, 'combo'>, Nourishment>> = {
  main: { hunger: 40, sanity: 3 },
  side: { hunger: 16 },
  drink: { hunger: 4, energy: 6 },
  dessert: { hunger: 14, sanity: 6 },
};

/** What one of this line does, or nothing for a line the brand does not serve. */
export function nourishmentOf(brand: Brand | undefined, lineId: string): Nourishment {
  const line = brand?.menu?.find((entry) => entry.id === lineId);
  if (line === undefined) return {};
  const total: Partial<Record<NeedKey, number>> = {};
  for (const part of partsOf(brand, line)) {
    if (part.kind === 'combo') continue;
    for (const [need, by] of Object.entries(MENU_NOURISH[part.kind]) as [NeedKey, number][]) {
      total[need] = (total[need] ?? 0) + by;
    }
  }
  return total;
}

function partsOf(brand: Brand | undefined, line: MenuLine): readonly MenuLine[] {
  if (line.contains === undefined) return [line];
  return line.contains.flatMap((id) => brand?.menu?.filter((entry) => entry.id === id) ?? []);
}
