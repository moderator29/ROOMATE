import { describe, expect, it } from 'vitest';
import { SHOP_BRANDS, SHOP_PALETTES } from './shopBrands.js';

/**
 * The words a sign may carry, spelled independently of the content file:
 * a typo there fails here.
 */
const DICTIONARY = new Set(
  `maple copper harbour juniper saffron linden willow amber cobalt velvet sunday orchard
   pebble marble meadow honey clover lantern indigo hazel coral fable tulip bramble summit
   paper silver olive basil cedar ember kettle poppy golden thistle bakery books shoes
   fitness salon coffee laundry mobile kitchen florist optics deli pharmacy noodles tailors
   studio market records toys pantry barbers gallery outfitters`.split(/\s+/),
);

describe('the street shops', () => {
  it('spells every word on every sign correctly', () => {
    for (const brand of SHOP_BRANDS) {
      for (const word of brand.name.split(' ')) {
        expect(DICTIONARY.has(word.toLowerCase()), word).toBe(true);
      }
    }
  });

  it('gives every shop its own name', () => {
    const names = SHOP_BRANDS.map((brand) => brand.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('keeps first words short enough to stack on a blade', () => {
    for (const brand of SHOP_BRANDS) expect(brand.first.length).toBeLessThanOrEqual(7);
  });

  it('never gives two neighbours in the pool the same colours or words', () => {
    for (let i = 1; i < SHOP_BRANDS.length; i += 1) {
      const a = SHOP_BRANDS[i - 1];
      const b = SHOP_BRANDS[i];
      expect(a?.palette).not.toBe(b?.palette);
      expect(a?.first).not.toBe(b?.first);
      expect(a?.trade).not.toBe(b?.trade);
    }
  });

  it('uses every palette', () => {
    const used = new Set(SHOP_BRANDS.map((brand) => brand.palette));
    expect(used.size).toBe(SHOP_PALETTES.length);
  });
});
