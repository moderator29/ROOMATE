/**
 * Shop brands: where a raccoon buys the things a life needs.
 *
 * A shop keeps no item list. It declares shelves of the one catalogue, the
 * same way `city/venues.ts` does, so every line on every shelf is a thing a
 * save file already knows and the one purchase path already sells. What makes
 * two shops of the same category different is which end of a shelf they buy
 * from and what they do to the price: a supermarket a little under list, a
 * convenience store well over it, a boutique at the dear end only.
 *
 * Three places sell work rather than things (the barber, the laundromat, and
 * the pharmacy's consultation), and they carry service lines instead.
 */

import { at, service } from './build.js';
import type { Brand } from './types.js';
import { MIRROR_STAPLES, SPORT_STAPLES } from './untilClothes.js';

const AISLE = 'aisle-nine';
const SMALL = 'still-open';
const WELL = 'well-kept';
const FULLBAR = 'fullbar';
const LACEWAY = 'laceway';
const MIRROR = 'mirror-test';
const VELVET = 'velvet-hour';
const NEST = 'nestwell';
const PLUMB = 'plumb-line';
const DOGEAR = 'dog-ear-books';
const BLOOM = 'late-bloom';
const SHORTBACK = 'short-back';
const LINT = 'lint-trap';

export const SHOP_BRANDS: readonly Brand[] = [
  {
    id: AISLE,
    name: 'Aisle Nine',
    sector: 'shop',
    category: 'supermarket',
    tagline: 'Whatever it is, it is in aisle nine.',
    packaging: 'Orange carrier bags, the grid mark, long printed receipts.',
    interior: 'Wide numbered aisles, a fresh section, staffed tills and self-scan.',
    mark: {
      idea: 'Nine aisles from above as a three-by-three grid, one lit.',
      shapes: [
        { shape: 'rect', x: 8, y: 8, w: 24, h: 24, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 38, y: 8, w: 24, h: 24, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 68, y: 8, w: 24, h: 24, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 8, y: 38, w: 24, h: 24, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 38, y: 38, w: 24, h: 24, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 68, y: 38, w: 24, h: 24, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 8, y: 68, w: 24, h: 24, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 38, y: 68, w: 24, h: 24, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 68, y: 68, w: 24, h: 24, rx: 6, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#e86a33',
      secondary: '#24405a',
      accent: '#8bc34a',
      ink: '#24405a',
      paper: '#ffffff',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'totem',
      lettering: 'wide-geometric',
      letterCase: 'title',
      letters: 'paper',
      light: 'face-lit',
      finish: 'glass',
      front: 'Full-height glass, trolley bay, fruit stacked inside the doors.',
    },
    format: 'aisles-and-tills',
    district: 'tower-quay-plaza',
    hours: { opens: at(7), closes: at(22) },
    staff: [
      {
        id: 'cashier',
        title: 'Cashier',
        count: 3,
        duty: 'Scans, bags, asks about the loyalty card.',
      },
      {
        id: 'filler',
        title: 'Shelf filler',
        count: 2,
        duty: 'Faces the shelves, rotates the dates, flattens boxes.',
      },
      { id: 'deli', title: 'Deli counter', count: 1, duty: 'Slices, weighs, wraps, labels.' },
      {
        id: 'trolley',
        title: 'Trolley collector',
        count: 1,
        duty: 'Brings the trolleys in from the car park.',
      },
      {
        id: 'manager',
        title: 'Duty manager',
        count: 1,
        duty: 'Opens a till when the queue passes five.',
      },
    ],
    uniform: {
      pieces: ['polo', 'gilet', 'name-badge'],
      main: 'secondary',
      trim: 'primary',
      note: 'Navy polo, tangerine gilet, name badge.',
    },
    shelves: {
      rules: [
        { category: 'produce', depth: 22, end: 'spread' },
        { category: 'pantry', depth: 20, end: 'spread' },
        { category: 'readymade', depth: 14, end: 'spread' },
        { category: 'drink', depth: 12, end: 'spread' },
        { category: 'cleaning', depth: 10, end: 'cheap' },
        { category: 'beauty', depth: 8, end: 'cheap' },
      ],
      staples: ['fresh-milk', 'eggs-dozen', 'block-cheese', 'butter-block', 'cooking-oil'],
      priceMultiplier: 0.9,
    },
  },

  {
    id: SMALL,
    name: 'Still Open',
    sector: 'shop',
    category: 'convenience',
    tagline: 'Open when you finally remember.',
    packaging: 'Indigo bags, a moon stamp, receipts that curl.',
    interior: 'Bright tight aisles, a fridge wall, a hot food warmer.',
    mark: {
      idea: 'A crescent moon over a shop door with its light still on.',
      shapes: [
        { shape: 'circle', cx: 50, cy: 34, r: 24, fill: 'secondary' },
        { shape: 'circle', cx: 60, cy: 28, r: 21, fill: 'primary' },
        { shape: 'rect', x: 34, y: 58, w: 32, h: 38, rx: 3, fill: 'secondary' },
        { shape: 'rect', x: 40, y: 64, w: 20, h: 32, fill: 'primary' },
        { shape: 'circle', cx: 55, cy: 80, r: 2.5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#283593',
      secondary: '#ffd166',
      accent: '#ef476f',
      ink: '#1a1f4a',
      paper: '#fffdf5',
    },
    signage: {
      kind: 'lightbox',
      secondary: 'blade',
      lettering: 'rounded-heavy',
      letterCase: 'title',
      letters: 'secondary',
      light: 'backlit',
      finish: 'painted',
      front: 'Indigo lightbox, posters of this week’s deals, a lit fridge wall.',
    },
    format: 'aisles-and-tills',
    district: 'market-row',
    hours: { opens: at(0), closes: at(0) },
    staff: [
      {
        id: 'cashier',
        title: 'Night clerk',
        count: 1,
        duty: 'Serves, restocks, watches the door, never sleeps.',
      },
      {
        id: 'stocker',
        title: 'Stocker',
        count: 1,
        duty: 'Fills the fridges at three in the morning.',
      },
    ],
    uniform: {
      pieces: ['polo', 'lanyard'],
      main: 'primary',
      trim: 'secondary',
      note: 'Indigo polo, yellow lanyard.',
    },
    shelves: {
      rules: [
        { category: 'pantry', depth: 10, end: 'cheap' },
        { category: 'drink', depth: 10, end: 'cheap' },
        { category: 'readymade', depth: 8, end: 'cheap' },
        { category: 'cleaning', depth: 5, end: 'cheap' },
        { category: 'tech', depth: 4, end: 'cheap' },
      ],
      staples: ['fresh-milk'],
      priceMultiplier: 1.3,
    },
  },

  {
    id: WELL,
    name: 'Well Kept',
    sector: 'shop',
    category: 'pharmacy',
    tagline: 'Ask the pharmacist. Then ask again.',
    packaging: 'White paper bags with a leaf, sealed at the fold.',
    interior: 'Bright shelves, a quiet consultation corner, a counter with a screen.',
    mark: {
      idea: 'A leaf folded into a drop, one small dot for a dose.',
      shapes: [
        { shape: 'circle', cx: 46, cy: 60, r: 28, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [46, 10],
            [72, 50],
            [20, 50],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 44, y: 36, w: 4, h: 46, rx: 2, rotate: -20, fill: 'secondary' },
        { shape: 'circle', cx: 82, cy: 30, r: 7, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#2a9d8f',
      secondary: '#e9f5f2',
      accent: '#f4a261',
      ink: '#163c38',
      paper: '#ffffff',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'blade',
      lettering: 'monoline',
      letterCase: 'title',
      letters: 'paper',
      light: 'face-lit',
      finish: 'white-stone',
      front: 'Teal fascia, a leaf-drop blade sign, frosted consulting-room window.',
    },
    format: 'browse-and-till',
    district: 'market-row',
    hours: { opens: at(8), closes: at(21) },
    staff: [
      {
        id: 'pharmacist',
        title: 'Pharmacist',
        count: 1,
        duty: 'Answers questions, checks doses, signs things off.',
      },
      {
        id: 'assistant',
        title: 'Counter assistant',
        count: 2,
        duty: 'Finds it on the shelf, rings it through.',
      },
    ],
    uniform: {
      pieces: ['tunic', 'name-badge'],
      main: 'secondary',
      trim: 'primary',
      note: 'Pale tunic with teal piping; pharmacist adds a white coat.',
    },
    shelves: {
      rules: [
        { category: 'beauty', depth: 18, end: 'spread' },
        { category: 'cleaning', depth: 4, end: 'cheap' },
      ],
      staples: ['toothpaste-tube', 'sun-cream', 'face-wash'],
      priceMultiplier: 1.05,
    },
    services: [
      service(
        WELL,
        'advice',
        'Ask the pharmacist',
        0,
        5,
        'Five minutes, a straight answer, no charge.',
      ),
      service(
        WELL,
        'check',
        'Health check',
        25,
        15,
        'Pulse, pressure, a printed slip to frown at.',
      ),
    ],
  },

  {
    id: FULLBAR,
    name: 'Fullbar',
    sector: 'shop',
    category: 'electronics',
    tagline: 'Charged, connected, slightly overpriced.',
    packaging: 'Slim boxes, the signal-bar mark, a cable tie.',
    interior: 'Dark floor, lit demo tables, a repair bench at the back.',
    mark: {
      idea: 'Five rising signal bars, the last one full and lit.',
      shapes: [
        { shape: 'rect', x: 8, y: 70, w: 12, h: 20, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 26, y: 58, w: 12, h: 32, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 44, y: 44, w: 12, h: 46, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 62, y: 28, w: 12, h: 62, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 80, y: 10, w: 12, h: 80, rx: 3, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#111827',
      secondary: '#3ddc97',
      accent: '#5b8def',
      ink: '#111827',
      paper: '#f3f4f6',
    },
    signage: {
      kind: 'lightbox',
      lettering: 'wide-geometric',
      letterCase: 'lower',
      letters: 'secondary',
      light: 'backlit',
      finish: 'black-steel',
      front: 'Graphite glass, demo tables, a wall of screens all on.',
    },
    format: 'browse-and-till',
    district: 'tower-quay-plaza',
    hours: { opens: at(10), closes: at(21) },
    staff: [
      {
        id: 'advisor',
        title: 'Floor advisor',
        count: 2,
        duty: 'Demos the phones, explains the plans, slowly.',
      },
      {
        id: 'repair',
        title: 'Repair bench',
        count: 1,
        duty: 'Swaps screens and batteries while you wait.',
      },
      {
        id: 'till',
        title: 'Till',
        count: 1,
        duty: 'Takes payment, prints the receipt, bags the box.',
      },
    ],
    uniform: {
      pieces: ['tee', 'lanyard'],
      main: 'primary',
      trim: 'secondary',
      note: 'Graphite tee with a green bar at the hem.',
    },
    shelves: {
      rules: [{ category: 'tech', depth: 30, end: 'spread' }],
      priceMultiplier: 1.08,
    },
    services: [
      service(FULLBAR, 'screen', 'Screen repair', 90, 40, 'New glass. Same habits. Use a case.'),
      service(FULLBAR, 'battery', 'Battery swap', 60, 30, 'Lasts the whole day again. For now.'),
    ],
  },

  {
    id: LACEWAY,
    name: 'Laceway',
    sector: 'shop',
    category: 'sportswear',
    tagline: 'Fast shoes. Legs sold separately.',
    packaging: 'Shoeboxes in crossed-lace print, drawstring bags.',
    interior: 'A shoe wall, a strip of test track, benches to lace up.',
    mark: {
      idea: 'Two lace eyelets with a lace crossing between them.',
      shapes: [
        { shape: 'rect', x: 10, y: 10, w: 80, h: 80, rx: 14, fill: 'primary' },
        { shape: 'rect', x: 26, y: 46, w: 48, h: 8, rx: 4, rotate: 35, fill: 'accent' },
        { shape: 'rect', x: 26, y: 46, w: 48, h: 8, rx: 4, rotate: -35, fill: 'secondary' },
        { shape: 'ring', cx: 30, cy: 30, r: 8, width: 5, fill: 'paper' },
        { shape: 'ring', cx: 70, cy: 30, r: 8, width: 5, fill: 'paper' },
        { shape: 'ring', cx: 30, cy: 70, r: 8, width: 5, fill: 'paper' },
        { shape: 'ring', cx: 70, cy: 70, r: 8, width: 5, fill: 'paper' },
      ],
    },
    palette: {
      primary: '#1d3557',
      secondary: '#a8dadc',
      accent: '#f77f00',
      ink: '#0e1b2c',
      paper: '#f1faee',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'lightbox',
      lettering: 'condensed-caps',
      letterCase: 'upper',
      letters: 'paper',
      light: 'halo',
      finish: 'black-steel',
      front: 'Navy front, a lit shoe wall, a short running track floor.',
    },
    format: 'browse-and-till',
    district: 'tower-quay-plaza',
    hours: { opens: at(10), closes: at(21) },
    staff: [
      {
        id: 'fitter',
        title: 'Fitter',
        count: 2,
        duty: 'Measures, fetches sizes from the back, laces them up.',
      },
      {
        id: 'stockroom',
        title: 'Stockroom',
        count: 1,
        duty: 'Finds the other size. Always the other size.',
      },
      { id: 'till', title: 'Till', count: 1, duty: 'Rings it through, offers the bag.' },
    ],
    uniform: {
      pieces: ['tee', 'bomber', 'lanyard'],
      main: 'primary',
      trim: 'accent',
      note: 'Navy tee, track bomber with an orange zip.',
    },
    shelves: {
      rules: [
        { category: 'footwear', depth: 14, end: 'spread' },
        { category: 'clothing', depth: 10, end: 'spread' },
        { category: 'headwear', depth: 4, end: 'spread' },
      ],
      staples: ['track-top', 'hooded-top', ...SPORT_STAPLES],
      priceMultiplier: 1.1,
    },
  },

  {
    id: MIRROR,
    name: 'Mirror Test',
    sector: 'shop',
    category: 'fashion',
    tagline: 'Passes the mirror. Fails the budget.',
    packaging: 'Stiff black bags, rope handles, tissue folded twice.',
    interior: 'Polished floor, few rails, many mirrors, a quiet doorman.',
    mark: {
      idea: 'A tall arched mirror split down the middle into light and dark.',
      shapes: [
        { shape: 'rect', x: 26, y: 6, w: 48, h: 88, rx: 24, fill: 'secondary' },
        { shape: 'rect', x: 50, y: 6, w: 24, h: 88, fill: 'primary' },
        { shape: 'rect', x: 26, y: 70, w: 48, h: 24, fill: 'secondary' },
        { shape: 'rect', x: 50, y: 70, w: 24, h: 24, fill: 'primary' },
        { shape: 'rect', x: 22, y: 90, w: 56, h: 5, rx: 2.5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#f2e8df',
      secondary: '#1c1c1c',
      accent: '#c08497',
      ink: '#1c1c1c',
      paper: '#ffffff',
    },
    signage: {
      kind: 'fascia-letters',
      lettering: 'high-contrast-serif',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'spot-lit',
      finish: 'dark-stone',
      front: 'Stone front, deep window with posed mannequins, fitting-room arch.',
    },
    format: 'browse-and-till',
    district: 'tower-quay-plaza',
    hours: { opens: at(10), closes: at(21) },
    staff: [
      {
        id: 'stylist',
        title: 'Stylist',
        count: 2,
        duty: 'Pulls sizes, says it suits you, sometimes means it.',
      },
      {
        id: 'fitting',
        title: 'Fitting rooms',
        count: 1,
        duty: 'Counts items in and out, hangs the rejects.',
      },
      { id: 'till', title: 'Till', count: 1, duty: 'Removes the tags, folds in tissue.' },
    ],
    uniform: {
      pieces: ['shirt', 'blazer', 'name-badge'],
      main: 'secondary',
      trim: 'accent',
      note: 'Black shirt and blazer, rose pin badge.',
    },
    shelves: {
      rules: [
        { category: 'clothing', depth: 20, end: 'dear' },
        { category: 'accessory', depth: 10, end: 'dear' },
        { category: 'headwear', depth: 6, end: 'dear' },
      ],
      staples: MIRROR_STAPLES,
      priceMultiplier: 1.12,
    },
  },

  {
    id: VELVET,
    name: 'Velvet Hour',
    sector: 'shop',
    category: 'beauty',
    tagline: 'Look like you slept.',
    packaging: 'Plum pouches, a sand-timer seal, sample sachets.',
    interior: 'Make-up stations, ring lights, a soft sofa to wait on.',
    mark: {
      idea: 'An hourglass whose top bulb is a lipstick tip.',
      shapes: [
        { shape: 'rect', x: 26, y: 6, w: 48, h: 6, rx: 3, fill: 'secondary' },
        { shape: 'rect', x: 26, y: 88, w: 48, h: 6, rx: 3, fill: 'secondary' },
        {
          shape: 'polygon',
          points: [
            [30, 14],
            [70, 14],
            [50, 50],
          ],
          fill: 'accent',
        },
        {
          shape: 'polygon',
          points: [
            [50, 50],
            [70, 86],
            [30, 86],
          ],
          fill: 'primary',
        },
        {
          shape: 'polygon',
          points: [
            [38, 14],
            [62, 14],
            [62, 24],
            [38, 34],
          ],
          fill: 'primary',
        },
      ],
    },
    palette: {
      primary: '#5e2b4f',
      secondary: '#e8c7c8',
      accent: '#d4a373',
      ink: '#2e1527',
      paper: '#fff7f5',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'blade',
      lettering: 'high-contrast-serif',
      letterCase: 'title',
      letters: 'secondary',
      light: 'halo',
      finish: 'brass',
      front: 'Plum lacquer front, lit tester bars, mirrors with bulb surrounds.',
    },
    format: 'browse-and-till',
    district: 'tower-quay-plaza',
    hours: { opens: at(10), closes: at(21) },
    staff: [
      {
        id: 'artist',
        title: 'Make-up artist',
        count: 2,
        duty: 'Tries it on you, hands you the mirror.',
      },
      { id: 'till', title: 'Till', count: 1, duty: 'Wraps it, bags it, offers samples.' },
    ],
    uniform: {
      pieces: ['tunic', 'apron', 'name-badge'],
      main: 'ink',
      trim: 'accent',
      note: 'Deep plum tunic, brush belt apron.',
    },
    shelves: {
      rules: [{ category: 'beauty', depth: 20, end: 'dear' }],
      staples: ['perfume-bottle', 'make-up-kit'],
      priceMultiplier: 1.1,
    },
    services: [
      service(
        VELVET,
        'makeover',
        'Counter makeover',
        45,
        30,
        'Twenty minutes. A new face. Same raccoon.',
      ),
    ],
  },

  {
    id: NEST,
    name: 'Nestwell',
    sector: 'shop',
    category: 'home-furniture',
    tagline: 'Flat-packed. Fully argued over.',
    packaging: 'Flat-pack boxes with the nest mark, big blue bags.',
    interior: 'Room sets in a loop, a cafe, the warehouse at the end.',
    mark: {
      idea: 'A house outline whose walls are woven like a nest.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [50, 8],
            [92, 44],
            [8, 44],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 18, y: 48, w: 64, h: 10, rx: 5, fill: 'secondary' },
        { shape: 'rect', x: 18, y: 62, w: 64, h: 10, rx: 5, fill: 'primary' },
        { shape: 'rect', x: 18, y: 76, w: 64, h: 10, rx: 5, fill: 'secondary' },
        { shape: 'circle', cx: 50, cy: 32, r: 6, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#7c9473',
      secondary: '#e8dccb',
      accent: '#c56e4e',
      ink: '#2f3a2c',
      paper: '#fbf8f3',
    },
    signage: {
      kind: 'totem',
      secondary: 'fascia-letters',
      lettering: 'rounded-heavy',
      letterCase: 'lower',
      letters: 'paper',
      light: 'face-lit',
      finish: 'timber',
      front: 'Big-box sage cladding, room sets visible through the glass.',
    },
    format: 'showroom',
    district: 'ring-road',
    hours: { opens: at(10), closes: at(20) },
    staff: [
      {
        id: 'planner',
        title: 'Room planner',
        count: 2,
        duty: 'Measures your room in their head. Usually right.',
      },
      {
        id: 'warehouse',
        title: 'Warehouse',
        count: 2,
        duty: 'Pulls flat boxes from the high racks.',
      },
      { id: 'till', title: 'Till', count: 2, duty: 'Takes the order, books the van.' },
    ],
    uniform: {
      pieces: ['polo', 'gilet', 'name-badge'],
      main: 'primary',
      trim: 'accent',
      note: 'Sage polo, oat gilet with a tape measure pocket.',
    },
    shelves: {
      rules: [
        { category: 'furniture', depth: 18, end: 'spread' },
        { category: 'homeware', depth: 14, end: 'cheap' },
        { category: 'kitchen', depth: 12, end: 'cheap' },
        { category: 'bedding', depth: 8, end: 'spread' },
      ],
      priceMultiplier: 0.96,
    },
    services: [
      service(
        NEST,
        'delivery',
        'Van delivery',
        60,
        120,
        'To your door. Up the stairs costs nothing extra.',
      ),
    ],
  },

  {
    id: PLUMB,
    name: 'Plumb Line',
    sector: 'shop',
    category: 'hardware',
    tagline: 'Straight answers for crooked shelves.',
    packaging: 'Brown paper bags, the plumb mark, a key-cutting tag.',
    interior: 'Tall racking, a key-cutting bench, paint mixed to order.',
    mark: {
      idea: 'A plumb bob hanging dead true on its line.',
      shapes: [
        { shape: 'rect', x: 12, y: 4, w: 76, h: 12, rx: 6, fill: 'primary' },
        { shape: 'rect', x: 45, y: 12, w: 10, h: 36, fill: 'ink' },
        {
          shape: 'polygon',
          points: [
            [50, 40],
            [76, 60],
            [50, 97],
            [24, 60],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 34, y: 55, w: 32, h: 9, rx: 4.5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#4a5d6e',
      secondary: '#f2b134',
      accent: '#d1495b',
      ink: '#1c2630',
      paper: '#f5f5f0',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'totem',
      lettering: 'slab',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'face-lit',
      finish: 'painted',
      front: 'Steel-grey shed, timber stacked under a canopy, trade counter door.',
    },
    format: 'aisles-and-tills',
    district: 'ring-road',
    hours: { opens: at(7), closes: at(20) },
    staff: [
      {
        id: 'trade',
        title: 'Trade counter',
        count: 1,
        duty: 'Knows every screw by its size and thread.',
      },
      {
        id: 'cutter',
        title: 'Timber cutter',
        count: 1,
        duty: 'Cuts to length, sands the end, no charge.',
      },
      {
        id: 'aisle',
        title: 'Aisle help',
        count: 2,
        duty: 'Walks you to the thing, not just points.',
      },
      { id: 'till', title: 'Till', count: 1, duty: 'Rings it up, finds a box for it.' },
    ],
    uniform: {
      pieces: ['polo', 'apron', 'tool-belt'],
      main: 'primary',
      trim: 'secondary',
      note: 'Steel polo, amber canvas apron, measuring tape on the belt.',
    },
    shelves: {
      rules: [
        { category: 'tools', depth: 28, end: 'spread' },
        { category: 'cleaning', depth: 10, end: 'spread' },
        { category: 'tech', depth: 6, end: 'cheap' },
      ],
      priceMultiplier: 0.92,
    },
    services: [
      service(PLUMB, 'key-cut', 'Key cutting', 12, 10, 'Two copies. One gets lost by Friday.'),
    ],
  },

  {
    id: DOGEAR,
    name: 'Dog-Ear Books',
    sector: 'shop',
    category: 'bookshop',
    tagline: 'Read it here. Buy it anyway.',
    packaging: 'Paper bags with a folded corner, a free bookmark.',
    interior: 'Wooden shelves to the ceiling, armchairs, a ladder on a rail.',
    mark: {
      idea: 'A page with its top corner folded down, a ribbon below.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [18, 6],
            [64, 6],
            [82, 24],
            [82, 94],
            [18, 94],
          ],
          fill: 'secondary',
        },
        {
          shape: 'polygon',
          points: [
            [64, 6],
            [64, 24],
            [82, 24],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 28, y: 36, w: 40, h: 4, rx: 2, fill: 'primary' },
        { shape: 'rect', x: 28, y: 48, w: 44, h: 4, rx: 2, fill: 'primary' },
        { shape: 'rect', x: 28, y: 60, w: 34, h: 4, rx: 2, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [30, 70],
            [40, 70],
            [40, 98],
            [35, 92],
            [30, 98],
          ],
          fill: 'accent',
        },
      ],
    },
    palette: {
      primary: '#2b4162',
      secondary: '#f4e9d8',
      accent: '#c84c3c',
      ink: '#1a2638',
      paper: '#fffcf5',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'blade',
      lettering: 'high-contrast-serif',
      letterCase: 'title',
      letters: 'secondary',
      light: 'spot-lit',
      finish: 'timber',
      front: 'Ink-blue painted front, books stacked in the window, reading chair inside.',
    },
    format: 'browse-and-till',
    district: 'old-lanes',
    hours: { opens: at(9), closes: at(20) },
    staff: [
      {
        id: 'bookseller',
        title: 'Bookseller',
        count: 2,
        duty: 'Recommends three, shelves five, reads one secretly.',
      },
    ],
    uniform: {
      pieces: ['shirt', 'apron', 'name-badge'],
      main: 'secondary',
      trim: 'primary',
      note: 'Cream shirt, ink-blue apron with a pencil pocket.',
    },
    shelves: {
      rules: [
        { category: 'hobby', depth: 12, end: 'spread' },
        { category: 'stationery', depth: 10, end: 'spread' },
        { category: 'travel', depth: 4, end: 'cheap' },
      ],
      staples: ['paperback-novel', 'cookery-book', 'notebook-good', 'guide-book'],
      priceMultiplier: 1,
    },
  },

  {
    id: BLOOM,
    name: 'Late Bloom',
    sector: 'shop',
    category: 'florist',
    tagline: 'Flowers for when you forgot.',
    packaging: 'Brown paper wraps, a ribbon, a tag with the mark.',
    interior: 'Buckets on the floor, a work bench, a cold room behind.',
    mark: {
      idea: 'A five-petal flower open late, one bud still closed.',
      flat: { primary: 'ink', secondary: 'ink', accent: 'ground' },
      shapes: [
        { shape: 'rect', x: 48, y: 50, w: 4, h: 46, rx: 2, fill: 'primary' },
        { shape: 'circle', cx: 50, cy: 18, r: 12, fill: 'secondary' },
        { shape: 'circle', cx: 69, cy: 32, r: 12, fill: 'secondary' },
        { shape: 'circle', cx: 62, cy: 54, r: 12, fill: 'secondary' },
        { shape: 'circle', cx: 38, cy: 54, r: 12, fill: 'secondary' },
        { shape: 'circle', cx: 31, cy: 32, r: 12, fill: 'secondary' },
        { shape: 'circle', cx: 50, cy: 38, r: 8, fill: 'accent' },
        { shape: 'circle', cx: 70, cy: 78, r: 6, fill: 'accent' },
        { shape: 'rect', x: 52, y: 76, w: 16, h: 3, rx: 1.5, rotate: -20, fill: 'primary' },
      ],
    },
    palette: {
      primary: '#3e5641',
      secondary: '#f7d6e0',
      accent: '#e07a5f',
      ink: '#22302a',
      paper: '#fffbf7',
    },
    signage: {
      kind: 'awning-print',
      secondary: 'blade',
      lettering: 'hand-painted',
      letterCase: 'title',
      letters: 'paper',
      light: 'spot-lit',
      finish: 'painted',
      front: 'Green awning, buckets of flowers out on the pavement.',
    },
    format: 'browse-and-till',
    district: 'larkhill',
    hours: { opens: at(8), closes: at(19) },
    staff: [
      {
        id: 'florist',
        title: 'Florist',
        count: 1,
        duty: 'Wraps, ties, trims stems, writes the little card.',
      },
      {
        id: 'assistant',
        title: 'Assistant',
        count: 1,
        duty: 'Changes the water, sweeps petals, carries buckets.',
      },
    ],
    uniform: {
      pieces: ['smock', 'apron', 'gloves'],
      main: 'primary',
      trim: 'secondary',
      note: 'Moss smock, waxed apron, garden gloves in the pocket.',
    },
    shelves: {
      rules: [{ category: 'plants', depth: 14, end: 'spread' }],
      priceMultiplier: 1.04,
    },
    services: [
      service(BLOOM, 'bunch', 'Hand-tied bunch', 40, 10, 'Wrapped while you think of an excuse.'),
      service(BLOOM, 'apology', 'Big apology bunch', 95, 15, 'Large. For large mistakes.'),
    ],
  },

  {
    id: SHORTBACK,
    name: 'Short Back',
    sector: 'shop',
    category: 'barber',
    tagline: 'Short back. Long chat.',
    packaging: 'No bags. A card with the next date pencilled in.',
    interior: 'Three chairs, a mirror wall, a striped pole by the door.',
    mark: {
      idea: 'A comb whose teeth step down like a short back and sides.',
      shapes: [
        { shape: 'rect', x: 6, y: 14, w: 88, h: 22, rx: 8, fill: 'primary' },
        { shape: 'rect', x: 10, y: 32, w: 12, h: 54, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 27, y: 32, w: 12, h: 45, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 44, y: 32, w: 12, h: 36, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 61, y: 32, w: 12, h: 27, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 78, y: 32, w: 12, h: 18, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 6, y: 88, w: 88, h: 7, rx: 3.5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#1b263b',
      secondary: '#e0e1dd',
      accent: '#c9a227',
      ink: '#0d1321',
      paper: '#f8f8f5',
    },
    signage: {
      kind: 'blade',
      secondary: 'fascia-letters',
      lettering: 'condensed-caps',
      letterCase: 'upper',
      letters: 'accent',
      light: 'halo',
      finish: 'tile',
      front: 'Navy front, three chairs in a row facing big mirrors.',
    },
    format: 'chair-service',
    district: 'market-row',
    hours: { opens: at(9), closes: at(19) },
    staff: [
      { id: 'barber', title: 'Barber', count: 3, duty: 'Cuts, trims, talks, shows you the back.' },
    ],
    uniform: {
      pieces: ['tunic', 'apron'],
      main: 'primary',
      trim: 'accent',
      note: 'Navy tunic, leather-look apron with brass poppers.',
    },
    services: [
      service(SHORTBACK, 'trim', 'Tidy trim', 30, 20, 'Same look, but on purpose.'),
      service(SHORTBACK, 'full-cut', 'Full cut', 55, 40, 'A new raccoon in the mirror.'),
      service(
        SHORTBACK,
        'fur-tidy',
        'Cheek fur tidy',
        20,
        15,
        'The whiskers stay. The fluff goes.',
      ),
      service(
        SHORTBACK,
        'hot-towel',
        'Hot towel finish',
        15,
        10,
        'Steam, silence, a small life improvement.',
      ),
    ],
  },

  {
    id: LINT,
    name: 'The Lint Trap',
    sector: 'shop',
    category: 'laundromat',
    tagline: 'Clean clothes. One sock tax.',
    packaging: 'Blue laundry bags, a sock-shaped tag, folded and tied.',
    interior: 'Rows of machines, a folding table, plastic chairs, a card reader.',
    mark: {
      idea: 'A washing-machine porthole with one lone sock inside.',
      shapes: [
        { shape: 'rect', x: 10, y: 6, w: 80, h: 88, rx: 10, fill: 'primary' },
        { shape: 'rect', x: 18, y: 14, w: 64, h: 8, rx: 4, fill: 'ink' },
        { shape: 'ring', cx: 50, cy: 58, r: 28, width: 7, fill: 'secondary' },
        { shape: 'circle', cx: 50, cy: 58, r: 22, fill: 'paper' },
        { shape: 'rect', x: 40, y: 40, w: 13, h: 26, rx: 4, rotate: -15, fill: 'accent' },
        { shape: 'rect', x: 42, y: 60, w: 24, h: 12, rx: 6, rotate: -15, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#4ea8de',
      secondary: '#ffffff',
      accent: '#f4d35e',
      ink: '#1e3a5f',
      paper: '#f7fbff',
    },
    signage: {
      kind: 'lightbox',
      secondary: 'blade',
      lettering: 'rounded-heavy',
      letterCase: 'title',
      letters: 'ink',
      light: 'backlit',
      finish: 'tile',
      front: 'Glass front, a long row of portholes turning, folding table.',
    },
    format: 'self-service',
    district: 'market-row',
    hours: { opens: at(6), closes: at(23) },
    staff: [
      {
        id: 'attendant',
        title: 'Attendant',
        count: 1,
        duty: 'Changes coins, fixes the dryer that sticks, folds.',
      },
    ],
    uniform: {
      pieces: ['tee', 'apron'],
      main: 'primary',
      trim: 'accent',
      note: 'Sky tee, yellow apron, pegs clipped on the pocket.',
    },
    services: [
      service(LINT, 'wash', 'Wash load', 12, 35, 'Thirty-five minutes of watching it spin.'),
      service(LINT, 'dry', 'Dry load', 8, 25, 'Warm clothes, one sock short.'),
      service(
        LINT,
        'service-wash',
        'Wash and fold',
        40,
        90,
        'Drop it off. Pick it up folded. Magic.',
      ),
    ],
  },
];
