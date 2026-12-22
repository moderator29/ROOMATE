import { describe, expect, it } from 'vitest';
import { buyable } from '../buyables.js';
import { forSale } from '../missingWearables.js';
import { CATALOGUE, catalogueItem } from '../catalogue/index.js';
import { KEEPERS } from '../city/keepers.js';
import { DEEP_END_PLACE, FORKYARD_PLACE, KEYTURN_PLACE, SEED_PLACES } from '../city/places.js';
import { venueById, VENUES } from '../city/venues.js';
import { NIGHT_VENUES } from '../nightlife/index.js';
import { SHOP_ITEMS } from '../shop.js';
import { VEHICLE_KINDS } from '../transit/vehicles.js';
import {
  BRANDS,
  BrandSchema,
  NEW_BRANDS,
  brandById,
  brandForVenue,
  brandMenuLine,
  brandServiceLine,
  brandShelfStock,
  brandsIn,
  markSvg,
  type BrandCategory,
  type PaletteSlot,
} from './index.js';

/** The founder's list, as `docs/BUILD-FLOW.md` writes it for Lane 11. */
const REQUIRED: readonly BrandCategory[] = [
  'fried-chicken',
  'burgers',
  'pizza',
  'coffee',
  'bakery',
  'noodles',
  'grill-house',
  'ice-cream',
  'bubble-tea',
  'juice-bar',
  'food-court',
  'supermarket',
  'convenience',
  'pharmacy',
  'electronics',
  'sportswear',
  'fashion',
  'beauty',
  'home-furniture',
  'hardware',
  'bookshop',
  'florist',
  'barber',
  'laundromat',
  'cinema',
  'club',
  'bar',
  'gym',
  'arcade',
  'bank',
  'fuel',
  'car-dealer',
  'shoes',
  'kiosk',
  'hotel',
];

/** The late-night brief: a second name in each of the big categories. */
const CONTESTED: readonly BrandCategory[] = [
  'fried-chicken',
  'burgers',
  'coffee',
  'supermarket',
  'convenience',
  'fashion',
  'hardware',
  'home-furniture',
  'car-dealer',
];

const SHELF_CATEGORIES = new Set<string>(CATALOGUE.map((item) => item.category));

/** Names players already know, from the lexicon and the district cards. */
const ESTABLISHED = [
  'Riverside',
  'Market Row',
  'Lampside',
  'The Green',
  'Saltmere',
  'Larkhill',
  'The Old Lanes',
  'Hillcrest',
  'Tower Quay',
  'Fairlight Square',
  'Number 14',
  'The Mend',
  'The Long Night',
  'The Tin Lantern',
  'The Watchhouse',
  'Ringtail Academy',
  'Whitepine',
  'The Jar',
  'The Stash',
  'The Trail',
  'The Den',
  'Lights Out',
  'Mileposts',
];

/** WCAG relative luminance of a `#rrggbb`. */
function luminance(hex: string): number {
  const channel = (offset: number): number => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe('the brand bible', () => {
  it('has at least thirty brands of our own, beside the Row’s shops', () => {
    expect(NEW_BRANDS.length).toBeGreaterThanOrEqual(30);
    expect(BRANDS.length).toBe(NEW_BRANDS.length + 7);
  });

  it('covers every category the founder listed', () => {
    for (const category of REQUIRED) {
      expect(
        NEW_BRANDS.some((brand) => brand.category === category),
        `no new brand for ${category}`,
      ).toBe(true);
      expect(brandsIn(category).length).toBeGreaterThan(0);
    }
  });

  it('gives the big categories at least two competing names', () => {
    for (const category of CONTESTED) {
      expect(brandsIn(category).length, `only one ${category}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('passes the schema: word limits, whole Coins, real colours, marks in the box', () => {
    for (const brand of BRANDS) {
      const parsed = BrandSchema.safeParse(brand);
      expect(parsed.success, `${brand.id}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);
    }
  });

  it('gives every brand its own id, name, tagline and mark', () => {
    const unique = (values: readonly string[]): boolean => new Set(values).size === values.length;
    expect(unique(BRANDS.map((brand) => brand.id))).toBe(true);
    expect(unique(BRANDS.map((brand) => brand.name.toLowerCase()))).toBe(true);
    expect(unique(BRANDS.map((brand) => brand.tagline))).toBe(true);
    expect(unique(BRANDS.map((brand) => JSON.stringify(brand.mark.shapes)))).toBe(true);
    expect(unique(BRANDS.map((brand) => JSON.stringify(brand.palette)))).toBe(true);
  });

  it('names nothing a player already knows as something else', () => {
    const OWN_PREMISES = new Set([FORKYARD_PLACE, KEYTURN_PLACE, DEEP_END_PLACE]);
    const taken = new Set(
      [
        ...ESTABLISHED,
        /* A brand's own premises carry its name: the same identity, not a clash. */
        ...SEED_PLACES.filter((place) => !OWN_PREMISES.has(place.id)).map((place) => place.name),
        ...VENUES.map((venue) => venue.name),
        ...Object.values(KEEPERS).map((keeper) => keeper.name),
        ...SHOP_ITEMS.map((entry) => entry.name),
        ...CATALOGUE.map((entry) => entry.name),
      ].map((name) => name.toLowerCase()),
    );
    for (const brand of NEW_BRANDS) {
      expect(taken.has(brand.name.toLowerCase()), `${brand.name} is already a name`).toBe(false);
    }
  });

  it('holds every one of Lane 13’s venues equal to its bible entry: one identity, not two', () => {
    for (const venue of NIGHT_VENUES) {
      const brand = brandById(venue.brandId ?? venue.id);
      if (brand === undefined) throw new Error(`${venue.id} is not in the bible`);
      expect(brand.id).toBe(venue.id);
      expect(venue.name).toBe(brand.name);
      expect(venue.tagline).toBe(brand.tagline);
      expect(venue.palette).toEqual(brand.palette);
      expect(venue.mark.shapes).toEqual(brand.mark.shapes);
      expect(venue.hours.opens).toBe(brand.hours.opens);
      expect(venue.hours.closes).toBe(brand.hours.closes);
      expect(venue.sign.letters).toBe(brand.signage.letters);
      expect(venue.sign.lettering).toBe(brand.signage.lettering);
      const lines = (menu: readonly { id: string; priceMinor: number }[]): string[] =>
        menu.map((line) => `${line.id}:${line.priceMinor}`).sort();
      expect(lines(venue.menu)).toEqual(lines(brand.menu ?? []));
      const door = brandServiceLine(`${brand.id}-entry`);
      expect(door?.line.priceMinor ?? 0).toBe(venue.entry.doorMinor);
      const booking = brandServiceLine(`${brand.id}-booking`);
      expect(booking?.line.priceMinor).toBe(venue.entry.bookingMinor);
    }
  });

  it('frames the fronts in many materials, so a row of glass is never one shop repeated', () => {
    const counts = new Map<string, number>();
    for (const brand of BRANDS) {
      counts.set(brand.signage.finish, (counts.get(brand.signage.finish) ?? 0) + 1);
    }
    expect(counts.size).toBeGreaterThanOrEqual(8);
    for (const [finish, count] of counts) {
      expect(count, finish).toBeLessThanOrEqual(Math.ceil(BRANDS.length / 4));
    }
  });

  it('keeps every sign readable: letters against the face at 3:1 or better', () => {
    for (const brand of BRANDS) {
      const face: PaletteSlot = brand.signage.letters === 'primary' ? 'secondary' : 'primary';
      const ratio = contrast(brand.palette[brand.signage.letters], brand.palette[face]);
      expect(ratio, `${brand.name} sign contrast ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('dresses nobody in shoes: the cast is barefoot by default', () => {
    for (const brand of BRANDS) {
      for (const piece of brand.uniform.pieces) {
        expect(piece).not.toMatch(/shoe|boot|trainer|sandal|sock|clog/u);
      }
      expect(brand.uniform.note).not.toMatch(/\b(shoes?|boots?|trainers?|sandals?)\b/iu);
    }
  });

  it('staffs every place, with somebody at the till or the door', () => {
    for (const brand of BRANDS) {
      const people = brand.staff.reduce((sum, role) => sum + role.count, 0);
      expect(people, brand.id).toBeGreaterThanOrEqual(1);
      expect(new Set(brand.staff.map((role) => role.id)).size).toBe(brand.staff.length);
    }
  });
});

describe('what the brands sell', () => {
  const lineIds = BRANDS.flatMap((brand) => [
    ...(brand.menu ?? []).map((line) => ({ brand, id: line.id })),
    ...(brand.services ?? []).map((line) => ({ brand, id: line.id })),
  ]);

  it('prefixes every line with its brand, and no two lines share an id', () => {
    for (const { brand, id } of lineIds) expect(id.startsWith(`${brand.id}-`), id).toBe(true);
    expect(new Set(lineIds.map((entry) => entry.id)).size).toBe(lineIds.length);
  });

  it('never reuses an id the catalogue or the corner shop already sells', () => {
    const shopIds = new Set(SHOP_ITEMS.map((entry) => entry.id));
    for (const { id } of lineIds) {
      expect(catalogueItem(id), id).toBeUndefined();
      expect(shopIds.has(id), id).toBe(false);
    }
  });

  it('sells every menu line through the one purchase path, at the board price', () => {
    for (const brand of BRANDS) {
      for (const line of brand.menu ?? []) {
        const thing = buyable(line.id);
        expect(thing, line.id).toBeDefined();
        expect(thing?.priceMinor).toBe(line.priceMinor);
        expect(thing?.consumable).toBe(true);
        expect(thing?.placeable).toBe(false);
        expect(brandMenuLine(line.id)?.brand.id).toBe(brand.id);
      }
      for (const line of brand.services ?? []) {
        expect(brandServiceLine(line.id)?.brand.id).toBe(brand.id);
      }
    }
  });

  it('makes every combo a real saving on the same lines bought one at a time', () => {
    for (const brand of BRANDS) {
      for (const line of (brand.menu ?? []).filter((entry) => entry.kind === 'combo')) {
        const parts = line.contains ?? [];
        expect(parts.length, line.id).toBeGreaterThanOrEqual(2);
        const sum = parts.reduce((total, id) => {
          const part = brandMenuLine(id);
          expect(part?.brand.id, `${line.id} names ${id}`).toBe(brand.id);
          expect(part?.line.kind).not.toBe('combo');
          return total + (part?.line.priceMinor ?? 0);
        }, 0);
        expect(line.priceMinor, line.id).toBeLessThan(sum);
      }
    }
  });

  it('prices food the way the rest of the economy does', () => {
    for (const brand of BRANDS.filter((entry) => entry.sector === 'food')) {
      for (const line of brand.menu ?? []) {
        // A hundred Coins is a few days of chores; only the tasting room goes past it.
        if (brand.category !== 'fine-dining')
          expect(line.priceMinor, line.id).toBeLessThanOrEqual(13_000);
        if (line.kind === 'drink' && brand.category !== 'fine-dining') {
          expect(line.priceMinor, line.id).toBeLessThanOrEqual(2_000);
        }
      }
    }
  });

  it('stocks shops only from the one catalogue, and every shelf has something on it', () => {
    for (const brand of BRANDS) {
      if (brand.shelves === undefined) continue;
      for (const rule of brand.shelves.rules) {
        expect(SHELF_CATEGORIES.has(rule.category), rule.category).toBe(true);
      }
      for (const id of brand.shelves.staples ?? []) {
        expect(catalogueItem(id), `${brand.id} staple ${id}`).toBeDefined();
      }
      const stock = brandShelfStock(brand);
      /* A clothes shop has a bare rail until clothes are fitted (`WORN_MODELS`). */
      expect(
        stock.every((item) => forSale(item.id)),
        brand.id,
      ).toBe(true);
      expect(new Set(stock.map((item) => item.id)).size).toBe(stock.length);
      for (const item of stock) expect(buyable(item.id), item.id).toBeDefined();
    }
  });

  it('puts only real, saleable vehicles on a dealer floor', () => {
    for (const brand of BRANDS.filter((entry) => entry.vehicles !== undefined)) {
      for (const id of brand.vehicles ?? []) {
        const kind = VEHICLE_KINDS.find((entry) => entry.id === id);
        expect(kind, id).toBeDefined();
        expect(kind?.priceMinor ?? 0).toBeGreaterThan(0);
      }
    }
  });

  it('fills the food court with food brands that stand in the same plaza', () => {
    const court = brandsIn('food-court')[0];
    expect(court).toBeDefined();
    for (const id of court?.tenants ?? []) {
      const tenant = brandById(id);
      expect(tenant?.sector, id).toBe('food');
      expect(tenant?.district === court?.district || tenant?.district === 'tower-quay').toBe(true);
    }
  });
});

describe('the Row’s own shops on the standard', () => {
  it('ties each one to the venue it already trades as, with the venue’s hours', () => {
    const independents = BRANDS.filter((brand) => brand.venueId !== undefined);
    expect(independents.length).toBe(7);
    for (const brand of independents) {
      const venue = venueById(brand.venueId ?? '');
      expect(venue, brand.id).toBeDefined();
      expect(brand.hours).toEqual(venue?.hours);
      expect(brandForVenue(venue?.id ?? '')?.id).toBe(brand.id);
    }
  });

  it('keeps every established name exactly as players know it', () => {
    for (const name of [
      'The Late Shelf',
      'The Green Crate',
      'Second Thread',
      'Nail and Bucket',
      'Market Hall',
      'The Long Room',
      'The Short Lease',
    ]) {
      expect(
        BRANDS.some((brand) => brand.name === name),
        name,
      ).toBe(true);
    }
  });
});

describe('marks', () => {
  it('draw as a standalone SVG of exactly their own shapes', () => {
    for (const brand of BRANDS) {
      const svg = markSvg(brand, { background: true });
      expect(svg.startsWith('<svg')).toBe(true);
      const drawn = svg.match(/<(circle|rect|polygon)\b/gu) ?? [];
      // One background rect, then one element per shape.
      expect(drawn.length, brand.id).toBe(brand.mark.shapes.length + 1);
      expect(svg).not.toMatch(/NaN|undefined/u);
    }
  });

  it('carry no lettering: a mark is shapes, never a typed word', () => {
    for (const brand of BRANDS) expect(markSvg(brand)).not.toMatch(/<text\b/u);
  });
});

/** Hue in degrees, saturation and lightness, 0 to 1, of a `#rrggbb`. */
function hsl(hex: string): readonly [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return [(h * 60 + 360) % 360, s, l];
}

describe('the interface keeps its own colours', () => {
  /*
   * Charcoal and gold together is the game's own pairing: the night chrome
   * and the one gold action. A brand wearing it reads as the menu, not as a
   * shop (Lane 25, 14 December). Ink and paper are outline and ground, so
   * the rule reads the face colours a front is known by.
   */
  it('lets no brand pair a charcoal face with gold', () => {
    for (const brand of BRANDS) {
      const { primary, secondary, accent } = brand.palette;
      const charcoal = [primary, secondary].some((colour) => {
        const [, s, l] = hsl(colour);
        return l < 0.3 && s < 0.25;
      });
      const gold = [primary, secondary, accent].some((colour) => {
        const [h, s, l] = hsl(colour);
        return h >= 36 && h <= 54 && s > 0.55 && l > 0.4 && l < 0.75;
      });
      expect(charcoal && gold, `${brand.id} wears the interface's charcoal and gold`).toBe(false);
    }
  });
});

describe('venues read the bible', () => {
  it('takes every venue name, line and opening hours from its brand', () => {
    for (const venue of VENUES) {
      const brand = BRANDS.find((entry) => entry.id === venue.brandId);
      expect(brand, venue.id).toBeDefined();
      expect(brand?.venueId, venue.id).toBe(venue.id);
      expect(venue.name).toBe(brand?.name);
      expect(venue.line).toBe(brand?.tagline);
      expect(venue.hours).toEqual(brand?.hours);
    }
  });
});
