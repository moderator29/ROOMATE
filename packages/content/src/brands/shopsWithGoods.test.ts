/** No shop in the city is open with nothing to sell, at any hour. */

import { describe, expect, it } from 'vitest';
import { catalogueItem } from '../catalogue/index.js';
import { MALL_TENANTS } from '../mall/tenants.js';
import { forSale } from '../missingWearables.js';
import { BRANDS, brandOpenAt, brandShelfStock } from './index.js';
import type { Brand } from './types.js';
import { BAG_STAPLES, GLINT_STAPLES, MIRROR_STAPLES, SPORT_STAPLES } from './untilClothes.js';

const EVERY = [...BRANDS, ...MALL_TENANTS];
const HOURS = Array.from({ length: 24 }, (_, hour) => hour * 60 + 1);
const open = (brand: Brand): boolean => HOURS.some((minute) => brandOpenAt(brand, minute));

/** Everything it takes money for or lets somebody do: shelves, a menu, a service, cars, other counters. */
const offers = (brand: Brand): number =>
  brandShelfStock(brand).length +
  [brand.menu, brand.services, brand.vehicles, brand.tenants].reduce(
    (sum, list) => sum + (list?.length ?? 0),
    0,
  );

describe('no shop is open with nothing to sell', () => {
  it.each(EVERY.map((brand) => [brand.id, brand] as const))('%s', (_, brand) => {
    /* An old shop's stock is its venue's (`city/venues.test.ts`). */
    if (brand.venueId !== undefined) return;
    if (open(brand)) expect(offers(brand)).toBeGreaterThan(0);
    /* One that has shelves has enough on them to look at. */
    if (open(brand) && brand.shelves !== undefined && brand.menu === undefined)
      expect(brandShelfStock(brand).length).toBeGreaterThanOrEqual(5);
  });

  it('closes a shop for good with a few words, and never one with goods', () => {
    const shut = EVERY.filter((brand) => brand.shut !== undefined);
    expect(shut.map(({ id }) => id)).toEqual(['toe-room']);
    for (const brand of shut) {
      expect(open(brand)).toBe(false);
      expect(offers(brand)).toBe(0);
      expect(brand.shut?.split(' ').length).toBeLessThanOrEqual(12);
    }
  });

  it('fills them with things there are, fit to sell', () => {
    for (const id of [...SPORT_STAPLES, ...BAG_STAPLES, ...MIRROR_STAPLES, ...GLINT_STAPLES]) {
      expect(catalogueItem(id), id).toBeDefined();
      expect(forSale(id), id).toBe(true);
    }
  });
});
