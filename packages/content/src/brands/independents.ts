/**
 * The Row's own shops, on the brand standard.
 *
 * These traded before the bible existed, and players already know them by
 * name: The Late Shelf, The Green Crate, Second Thread, Nail and Bucket,
 * Market Hall, The Long Room and The Short Lease. The master directive keeps
 * every established place name, so none is renamed. What they lacked was
 * everything else a brand has: a mark, a sign style, staff beyond the
 * keeper, a uniform. That is what these entries give them.
 *
 * Their stock and hours stay the venue's (`city/venues.ts`): an entry here
 * names its venue and reads the hours off it, so the sign on the door and
 * the rule at the till can never disagree. Colours start from each keeper's
 * own outfit, so the person behind the counter already wears the brand.
 */

import { venueById, type OpeningHours } from '../city/venues.js';
import type { Brand } from './types.js';

/** The venue's own hours. A missing venue is a test failure, not a guess. */
function hoursOf(venueId: string): OpeningHours {
  return venueById(venueId)?.hours ?? { opens: 0, closes: 0 };
}

export const INDEPENDENT_BRANDS: readonly Brand[] = [
  {
    id: 'the-late-shelf',
    venueId: 'corner-shop',
    name: 'The Late Shelf',
    sector: 'shop',
    category: 'convenience',
    tagline: 'Dearer than the market. Nearer than the market.',
    packaging: 'Thin carrier bags, receipts by hand when the till sulks.',
    interior: 'One narrow room, shelves to the ceiling, a counter by the door.',
    mark: {
      idea: 'One shelf on two brackets, a tin and a moon on it.',
      shapes: [
        { shape: 'rect', x: 8, y: 58, w: 84, h: 8, rx: 2, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [18, 66],
            [26, 66],
            [18, 82],
          ],
          fill: 'primary',
        },
        {
          shape: 'polygon',
          points: [
            [74, 66],
            [82, 66],
            [82, 82],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 24, y: 32, w: 20, h: 26, rx: 3, fill: 'secondary' },
        { shape: 'rect', x: 24, y: 40, w: 20, h: 6, fill: 'accent' },
        { shape: 'circle', cx: 66, cy: 40, r: 14, fill: 'secondary' },
        { shape: 'circle', cx: 72, cy: 35, r: 12, fill: 'paper' },
      ],
    },
    palette: {
      primary: '#4e6470',
      secondary: '#e0a53f',
      accent: '#c86f52',
      ink: '#26323a',
      paper: '#fbf6ec',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'blade',
      lettering: 'slab',
      letterCase: 'title',
      letters: 'paper',
      light: 'halo',
      finish: 'painted',
      front: 'Slate-blue fascia, newspaper rack, a lit window until eleven.',
    },
    format: 'browse-and-till',
    district: 'market-row',
    hours: hoursOf('corner-shop'),
    staff: [
      {
        id: 'keeper',
        title: 'Keeper (Mirek)',
        count: 1,
        duty: 'Serves, restocks, knows everyone’s late-night usual.',
      },
      {
        id: 'stocker',
        title: 'Stocker',
        count: 1,
        duty: 'Fills the fridge, faces the tins, takes the boxes out.',
      },
    ],
    uniform: {
      pieces: ['shirt', 'apron', 'name-badge'],
      main: 'primary',
      trim: 'secondary',
      note: 'Slate shirt, mustard apron.',
    },
  },

  {
    id: 'the-green-crate',
    venueId: 'grocer',
    name: 'The Green Crate',
    sector: 'shop',
    category: 'supermarket',
    tagline: 'Crates, shelves, and a grocer who never haggles.',
    packaging: 'Paper bags, produce loose in crates, a green stamp.',
    interior: 'Crates on trestles, a scale on the counter, low walls.',
    mark: {
      idea: 'A slatted crate seen end-on with one leaf rising from it.',
      shapes: [
        { shape: 'rect', x: 12, y: 46, w: 76, h: 46, rx: 4, fill: 'primary' },
        { shape: 'rect', x: 12, y: 58, w: 76, h: 4, fill: 'paper' },
        { shape: 'rect', x: 12, y: 72, w: 76, h: 4, fill: 'paper' },
        {
          shape: 'polygon',
          points: [
            [50, 44],
            [40, 22],
            [50, 6],
            [60, 22],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 49, y: 20, w: 2, h: 24, fill: 'primary' },
      ],
    },
    palette: {
      primary: '#3f7a63',
      secondary: '#8bbf6a',
      accent: '#e2d6c2',
      ink: '#24352e',
      paper: '#f9f6ee',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'awning-print',
      lettering: 'rounded-heavy',
      letterCase: 'title',
      letters: 'paper',
      light: 'spot-lit',
      finish: 'timber',
      front: 'Green awning, crates stacked out front under the window.',
    },
    format: 'browse-and-till',
    district: 'market-row',
    hours: hoursOf('grocer'),
    staff: [
      {
        id: 'keeper',
        title: 'Grocer (Orla)',
        count: 1,
        duty: 'Weighs, bags, never haggles, always remembers.',
      },
      {
        id: 'helper',
        title: 'Crate hand',
        count: 1,
        duty: 'Carries crates in at eight and out at night.',
      },
    ],
    uniform: {
      pieces: ['shirt', 'bib-apron'],
      main: 'accent',
      trim: 'primary',
      note: 'Oat shirt, green canvas bib apron.',
    },
  },

  {
    id: 'second-thread',
    venueId: 'clothing-stall',
    name: 'Second Thread',
    sector: 'shop',
    category: 'secondhand',
    tagline: 'Mornings only. Worn once by somebody, priced for you.',
    packaging: 'Paper bags and a price tag on a safety pin.',
    interior: 'Rails under an awning, a mirror on a post, folding tables.',
    mark: {
      idea: 'A two-hole button, sewn back on with one bright stitch.',
      shapes: [
        { shape: 'circle', cx: 50, cy: 50, r: 42, fill: 'primary' },
        { shape: 'ring', cx: 50, cy: 50, r: 33, width: 4, fill: 'accent' },
        { shape: 'circle', cx: 36, cy: 50, r: 7, fill: 'paper' },
        { shape: 'circle', cx: 64, cy: 50, r: 7, fill: 'paper' },
        { shape: 'rect', x: 34, y: 46, w: 32, h: 8, rx: 4, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#b8577f',
      secondary: '#e0a53f',
      accent: '#e4dccb',
      ink: '#3a2430',
      paper: '#fbf6f0',
    },
    signage: {
      kind: 'awning-print',
      lettering: 'hand-painted',
      letterCase: 'title',
      letters: 'paper',
      light: 'unlit',
      finish: 'timber',
      front: 'Stall awning, rails out front, a mirror on a nail.',
    },
    format: 'browse-and-till',
    district: 'market-row',
    hours: hoursOf('clothing-stall'),
    staff: [
      {
        id: 'keeper',
        title: 'Stallholder (Tam)',
        count: 1,
        duty: 'Sets up at eight, haggles a little, packs at one.',
      },
    ],
    uniform: {
      pieces: ['smock'],
      main: 'primary',
      trim: 'accent',
      note: 'Rose smock with pins in the collar.',
    },
  },

  {
    id: 'nail-and-bucket',
    venueId: 'hardware-stall',
    name: 'Nail and Bucket',
    sector: 'shop',
    category: 'hardware',
    tagline: 'Whatever broke this morning, it is on this stall.',
    packaging: 'Paper bags, nails by weight, a pencilled price.',
    interior: 'A stall of bins and hooks, tools hung on pegboard.',
    mark: {
      idea: 'A bucket with one nail standing up in it.',
      shapes: [
        { shape: 'rect', x: 47, y: 6, w: 6, h: 46, fill: 'ink' },
        { shape: 'rect', x: 40, y: 6, w: 20, h: 6, rx: 2, fill: 'ink' },
        {
          shape: 'polygon',
          points: [
            [18, 40],
            [82, 40],
            [74, 94],
            [26, 94],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 16, y: 36, w: 68, h: 8, rx: 4, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#e0a53f',
      secondary: '#5f6b63',
      accent: '#c86f52',
      ink: '#2b2a26',
      paper: '#f6f2e8',
    },
    signage: {
      kind: 'blade',
      lettering: 'stencil',
      letterCase: 'upper',
      letters: 'ink',
      light: 'unlit',
      finish: 'timber',
      front: 'Pegboard back wall, buckets of fixings on the front trestle.',
    },
    format: 'browse-and-till',
    district: 'market-row',
    hours: hoursOf('hardware-stall'),
    staff: [
      {
        id: 'keeper',
        title: 'Stallholder (Bruno)',
        count: 1,
        duty: 'Finds the part from your description. Usually.',
      },
    ],
    uniform: {
      pieces: ['apron', 'tool-belt'],
      main: 'primary',
      trim: 'secondary',
      note: 'Mustard canvas apron, tool belt with a pencil.',
    },
  },

  {
    id: 'market-hall',
    venueId: 'market-stalls',
    name: 'Market Hall',
    sector: 'shop',
    category: 'market',
    tagline: 'Cheapest food in the city. Bring your own bag.',
    packaging: 'Bring your own bag. Paper ones if you forgot.',
    interior: 'A hall of stalls, painted signs, crates, a cafe corner.',
    mark: {
      idea: 'Three stall awnings in a row under one roof line.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [6, 40],
            [50, 8],
            [94, 40],
          ],
          fill: 'ink',
        },
        {
          shape: 'polygon',
          points: [
            [10, 46],
            [36, 46],
            [32, 62],
            [14, 62],
          ],
          fill: 'primary',
        },
        {
          shape: 'polygon',
          points: [
            [37, 46],
            [63, 46],
            [59, 62],
            [41, 62],
          ],
          fill: 'secondary',
        },
        {
          shape: 'polygon',
          points: [
            [64, 46],
            [90, 46],
            [86, 62],
            [68, 62],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 10, y: 66, w: 80, h: 6, rx: 2, fill: 'ink' },
      ],
    },
    palette: {
      primary: '#c86f52',
      secondary: '#e4dccb',
      accent: '#6f9f8c',
      ink: '#3a2a22',
      paper: '#fbf5ea',
    },
    signage: {
      kind: 'fascia-letters',
      lettering: 'slab',
      letterCase: 'upper',
      letters: 'paper',
      light: 'spot-lit',
      finish: 'brick',
      front: 'Brick arch entrance, stall awnings visible down the hall.',
    },
    format: 'hall-of-counters',
    district: 'market-row',
    hours: hoursOf('market-stalls'),
    staff: [
      {
        id: 'keeper',
        title: 'Head trader (Pell)',
        count: 1,
        duty: 'Calls the prices, wins every haggle.',
      },
      {
        id: 'trader',
        title: 'Stall trader',
        count: 4,
        duty: 'Weighs, bags, shouts the deal of the hour.',
      },
      { id: 'porter', title: 'Porter', count: 1, duty: 'Wheels sacks in on a trolley at six.' },
    ],
    uniform: {
      pieces: ['apron', 'cap'],
      main: 'primary',
      trim: 'secondary',
      note: 'Terracotta aprons, each trader’s own cap.',
    },
  },

  {
    id: 'the-long-room',
    venueId: 'homeware-showroom',
    name: 'The Long Room',
    sector: 'shop',
    category: 'home-furniture',
    tagline: 'Sofas, lamps and pans, none of them cheap.',
    packaging: 'Wrapped in blankets, tied with string, delivered by van.',
    interior: 'One long room, lamps lit, sofas to sit on, pans hung.',
    mark: {
      idea: 'A long room in perspective, a lamp at the far end.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [6, 12],
            [94, 12],
            [62, 40],
            [38, 40],
          ],
          fill: 'secondary',
        },
        {
          shape: 'polygon',
          points: [
            [6, 88],
            [94, 88],
            [62, 60],
            [38, 60],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 38, y: 40, w: 24, h: 20, fill: 'paper' },
        { shape: 'circle', cx: 50, cy: 47, r: 4, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#8aa8c4',
      secondary: '#d9cdbc',
      accent: '#e0a53f',
      ink: '#2a3440',
      paper: '#fbf8f2',
    },
    signage: {
      kind: 'fascia-letters',
      lettering: 'high-contrast-serif',
      letterCase: 'title',
      letters: 'ink',
      light: 'halo',
      finish: 'dark-stone',
      front: 'Tall windows, a sofa and a lamp lit in each one.',
    },
    format: 'showroom',
    district: 'market-row',
    hours: hoursOf('homeware-showroom'),
    staff: [
      {
        id: 'keeper',
        title: 'Showroom keeper (Noor)',
        count: 1,
        duty: 'Lets you sit on everything, then quotes calmly.',
      },
      { id: 'mover', title: 'Mover', count: 1, duty: 'Carries the sofa out. Mentions the stairs.' },
    ],
    uniform: {
      pieces: ['shirt', 'waistcoat', 'name-badge'],
      main: 'primary',
      trim: 'secondary',
      note: 'Powder-blue shirt, oat waistcoat.',
    },
  },

  {
    id: 'the-short-lease',
    venueId: 'market-row-dealer',
    name: 'The Short Lease',
    sector: 'leisure',
    category: 'car-dealer',
    tagline: 'Wheels, from a bicycle up. Nothing here bites.',
    packaging: 'A paper tag on the handlebar, and the keys.',
    interior: 'Bikes in a row, scooters out front, cars in the yard.',
    mark: {
      idea: 'A short stretch of road ending in a key bow.',
      shapes: [
        { shape: 'rect', x: 6, y: 42, w: 62, h: 16, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 12, y: 49, w: 10, h: 2, fill: 'paper' },
        { shape: 'rect', x: 30, y: 49, w: 10, h: 2, fill: 'paper' },
        { shape: 'rect', x: 48, y: 49, w: 10, h: 2, fill: 'paper' },
        { shape: 'ring', cx: 78, cy: 50, r: 14, width: 7, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#4e6470',
      secondary: '#e0a53f',
      accent: '#d9cdbc',
      ink: '#222a30',
      paper: '#fafaf6',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'totem',
      lettering: 'condensed-caps',
      letterCase: 'upper',
      letters: 'paper',
      light: 'face-lit',
      finish: 'painted',
      front: 'Forecourt of bikes and scooters, small cars behind glass.',
    },
    format: 'showroom',
    district: 'market-row',
    hours: hoursOf('market-row-dealer'),
    staff: [
      {
        id: 'keeper',
        title: 'Dealer (Dace)',
        count: 1,
        duty: 'Hands you the keys and the speech about care.',
      },
      {
        id: 'mechanic',
        title: 'Mechanic',
        count: 1,
        duty: 'Pumps tyres, oils chains, checks the brakes.',
      },
    ],
    uniform: {
      pieces: ['polo', 'gilet'],
      main: 'primary',
      trim: 'secondary',
      note: 'Slate polo, mustard gilet.',
    },
    vehicles: ['bicycle', 'scooter', 'motorcycle', 'compact', 'hatchback'],
  },
];
