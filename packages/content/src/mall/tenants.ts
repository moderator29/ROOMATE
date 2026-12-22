/**
 * Glasswharf's own specialist tenants: the small shops a mall has and a
 * high street does not. A toy shop, a phone shop, a jeweller and a sports
 * shop, each a real brand with its own mark, colours and sign, but kept to
 * the mall: they are not in the city's brand bible (`brands/`), whose every
 * category must have a branch in two districts. They sell display stock
 * only; the shop sheet shows their sign and their line.
 *
 * Original names, no real brands, no country, no currency (the neutrality
 * guard, `packages/world/src/neutrality.test.ts`, reads this file).
 */

import { at } from '../brands/build.js';
import { BRANDS, brandById } from '../brands/index.js';
import { GLINT_STAPLES, SPORT_STAPLES } from '../brands/untilClothes.js';
import type {
  Brand,
  BrandCategory,
  BrandPalette,
  MarkShape,
  SignageStyle,
} from '../brands/types.js';
import type { ShelfRule } from '../city/venues.js';

/** How a unit is fitted out, when it is not by its tenant's category. */
export type MallFitId =
  'supermarket' | 'toys' | 'phones' | 'jewellery' | 'sports' | 'books' | 'pharmacy' | 'fashion';

interface Specialist {
  readonly id: string;
  readonly name: string;
  readonly category: BrandCategory;
  readonly tagline: string;
  readonly interior: string;
  readonly packaging: string;
  readonly idea: string;
  readonly shapes: readonly MarkShape[];
  readonly palette: BrandPalette;
  readonly signage: SignageStyle;
  readonly staffTitle: string;
  readonly duty: string;
  readonly shelves: readonly ShelfRule[];
  readonly staples?: readonly string[];
}

function specialist(s: Specialist): Brand {
  return {
    id: s.id,
    name: s.name,
    sector: 'shop',
    category: s.category,
    tagline: s.tagline,
    packaging: s.packaging,
    interior: s.interior,
    mark: { idea: s.idea, shapes: s.shapes },
    palette: s.palette,
    signage: s.signage,
    format: 'browse-and-till',
    district: 'tower-quay-plaza',
    hours: { opens: at(10), closes: at(22) },
    staff: [{ id: 'assistant', title: s.staffTitle, count: 2, duty: s.duty }],
    uniform: {
      pieces: ['polo'],
      main: 'primary',
      trim: 'accent',
      note: `${s.name} polo, ${s.name} lanyard.`,
    },
    shelves: {
      rules: s.shelves,
      ...(s.staples === undefined ? {} : { staples: s.staples }),
      priceMultiplier: 1.1,
    },
  };
}

export const MALL_TENANTS: readonly Brand[] = [
  specialist({
    id: 'tumble-box',
    name: 'Tumble Box',
    category: 'kiosk',
    tagline: 'Fun, by the boxful.',
    interior: 'Low bright shelves, a play table, a train track on the floor.',
    packaging: 'Yellow bags with a tumbling box on the side.',
    idea: 'A box tipping over, its lid flying.',
    shapes: [
      { shape: 'rect', x: 18, y: 38, w: 50, h: 46, rx: 6, fill: 'primary' },
      {
        shape: 'polygon',
        points: [
          [30, 30],
          [76, 14],
          [82, 30],
          [36, 44],
        ],
        fill: 'accent',
      },
      { shape: 'circle', cx: 74, cy: 72, r: 12, fill: 'secondary' },
    ],
    palette: {
      primary: '#f2b134',
      secondary: '#e2483d',
      accent: '#2f8fd8',
      ink: '#2a2340',
      paper: '#fffaf0',
    },
    signage: {
      kind: 'fascia-letters',
      lettering: 'rounded-heavy',
      letterCase: 'title',
      letters: 'primary',
      light: 'face-lit',
      finish: 'painted',
      front: 'Bright yellow portal, a giant toy box in the window.',
    },
    staffTitle: 'Toy guide',
    duty: 'Demonstrates the spinning one. Again.',
    shelves: [
      { category: 'hobby', depth: 8, end: 'spread' },
      { category: 'stationery', depth: 4, end: 'cheap' },
    ],
  }),
  specialist({
    id: 'callbox',
    name: 'Callbox',
    category: 'electronics',
    tagline: 'Every phone, one counter.',
    interior: 'A lit phone wall, white tables, a repair bar at the back.',
    packaging: 'Slim white boxes, a teal sleeve.',
    idea: 'A speech bubble with three bars inside.',
    shapes: [
      { shape: 'circle', cx: 50, cy: 46, r: 38, fill: 'primary' },
      {
        shape: 'polygon',
        points: [
          [30, 74],
          [44, 80],
          [26, 92],
        ],
        fill: 'primary',
      },
      { shape: 'rect', x: 34, y: 50, w: 8, h: 14, rx: 2, fill: 'paper' },
      { shape: 'rect', x: 46, y: 42, w: 8, h: 22, rx: 2, fill: 'paper' },
      { shape: 'rect', x: 58, y: 34, w: 8, h: 30, rx: 2, fill: 'paper' },
    ],
    palette: {
      primary: '#17a3a0',
      secondary: '#1f2a36',
      accent: '#f4f6f6',
      ink: '#1f2a36',
      paper: '#ffffff',
    },
    signage: {
      kind: 'lightbox',
      lettering: 'monoline',
      letterCase: 'lower',
      letters: 'paper',
      light: 'backlit',
      finish: 'glass',
      front: 'All glass, a lit teal box sign, phones on plinths.',
    },
    staffTitle: 'Phone expert',
    duty: 'Moves your photos across. Says it will take a minute.',
    shelves: [{ category: 'tech', depth: 10, end: 'spread' }],
  }),
  specialist({
    id: 'glint-case',
    name: 'Glint Case',
    category: 'fashion',
    tagline: 'Small things that catch the light.',
    interior: 'Glass cases on dark plinths, soft spots, a velvet seat.',
    packaging: 'Small navy boxes, a gold band, tissue.',
    idea: 'A cut stone seen from above, one facet lit.',
    shapes: [
      {
        shape: 'polygon',
        points: [
          [50, 10],
          [86, 40],
          [50, 90],
          [14, 40],
        ],
        fill: 'primary',
      },
      {
        shape: 'polygon',
        points: [
          [50, 10],
          [66, 40],
          [50, 52],
          [34, 40],
        ],
        fill: 'accent',
      },
    ],
    palette: {
      primary: '#1d2b4f',
      secondary: '#c9a34e',
      accent: '#f1e2b5',
      ink: '#1d2b4f',
      paper: '#fbf7ee',
    },
    signage: {
      kind: 'fascia-letters',
      lettering: 'high-contrast-serif',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'halo',
      finish: 'brass',
      front: 'Brass portal, dark glass, one case lit in each window.',
    },
    staffTitle: 'Jeweller',
    duty: 'Polishes the glass you leaned on.',
    shelves: [{ category: 'accessory', depth: 8, end: 'dear' }],
    staples: GLINT_STAPLES,
  }),
  specialist({
    id: 'full-stretch',
    name: 'Full Stretch',
    category: 'sportswear',
    tagline: 'Kit for every game you start.',
    interior: 'Ball cages, a bike wall, racks of kit, a running strip.',
    packaging: 'Green drawstring bags.',
    idea: 'A runner mid-stride as three sweeping strokes.',
    shapes: [
      { shape: 'circle', cx: 62, cy: 22, r: 10, fill: 'primary' },
      {
        shape: 'polygon',
        points: [
          [20, 80],
          [56, 40],
          [68, 46],
          [34, 86],
        ],
        fill: 'primary',
      },
      {
        shape: 'polygon',
        points: [
          [48, 54],
          [82, 72],
          [78, 80],
          [42, 64],
        ],
        fill: 'accent',
      },
    ],
    palette: {
      primary: '#2f9e4f',
      secondary: '#16221a',
      accent: '#d7f25c',
      ink: '#16221a',
      paper: '#f5fbef',
    },
    signage: {
      kind: 'fascia-letters',
      lettering: 'condensed-caps',
      letterCase: 'upper',
      letters: 'primary',
      light: 'face-lit',
      finish: 'black-steel',
      front: 'Black steel portal, a bike hung in the window.',
    },
    staffTitle: 'Kit adviser',
    duty: 'Watches you jog on the spot in new shoes.',
    shelves: [
      { category: 'footwear', depth: 6, end: 'spread' },
      { category: 'clothing', depth: 6, end: 'spread' },
    ],
    staples: SPORT_STAPLES,
  }),
  specialist({
    id: 'sugar-twist',
    name: 'Sugar Twist',
    category: 'kiosk',
    tagline: 'Pick a bag. Fill it. Regret nothing.',
    interior: 'A round kiosk of clear sweet bins under a striped canopy.',
    packaging: 'Paper cones twisted shut, pink and white.',
    idea: 'A wrapped sweet, its two ends twisted.',
    shapes: [
      { shape: 'circle', cx: 50, cy: 50, r: 22, fill: 'primary' },
      {
        shape: 'polygon',
        points: [
          [28, 50],
          [8, 34],
          [8, 66],
        ],
        fill: 'accent',
      },
      {
        shape: 'polygon',
        points: [
          [72, 50],
          [92, 34],
          [92, 66],
        ],
        fill: 'accent',
      },
    ],
    palette: {
      primary: '#e8508f',
      secondary: '#fbe3ee',
      accent: '#7c3aa8',
      ink: '#3b1630',
      paper: '#fffafc',
    },
    signage: {
      kind: 'lightbox',
      lettering: 'rounded-heavy',
      letterCase: 'title',
      letters: 'paper',
      light: 'backlit',
      finish: 'painted',
      front: 'Pink canopy, clear bins, a scoop on a chain.',
    },
    staffTitle: 'Sweet seller',
    duty: 'Weighs it, adds one more, says it is free.',
    shelves: [{ category: 'pantry', depth: 6, end: 'cheap' }],
  }),
  specialist({
    id: 'case-closed',
    name: 'Case Closed',
    category: 'electronics',
    tagline: 'Drop it. We dare you.',
    interior: 'A stand of phone cases in rows, a screen-guard bench.',
    packaging: 'A clear sleeve with a black card.',
    idea: 'A phone in a thick case, corners bumped out.',
    shapes: [
      { shape: 'rect', x: 28, y: 10, w: 44, h: 80, rx: 12, fill: 'primary' },
      { shape: 'rect', x: 36, y: 20, w: 28, h: 56, rx: 4, fill: 'paper' },
      { shape: 'circle', cx: 50, cy: 82, r: 3, fill: 'accent' },
    ],
    palette: {
      primary: '#2b2d42',
      secondary: '#8d99ae',
      accent: '#ef6c35',
      ink: '#2b2d42',
      paper: '#edf2f4',
    },
    signage: {
      kind: 'lightbox',
      lettering: 'stencil',
      letterCase: 'upper',
      letters: 'accent',
      light: 'backlit',
      finish: 'black-steel',
      front: 'A black stand, cases in rows, an orange sign.',
    },
    staffTitle: 'Case fitter',
    duty: 'Fits the guard without one bubble. Mostly.',
    shelves: [{ category: 'tech', depth: 6, end: 'cheap' }],
  }),
];

/** Every brand with a unit in the mall, in the bible's order and then the mall's own. */
export function mallLetBrands(
  units: readonly { readonly brandId: string | null }[],
): readonly Brand[] {
  const ids = new Set(units.map((unit) => unit.brandId));
  return [...BRANDS, ...MALL_TENANTS].filter((brand) => ids.has(brand.id));
}

/** A tenant of the mall by id: the city bible's brands, then the mall's own. */
export function mallTenantById(id: string): Brand | undefined {
  return brandById(id) ?? MALL_TENANTS.find((brand) => brand.id === id);
}
