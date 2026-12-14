/**
 * Who rents which unit in the Glasswharf mall (Lane 20's, `MALL_NAME`).
 *
 * The mall publishes its units by kind only (`mall/layout.ts`, `brandId`
 * null) and never names a brand; this file is Lane 11's letting list. Each
 * brand takes at most one unit, except the cinema, whose screens run across
 * two. A unit with no brand of its kind in the bible stays unlet and is
 * drawn as a dressed "to let" front, which a real mall has too: the list
 * grows as the bible does, never by putting a shop in a unit built for
 * another trade.
 */

import type { BrandCategory } from '../brands/types.js';
import { MALL_UNITS } from '../mall/layout.js';
import type { ShopUnitSlot, UnitCategory } from '../mall/types.js';

/** Which brand categories may trade from a unit laid out for each kind. */
export const UNIT_TRADES: Readonly<Record<UnitCategory, readonly BrandCategory[]>> = {
  fashion: ['fashion', 'secondhand'],
  shoes: ['shoes'],
  electronics: ['electronics'],
  beauty: ['beauty', 'barber'],
  sportswear: ['sportswear'],
  pharmacy: ['pharmacy'],
  books: ['bookshop'],
  home: ['home-furniture'],
  phones: ['electronics'],
  cafe: ['coffee', 'bakery', 'bubble-tea', 'juice-bar', 'ice-cream'],
  supermarket: ['supermarket'],
  'food-counter': ['fried-chicken', 'burgers', 'pizza', 'noodles', 'ice-cream'],
  cinema: ['cinema'],
  service: [],
};

/** Unit id to brand id. Units not listed are unlet. */
export const MALL_TENANCY: Readonly<Record<string, string>> = {
  /* Ground floor: the everyday shops by the doors, tech and sport down the north side. */
  'g-south-2': 'well-kept',
  'g-south-3': 'grindshift',
  'g-south-6': 'velvet-hour',
  'g-south-7': 'toe-room',
  'g-south-8': 'dog-ear-books',
  'g-north-2': 'mirror-test',
  'g-north-3': 'off-the-rail',
  'g-north-4': 'fullbar',
  'g-north-6': 'laceway',
  'g-north-7': 'slow-pour',
  'g-north-8': 'short-back',
  'g-anchor': 'aisle-nine',
  /* First floor: home and the quieter browse. */
  'l1-south-2': 'second-thread',
  'l1-south-5': 'nestwell',
  'l1-south-6': 'the-long-room',
  'l1-north-8': 'proof-hour',
  /* Top floor: the cinema, and food round the gallery. */
  'l2-south-1': 'quiet-please',
  'l2-south-2': 'quiet-please',
  'l2-south-5': 'pearlwell',
  'l2-south-6': 'crumbcoat',
  'l2-south-7': 'bunline',
  'l2-south-8': 'doughwheel',
  'l2-north-5': 'ember-wing',
  'l2-north-6': 'long-pull',
  'l2-north-7': 'hotplate',
  'l2-north-8': 'drip-theory',
};

/**
 * The mall's units with their tenants filled in from `MALL_TENANCY`. A unit
 * the mall has already let keeps its tenant.
 */
export function letMallUnits(units: readonly ShopUnitSlot[] = MALL_UNITS): readonly ShopUnitSlot[] {
  return units.map((unit) => ({ ...unit, brandId: unit.brandId ?? MALL_TENANCY[unit.id] ?? null }));
}
