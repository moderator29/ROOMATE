/**
 * The brand bible: every brand in ROOMATE, and the ways to look one up.
 *
 * The prose version, with the reasoning behind each name, mark and price, is
 * `docs/world/BRANDS.md`. The names are in `docs/world/NAMING.md`. This is
 * the data the game reads.
 */

import { catalogueItem, type CatalogueItem } from '../catalogue/index.js';
import { shelfStock } from '../city/venues.js';
import { forSale } from '../missingWearables.js';
import { FOOD_BRANDS } from './food.js';
import { INDEPENDENT_BRANDS } from './independents.js';
import { LEISURE_BRANDS } from './leisure.js';
import { NIGHT_BRANDS } from './night.js';
import { RIVAL_BRANDS } from './rivals.js';
import { SHOP_BRANDS } from './shops.js';
import type { Brand, BrandCategory, MenuLine, ServiceLine } from './types.js';

export * from './types.js';
export { BrandSchema, VehicleMakerSchema } from './schema.js';
export * from './makers.js';
export { MENU_NOURISH, nourishmentOf, type Nourishment } from './nourish.js';
export {
  flatColours,
  flatInkSlots,
  contrastRatio,
  flatMarkSvg,
  markShapes,
  markSvg,
  signAtlas,
  signColours,
  signFaceSlot,
  signFont,
  signSvg,
  signText,
  SIGN_CONTRAST_FLOOR,
  SIGN_FACE,
  LETTERING,
  type AtlasCell,
  type FlatUse,
  type SignAtlas,
  type SignColours,
  type SignTime,
} from './pipeline.js';

/** The brands invented for the high-gen city, before the Row's own shops. */
export const NEW_BRANDS: readonly Brand[] = [
  ...FOOD_BRANDS,
  ...SHOP_BRANDS,
  ...LEISURE_BRANDS,
  ...RIVAL_BRANDS,
  ...NIGHT_BRANDS,
];

/** Every brand, new and established. */
export const BRANDS: readonly Brand[] = [...NEW_BRANDS, ...INDEPENDENT_BRANDS];

const BY_ID = new Map(BRANDS.map((brand) => [brand.id, brand]));

export function brandById(id: string): Brand | undefined {
  return BY_ID.get(id);
}

/** Every brand of one kind, for the map's filters and the plaza's directory. */
export function brandsIn(category: BrandCategory): readonly Brand[] {
  return BRANDS.filter((brand) => brand.category === category);
}

/** The brand an existing venue trades as. */
export function brandForVenue(venueId: string): Brand | undefined {
  return BRANDS.find((brand) => brand.venueId === venueId);
}

/** Every menu line in the game, indexed once: purchases look these up. */
const MENU = new Map<string, { readonly brand: Brand; readonly line: MenuLine }>(
  BRANDS.flatMap((brand) => (brand.menu ?? []).map((line) => [line.id, { brand, line }] as const)),
);

const SERVICES = new Map<string, { readonly brand: Brand; readonly line: ServiceLine }>(
  BRANDS.flatMap((brand) =>
    (brand.services ?? []).map((line) => [line.id, { brand, line }] as const),
  ),
);

/** A menu line by its id, with the brand that sells it. */
export function brandMenuLine(
  id: string,
): { readonly brand: Brand; readonly line: MenuLine } | undefined {
  return MENU.get(id);
}

/** A service by its id, with the brand that sells it. */
export function brandServiceLine(
  id: string,
): { readonly brand: Brand; readonly line: ServiceLine } | undefined {
  return SERVICES.get(id);
}

/**
 * What a shop brand has on its shelves, resolved out of the one catalogue.
 *
 * The same rule `venueStock` keeps: staples first, then each shelf, nothing
 * twice, and an id that names nothing is dropped (the test fails on one).
 */
export function brandShelfStock(brand: Brand): readonly CatalogueItem[] {
  if (brand.shelves === undefined) return [];
  const staples = (brand.shelves.staples ?? [])
    .filter(forSale)
    .map((id) => catalogueItem(id))
    .filter((item): item is CatalogueItem => item !== undefined);
  const seen = new Set(staples.map((item) => item.id));
  const shelved = brand.shelves.rules.flatMap((rule) => shelfStock(rule));
  const out = [...staples];
  for (const item of shelved) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

/** Whether a brand trades at this minute of the day; hours past midnight wrap. Never while it is `shut`. */
export function brandOpenAt(brand: Brand, minute: number): boolean {
  if (brand.shut !== undefined) return false;
  const { opens, closes } = brand.hours;
  return opens <= closes ? minute >= opens && minute < closes : minute >= opens || minute < closes;
}
