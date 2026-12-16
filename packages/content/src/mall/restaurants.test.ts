import { describe, expect, it } from 'vitest';
import { RESTAURANT_LOOKS, restaurantLook, type RestaurantLook } from './restaurants.js';
import { MALL_UNITS } from './units.js';
import { brandById } from '../brands/index.js';

/** The categories that seat or serve food and drink. */
const EATING = new Set([
  'coffee',
  'bakery',
  'burgers',
  'fine-dining',
  'food-court',
  'fried-chicken',
  'pizza',
  'noodles',
  'ice-cream',
  'bubble-tea',
  'juice-bar',
]);

const PARTS = ['table', 'counter', 'light', 'wall', 'floor', 'menu', 'tableware'] as const;

describe('every restaurant is its own place (founder, 16 December)', () => {
  it('gives every food unit in the mall its own look', () => {
    for (const unit of MALL_UNITS) {
      if (!EATING.has(unit.category) || unit.brandId === null) continue;
      expect(restaurantLook(unit.brandId), unit.id).toBeDefined();
    }
  });

  it('never shares a component between two restaurants', () => {
    for (const part of PARTS) {
      const used = RESTAURANT_LOOKS.map((look) => look[part]);
      expect(new Set(used).size, part).toBe(used.length);
    }
    const seats = RESTAURANT_LOOKS.flatMap((look) => look.seating);
    expect(new Set(seats).size).toBe(seats.length);
  });

  it('is never another restaurant re-coloured: no two share a seat colour and a wall colour', () => {
    const pairs = RESTAURANT_LOOKS.map(
      (l: RestaurantLook) => `${l.colours.seat}/${l.colours.wall}`,
    );
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('belongs to a real brand in the bible, one look each', () => {
    const ids = RESTAURANT_LOOKS.map((look) => look.brandId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(brandById(id), id).toBeDefined();
  });

  it('writes its own lines on its walls, short and never shared (founder: visible text)', () => {
    const words = (line: string): number => line.split(/\s+/).length;
    for (const look of RESTAURANT_LOOKS) {
      const { neon, notice, poster, art } = look.print;
      for (const line of [neon, notice, poster]) expect(words(line), line).toBeLessThanOrEqual(12);
      expect(art.length, look.brandId).toBeGreaterThanOrEqual(2);
    }
    for (const key of ['neon', 'notice', 'poster'] as const) {
      const lines = RESTAURANT_LOOKS.map((look) => look.print[key]);
      expect(new Set(lines).size, key).toBe(lines.length);
    }
  });
});
