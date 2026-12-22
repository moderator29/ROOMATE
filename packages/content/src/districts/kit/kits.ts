/**
 * The district kits that are built. A new district is a new entry here, a
 * plan of its plots, and its hero places; nothing in the builder changes.
 */

import { DISTRICT_BUDGET, type DistrictKit } from './types.js';

/** Market Row: the warm brick high street outside Number 14. */
export const MARKET_ROW_KIT: DistrictKit = {
  id: 'market-row',
  name: 'Market Row',
  line: 'Shops below, flats above, stalls at the end.',
  identity:
    'A warm brick high street. Painted timber shopfronts under striped awnings, sash windows ' +
    'with stone sills above, cast lamp columns, and a hand-painted name over every door.',
  accent: '#c8643c',
  ground: { road: '#8f8c88', pavement: '#cfc8bb', kerb: '#b9b4aa', slab: 0.6 },
  styles: [
    {
      id: 'red-brick-walk-up',
      finish: 'brick',
      walls: ['#b5694d', '#a85f47', '#bd7355', '#9c5a48'],
      trims: ['#e6dccb', '#ded3c0'],
      frames: ['#f2ede3', '#2f3b3a', '#3d2f2a'],
      storey: 3.1,
      shopHeight: 3.6,
      bay: 2.6,
      window: 'sash',
      windowSize: { width: 1.15, height: 1.75 },
      reveal: 0.16,
      cornice: 0.36,
      roof: 'cornice',
      shopfront: 'traditional',
      balconies: 0.2,
      awnings: 0.8,
      awningColours: ['#a8402f', '#2f6b56', '#274f73', '#c58a2a', '#7c3046'],
      stringCourse: true,
      weight: 5,
    },
    {
      id: 'buff-brick-walk-up',
      finish: 'brick',
      walls: ['#c9a47a', '#c29a70', '#d1ae87'],
      trims: ['#efe7d8', '#8c4a36'],
      frames: ['#f2ede3', '#24403a'],
      storey: 3.1,
      shopHeight: 3.6,
      bay: 2.8,
      window: 'arched',
      windowSize: { width: 1.1, height: 1.8 },
      reveal: 0.18,
      cornice: 0.32,
      roof: 'cornice',
      shopfront: 'traditional',
      balconies: 0.15,
      awnings: 0.7,
      awningColours: ['#2f6b56', '#a8402f', '#33455e'],
      stringCourse: true,
      weight: 3,
    },
    {
      id: 'painted-render',
      finish: 'render',
      walls: ['#e7d9bf', '#dcc7a6', '#cfd8cc', '#e3c9b4', '#c9d3d6'],
      trims: ['#f4efe4', '#6f7f78'],
      frames: ['#f6f2ea', '#34474a'],
      storey: 3.1,
      shopHeight: 3.5,
      bay: 2.7,
      window: 'casement',
      windowSize: { width: 1.2, height: 1.55 },
      reveal: 0.14,
      cornice: 0.24,
      roof: 'parapet',
      shopfront: 'traditional',
      balconies: 0.35,
      awnings: 0.75,
      awningColours: ['#c58a2a', '#a8402f', '#2f6b56', '#274f73'],
      stringCourse: false,
      weight: 3,
    },
  ],
  furniture: {
    lampEvery: 25,
    treeEvery: 18,
    benchEvery: 40,
    binEvery: 30,
    bollardEvery: 0,
    planterEvery: 22,
    bikeHoopEvery: 45,
  },
  signage: {
    style: 'fascia',
    boards: [
      { ground: '#22413b', ink: '#f1e3c4' },
      { ground: '#8f2f28', ink: '#f6ead2' },
      { ground: '#20334f', ink: '#f0dfb4' },
      { ground: '#f0e6d2', ink: '#3a2a22' },
      { ground: '#3a2a22', ink: '#e9b85a' },
      { ground: '#5a2f44', ink: '#f3e4d0' },
    ],
  },
  trees: ['street-plane', 'avenue-lime'],
  light: {
    lamp: '#ffc98a',
    litShare: 0.62,
    rooms: ['#ffd9a0', '#ffc27a', '#ffe6bd', '#f7b86a'],
    shop: '#ffe2b0',
  },
  life: { per100m: 14, activities: ['walking', 'standing', 'queuing'] },
  budget: DISTRICT_BUDGET,
};

export const DISTRICT_KITS: readonly DistrictKit[] = [MARKET_ROW_KIT];

export function districtKit(id: string): DistrictKit | undefined {
  return DISTRICT_KITS.find((kit) => kit.id === id);
}

/**
 * Names for the shops a kit builds that no venue has claimed. Invented, and
 * of no country: a board is never left blank and never repeats on a street.
 */
export const KIT_SHOP_NAMES: Readonly<Record<string, readonly string[]>> = {
  'market-row': [
    'Penny Loaf',
    'Thimble and Twine',
    'The Copper Kettle',
    'Half Moon Books',
    'The Button Jar',
    'Fig and Flour',
    'Odd Sock Laundry',
    'Marigold',
    'Paper Lantern',
    'Tin Whistle Records',
    'Brine and Rye',
    'Little Anchor',
  ],
  'tower-quay': [
    'Quay House',
    'Tidewater Exchange',
    'The Plumb Line',
    'Harbour and Vane',
    'Ledger Coffee',
    'Slate and Sable',
    'Northlight Gallery',
    'The Gangway',
    'Halyard Rooms',
    'Cormorant Bank',
    'Lantern Wharf',
    'Meridian Court',
    'Saltglass',
    'The Long Lunch',
    'Plimsoll and Reed',
    'Fathom Books',
    'The Brass Bell',
    'Ropewalk Tailors',
    'Keel and Kettle',
    'Tallow Lane Papers',
    'Driftline',
    'The Counting Room',
    'Sextant Optical',
    'Bollard and Finch',
    'Greywater Florist',
    'Low Tide Records',
  ],
};
