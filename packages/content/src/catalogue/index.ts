/**
 * The whole catalogue, in one list, with the ways to search it.
 *
 * Every shop, stall, market and showroom in the world draws from this. A
 * venue decides which categories it stocks; it never keeps its own list, so
 * an item can never exist in one shop and not in the save file.
 */

import { GROCERY } from './grocery.js';
import { WARDROBE } from './wardrobe.js';
import { HOME } from './home.js';
import { GEAR } from './gear.js';
import { bandOf, type CatalogueCategory, type CatalogueItem, type PriceBand } from './types.js';

export * from './types.js';
export * from './grocery.js';
export * from './wardrobe.js';
export * from './home.js';
export * from './gear.js';
export * from './unpictured.js';

/** Everything that can be bought, in one place. */
export const CATALOGUE: readonly CatalogueItem[] = [...GROCERY, ...WARDROBE, ...HOME, ...GEAR];

/** Indexed once, so a lookup in a shop screen is not a scan of five hundred. */
const BY_ID = new Map(CATALOGUE.map((entry) => [entry.id, entry]));

/** One item by id, or undefined. Ids come from save files, so this is hot. */
export function catalogueItem(id: string): CatalogueItem | undefined {
  return BY_ID.get(id);
}

/** Everything on one shelf. */
export function itemsInCategory(category: CatalogueCategory): readonly CatalogueItem[] {
  return CATALOGUE.filter((entry) => entry.category === category);
}

/** Everything in a set of categories: what one venue stocks. */
export function itemsInCategories(
  categories: readonly CatalogueCategory[],
): readonly CatalogueItem[] {
  const wanted = new Set<string>(categories);
  return CATALOGUE.filter((entry) => wanted.has(entry.category));
}

/** Everything in a price band, for a "what can I afford" shelf. */
export function itemsInBand(band: PriceBand): readonly CatalogueItem[] {
  return CATALOGUE.filter((entry) => bandOf(entry.price) === band);
}

/** Everything at or under a budget, dearest first: what this purse can buy. */
export function affordable(budgetMinor: number): readonly CatalogueItem[] {
  return CATALOGUE.filter((entry) => entry.price <= budgetMinor).sort((a, b) => b.price - a.price);
}

/** Everything that can be worn. */
export function wearableItems(): readonly CatalogueItem[] {
  return CATALOGUE.filter((entry) => entry.wearSlot !== undefined);
}

/**
 * Search by name, for the magnifying glass in a shop.
 *
 * Plain substring over the name, then the line. No fuzzy matching: a player
 * typing `plant` wants plants, and a clever matcher that also returns a
 * plantain is worse than one that does not.
 */
export function searchCatalogue(query: string, limit = 40): readonly CatalogueItem[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [];
  const byName: CatalogueItem[] = [];
  const byLine: CatalogueItem[] = [];
  for (const entry of CATALOGUE) {
    if (entry.name.toLowerCase().includes(needle)) byName.push(entry);
    else if (entry.line.toLowerCase().includes(needle)) byLine.push(entry);
  }
  return [...byName, ...byLine].slice(0, limit);
}

/** How many items each category holds, for a shelf header and for tests. */
export function catalogueCounts(): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const entry of CATALOGUE) {
    counts[entry.category] = (counts[entry.category] ?? 0) + 1;
  }
  return counts;
}
