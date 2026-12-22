import { describe, expect, it } from 'vitest';
import {
  BRANDS,
  VENUES,
  bareLine,
  brandShelfStock,
  forSale,
  hasArt,
  sellableWithoutArt,
  stockedShelves,
  venueStock,
} from '@roomate/content';
import { isOpenAt } from './venue.js';

const MINUTES = Array.from({ length: 48 }, (_, half) => half * 30);
const words = (line: string): number => line.trim().split(/\s+/).length;

describe('no counter opens on nothing', () => {
  it.each(VENUES.map((venue) => [venue.id, venue] as const))(
    '%s has goods, and a tab only for a shelf with some, at every hour it is open',
    (_, venue) => {
      const open = MINUTES.filter((minute) => isOpenAt(venue, minute));
      expect(open.length).toBeGreaterThan(0);
      const shelves = stockedShelves(venue);
      const stock = venueStock(venue);
      /* The dealer's cars are his own page (`commerce`). */
      if (venue.kind === 'dealer') return;
      expect(stock.length).toBeGreaterThan(5);
      expect(shelves.length).toBeGreaterThan(0);
      for (const shelf of shelves)
        expect(
          stock.some((item) => item.category === shelf),
          shelf,
        ).toBe(true);
    },
  );

  it('says why a shelf is empty in one short line, and nothing when none is', () => {
    for (const venue of VENUES) {
      const line = bareLine(venue);
      const all = venue.shelves.every(({ category }) =>
        venueStock(venue).some((item) => item.category === category),
      );
      if (all) expect(line, venue.id).toBeNull();
      else expect(words(line ?? ''), venue.id).toBeLessThanOrEqual(12);
      if (!all) expect(line, venue.id).toBeTruthy();
    }
  });

  it('sells tools at the hardware stall, and cloth where no garment is passed for sale', () => {
    const sold = (id: string): readonly string[] => {
      const venue = VENUES.find((one) => one.id === id);
      return venue === undefined ? [] : venueStock(venue).map((item) => item.id);
    };
    expect(sold('hardware-stall')).toContain('claw-hammer');
    expect(sold('clothing-stall')).toContain('sewing-machine');
  });

  it('puts nothing on any shelf in the city without a picture of it, but food', () => {
    for (const item of [
      ...VENUES.flatMap((venue) => venueStock(venue)),
      ...BRANDS.flatMap((brand) => brandShelfStock(brand)),
    ]) {
      expect(forSale(item.id), item.id).toBe(true);
      expect(hasArt(item.id) || sellableWithoutArt(item.id), item.id).toBe(true);
    }
  });
});
