/**
 * The street's own shops: a seeded brand for every front (16 December, the
 * founder's follow-up: "branding each shop with its own branding, the
 * colours"). Each brand has a name, a mark, a palette and a typeface
 * style, carried on its fascia, blade and awning, so no two neighbours
 * look alike and nothing on the street is one teal.
 *
 * Every word in every name is a real English word, spelled out here once
 * and checked by `shopBrands.test.ts` against its own word list, so no
 * garbled text can reach a sign. All names are fictional and global.
 */

export type ShopTypeface = 'serif' | 'sans' | 'rounded' | 'condensed';
export type ShopMark = 'circle' | 'diamond' | 'square' | 'arch';

export interface ShopPalette {
  /** The fascia's ground. */
  readonly ground: string;
  /** The lettering. */
  readonly ink: string;
  /** The mark, the rule and the awning's second stripe. */
  readonly accent: string;
}

export interface ShopBrand {
  /** Two words, title case: the first is seven letters or fewer, so it stacks on a blade. */
  readonly name: string;
  readonly first: string;
  readonly trade: string;
  readonly palette: ShopPalette;
  readonly typeface: ShopTypeface;
  readonly mark: ShopMark;
}

/** First words: warm, plain, global, seven letters or fewer. */
export const SHOP_FIRST_WORDS = [
  'Maple',
  'Copper',
  'Harbour',
  'Juniper',
  'Saffron',
  'Linden',
  'Willow',
  'Amber',
  'Cobalt',
  'Velvet',
  'Sunday',
  'Orchard',
  'Pebble',
  'Marble',
  'Meadow',
  'Honey',
  'Clover',
  'Lantern',
  'Indigo',
  'Hazel',
  'Coral',
  'Fable',
  'Tulip',
  'Bramble',
  'Summit',
  'Paper',
  'Silver',
  'Olive',
  'Basil',
  'Cedar',
  'Ember',
  'Kettle',
  'Poppy',
  'Golden',
  'Thistle',
] as const;

/** What the shop is: the second word. */
export const SHOP_TRADE_WORDS = [
  'Bakery',
  'Books',
  'Shoes',
  'Fitness',
  'Salon',
  'Coffee',
  'Laundry',
  'Mobile',
  'Kitchen',
  'Florist',
  'Optics',
  'Deli',
  'Pharmacy',
  'Noodles',
  'Tailors',
  'Studio',
  'Market',
  'Records',
  'Toys',
  'Pantry',
  'Barbers',
  'Gallery',
  'Outfitters',
] as const;

/** Real shop palettes: deep grounds with cream lettering, pale grounds with dark, and one bright. */
export const SHOP_PALETTES: readonly ShopPalette[] = [
  { ground: '#1d3557', ink: '#f1faee', accent: '#e9c46a' },
  { ground: '#9b2226', ink: '#fff3e0', accent: '#ee9b00' },
  { ground: '#f4ede1', ink: '#2b2d42', accent: '#c1121f' },
  { ground: '#2a9d8f', ink: '#ffffff', accent: '#f4a261' },
  { ground: '#264027', ink: '#f6f1d1', accent: '#b5c99a' },
  { ground: '#ffb703', ink: '#1b1b1e', accent: '#fb8500' },
  { ground: '#3d0c45', ink: '#ffd6ff', accent: '#ff70a6' },
  { ground: '#ffffff', ink: '#0b4f6c', accent: '#01baef' },
  { ground: '#6b3e26', ink: '#ffe8c2', accent: '#e8a87c' },
  { ground: '#0f0f12', ink: '#f8f4e3', accent: '#d4af37' },
  { ground: '#e63946', ink: '#ffffff', accent: '#1d3557' },
  { ground: '#dde5b6', ink: '#3a5a40', accent: '#a98467' },
  { ground: '#023e8a', ink: '#caf0f8', accent: '#90e0ef' },
  { ground: '#f8c8dc', ink: '#5e2750', accent: '#d1495b' },
  { ground: '#3c3c3c', ink: '#ffcf56', accent: '#ffcf56' },
  { ground: '#e9edc9', ink: '#bc4749', accent: '#386641' },
];

const TYPEFACES: readonly ShopTypeface[] = ['serif', 'sans', 'rounded', 'condensed'];
const MARKS: readonly ShopMark[] = ['circle', 'diamond', 'square', 'arch'];

/** How many brands the street draws from: enough that a block never repeats one. */
export const SHOP_BRAND_COUNT = 48;

function at<T>(list: readonly T[], i: number): T {
  const value = list[((i % list.length) + list.length) % list.length];
  if (value === undefined) throw new Error('empty brand list');
  return value;
}

/**
 * The pool, built by stepping through the word lists at coprime strides so
 * every pair is new and neighbours in the pool share no word and no colour.
 */
export const SHOP_BRANDS: readonly ShopBrand[] = Array.from(
  { length: SHOP_BRAND_COUNT },
  (_, i) => {
    const first = at(SHOP_FIRST_WORDS, i * 8 + 3);
    const trade = at(SHOP_TRADE_WORDS, i * 5 + 1);
    return {
      name: `${first} ${trade}`,
      first,
      trade,
      palette: at(SHOP_PALETTES, i * 3 + (i >> 4)),
      typeface: at(TYPEFACES, i + (i >> 2)),
      mark: at(MARKS, i * 3 + 1),
    };
  },
);
