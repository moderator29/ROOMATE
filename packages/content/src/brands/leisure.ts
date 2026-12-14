/**
 * Leisure and service brands: where a raccoon spends an evening, a morning
 * at the gym, or the coins the bank is minding.
 *
 * Most of these sell time rather than things: a seat for a film, an hour on
 * a dance floor, a day pass. So most carry service lines, each with the sim
 * minutes it lasts. The cinema, the club and the bar also have a menu, and
 * the fuel station has a shop with shelves.
 *
 * The bank charges for nothing a bank should not. Putting coins by and
 * taking them out are free, as `docs/world/NAMING.md` describes the Stash;
 * what costs is what costs in life, like a replacement card.
 */

import { at, dish, service } from './build.js';
import type { Brand } from './types.js';

const QUIET = 'quiet-please';
const DEEP = 'deep-end';
const HALF = 'half-measures';
const SWEAT = 'sweat-equity';
const TILT = 'tilt-hall';
const COPPER = 'copperhold';
const LASTDROP = 'last-drop';
const KEYTURN = 'keyturn';

export const LEISURE_BRANDS: readonly Brand[] = [
  {
    id: QUIET,
    name: 'Quiet Please',
    sector: 'leisure',
    category: 'cinema',
    tagline: 'Phones off. Popcorn loud.',
    packaging: 'Striped popcorn tubs, paper tickets, cup holders.',
    interior: 'Carpeted foyer, a snack bar, screens up a ramp.',
    mark: {
      idea: 'Two curtains drawn back from a lit screen.',
      shapes: [
        { shape: 'rect', x: 4, y: 8, w: 92, h: 8, rx: 4, fill: 'secondary' },
        { shape: 'rect', x: 26, y: 26, w: 48, h: 40, rx: 3, fill: 'accent' },
        {
          shape: 'polygon',
          points: [
            [6, 16],
            [34, 16],
            [16, 92],
            [6, 92],
          ],
          fill: 'primary',
        },
        {
          shape: 'polygon',
          points: [
            [66, 16],
            [94, 16],
            [94, 92],
            [84, 92],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 30, y: 76, w: 40, h: 6, rx: 3, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#7b1e1e',
      secondary: '#f2cc8f',
      accent: '#f4f1de',
      ink: '#1f0a0a',
      paper: '#fff8ec',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'lightbox',
      lettering: 'wide-geometric',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'halo',
      finish: 'brass',
      front: 'Lit poster cases, a showtimes board, a red carpet strip.',
    },
    format: 'ticketed',
    district: 'tower-quay-plaza',
    hours: { opens: at(11), closes: at(0, 30) },
    staff: [
      {
        id: 'box-office',
        title: 'Box office',
        count: 1,
        duty: 'Sells the seats, points at the screen number.',
      },
      {
        id: 'concessions',
        title: 'Snack counter',
        count: 2,
        duty: 'Pops, scoops, pours, asks sweet or salty.',
      },
      {
        id: 'usher',
        title: 'Usher',
        count: 1,
        duty: 'Tears tickets, shushes, sweeps between showings.',
      },
      {
        id: 'projection',
        title: 'Projection',
        count: 1,
        duty: 'Starts the film, keeps it in focus.',
      },
    ],
    uniform: {
      pieces: ['shirt', 'waistcoat', 'bow-tie', 'name-badge'],
      main: 'primary',
      trim: 'secondary',
      note: 'Velvet-red waistcoat, gold bow tie, torch on the belt.',
    },
    services: [
      service(QUIET, 'ticket', 'Film ticket', 30, 120, 'Two hours, one seat, no talking.'),
      service(
        QUIET,
        'recliner',
        'Recliner seat',
        52,
        120,
        'Leans back. You will nap. Everyone does.',
      ),
    ],
    menu: [
      dish(QUIET, 'popcorn', 'Big popcorn', 'side', 16, 'Finished before the adverts end.'),
      dish(QUIET, 'nachos', 'Cheese crisps', 'side', 15, 'Loud to eat. Sorry, row F.'),
      dish(QUIET, 'fizz', 'Large fizz', 'drink', 11, 'A bucket with a straw.'),
      dish(
        QUIET,
        'sweets',
        'Pick-and-mix',
        'dessert',
        10,
        'Weighed. Always heavier than it feels.',
      ),
      dish(QUIET, 'film-snack', 'Film night pair', 'combo', 23, 'Big popcorn and a large fizz.', [
        'popcorn',
        'fizz',
      ]),
    ],
  },

  {
    id: DEEP,
    name: 'The Deep End',
    sector: 'leisure',
    category: 'club',
    tagline: 'Dance first. Regret at breakfast.',
    packaging: 'Wristbands and paper cups. Nothing leaves but the stamp.',
    interior: 'Black room, a lit floor, a booth up high, a long bar.',
    mark: {
      idea: 'Three steps going down into a pool, the water line lit.',
      shapes: [
        { shape: 'rect', x: 6, y: 6, w: 88, h: 88, rx: 10, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [14, 30],
            [38, 30],
            [38, 46],
            [56, 46],
            [56, 62],
            [74, 62],
            [74, 86],
            [14, 86],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 14, y: 70, w: 72, h: 5, rx: 2.5, fill: 'accent' },
        { shape: 'rect', x: 14, y: 80, w: 72, h: 3, rx: 1.5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#0b0f1a',
      secondary: '#00e5ff',
      accent: '#ff2e93',
      ink: '#0b0f1a',
      paper: '#f5f5f5',
    },
    signage: {
      kind: 'neon',
      secondary: 'blade',
      lettering: 'monoline',
      letterCase: 'lower',
      letters: 'secondary',
      light: 'neon',
      finish: 'black-steel',
      front: 'Arched warehouse door, rope line, a lit stair going down.',
    },
    format: 'door-and-bar',
    district: 'lampside',
    hours: { opens: at(22), closes: at(4) },
    staff: [
      { id: 'door', title: 'Door host', count: 2, duty: 'Checks the list, the card and the mood.' },
      { id: 'cloak', title: 'Cloakroom', count: 1, duty: 'Takes the coat, hands a numbered tag.' },
      {
        id: 'bar',
        title: 'Bar crew',
        count: 3,
        duty: 'Pours fast, shouts the price, takes the tap.',
      },
      {
        id: 'dj',
        title: 'Resident selector',
        count: 1,
        duty: 'Plays the records, reads the room.',
      },
      {
        id: 'floor',
        title: 'Floor security',
        count: 2,
        duty: 'Walks the floor, keeps everyone safe.',
      },
    ],
    uniform: {
      pieces: ['tee', 'bomber', 'headset'],
      main: 'primary',
      trim: 'secondary',
      note: 'Black tee and bomber, cyan piping, door crew on headsets.',
    },
    services: [
      service(DEEP, 'entry', 'Entry', 40, 240, 'In before midnight. Out whenever.'),
      service(DEEP, 'cloak', 'Cloakroom', 4, 0, 'A numbered tag. Do not lose it.'),
    ],
    menu: [
      dish(DEEP, 'cooler', 'Neon cooler', 'drink', 18, 'Glows a bit. Nobody asks why.'),
      dish(DEEP, 'house-pour', 'House pour', 'drink', 14, 'Whatever is on tap tonight.'),
      dish(DEEP, 'water', 'Bottle of water', 'drink', 5, 'The smartest order of the night.'),
    ],
  },

  {
    id: HALF,
    name: 'Half Measures',
    sector: 'leisure',
    category: 'bar',
    tagline: 'Full glasses. Half decisions.',
    packaging: 'Beer mats with the half-glass mark, paper napkins.',
    interior: 'Dark wood, a long bar, low lamps, a back room.',
    mark: {
      idea: 'A glass filled exactly halfway, drawn level.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [22, 8],
            [78, 8],
            [70, 92],
            [30, 92],
          ],
          fill: 'secondary',
        },
        {
          shape: 'polygon',
          points: [
            [28, 14],
            [72, 14],
            [65, 86],
            [35, 86],
          ],
          fill: 'primary',
        },
        {
          shape: 'polygon',
          points: [
            [25.5, 50],
            [74.5, 50],
            [70, 92],
            [30, 92],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 10, y: 48, w: 80, h: 3, rx: 1.5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#2f3e46',
      secondary: '#e9c46a',
      accent: '#84a98c',
      ink: '#1b2428',
      paper: '#f6f1e7',
    },
    signage: {
      kind: 'blade',
      secondary: 'fascia-letters',
      lettering: 'hand-painted',
      letterCase: 'title',
      letters: 'secondary',
      light: 'spot-lit',
      finish: 'timber',
      front: 'Slate front, standing tables outside, string lights in the tree.',
    },
    format: 'door-and-bar',
    district: 'lampside',
    hours: { opens: at(16), closes: at(1) },
    staff: [
      {
        id: 'bartender',
        title: 'Bartender',
        count: 2,
        duty: 'Pours, polishes, remembers your usual.',
      },
      {
        id: 'glass',
        title: 'Glass collector',
        count: 1,
        duty: 'Collects glasses, wipes tables, lights the candles.',
      },
    ],
    uniform: {
      pieces: ['shirt', 'apron'],
      main: 'primary',
      trim: 'secondary',
      note: 'Slate shirt, long amber apron, sleeves rolled.',
    },
    menu: [
      dish(HALF, 'half', 'Half a house pour', 'drink', 8, 'For a quick one that never is.'),
      dish(HALF, 'full', 'Full house pour', 'drink', 14, 'The decision, made properly.'),
      dish(HALF, 'cordial', 'Herb cordial', 'drink', 12, 'Fizzy, green, grown-up, alcohol-free.'),
      dish(HALF, 'nuts', 'Bowl of nuts', 'side', 6, 'Salted, shared, gone.'),
      dish(
        HALF,
        'board',
        'Sharing board',
        'main',
        36,
        'Cheese, bread, pickles. Arguments over the last bit.',
      ),
    ],
  },

  {
    id: SWEAT,
    name: 'Sweat Equity',
    sector: 'leisure',
    category: 'gym',
    tagline: 'The only investment that hurts on purpose.',
    packaging: 'Drawstring gym bags, a towel with the mark, a key tag.',
    interior: 'Rubber floor, racks of weights, a studio, lockers and showers.',
    mark: {
      idea: 'A dumbbell whose bar rises like a chart going up.',
      shapes: [
        { shape: 'rect', x: 14, y: 46, w: 72, h: 8, rx: 4, rotate: -20, fill: 'ink' },
        { shape: 'rect', x: 8, y: 52, w: 14, h: 34, rx: 4, rotate: -20, fill: 'secondary' },
        { shape: 'rect', x: 78, y: 14, w: 14, h: 34, rx: 4, rotate: -20, fill: 'secondary' },
        { shape: 'circle', cx: 86, cy: 10, r: 5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#14171c',
      secondary: '#c6f432',
      accent: '#ff6b35',
      ink: '#14171c',
      paper: '#f2f2f2',
    },
    signage: {
      kind: 'lightbox',
      lettering: 'condensed-caps',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'backlit',
      finish: 'black-steel',
      front: 'Black glass, a row of treadmills facing the street.',
    },
    format: 'ticketed',
    district: 'tower-quay',
    hours: { opens: at(6), closes: at(22) },
    staff: [
      {
        id: 'desk',
        title: 'Front desk',
        count: 1,
        duty: 'Scans the pass, hands a towel, says welcome back.',
      },
      {
        id: 'coach',
        title: 'Coach',
        count: 2,
        duty: 'Corrects form, counts reps, lies about the last one.',
      },
      { id: 'cleaner', title: 'Cleaner', count: 1, duty: 'Wipes the benches nobody else wiped.' },
    ],
    uniform: {
      pieces: ['tee', 'headband', 'lanyard'],
      main: 'primary',
      trim: 'secondary',
      note: 'Black tee, lime trim, stopwatch on the lanyard.',
    },
    services: [
      service(SWEAT, 'day-pass', 'Day pass', 25, 90, 'Ninety minutes. Feel it tomorrow.'),
      service(SWEAT, 'class', 'Group class', 35, 60, 'Loud music. Louder coach.'),
      service(SWEAT, 'week-pass', 'Week pass', 120, 90, 'Seven days. Use at least two.'),
    ],
    menu: [
      dish(
        SWEAT,
        'shake',
        'Protein shake',
        'drink',
        16,
        'Tastes like effort. Chocolate-flavoured effort.',
      ),
      dish(SWEAT, 'water', 'Bottle of water', 'drink', 5, 'The best thing you will drink today.'),
    ],
  },

  {
    id: TILT,
    name: 'Tilt Hall',
    sector: 'leisure',
    category: 'arcade',
    tagline: 'Lose gracefully. Then lose again.',
    packaging: 'Paper play cards, prize tickets, a plastic prize bag.',
    interior: 'Rows of lit cabinets, a prize counter, dark carpet.',
    mark: {
      idea: 'A pinball flipper and one ball, the whole thing tilted.',
      shapes: [
        { shape: 'rect', x: 8, y: 8, w: 84, h: 84, rx: 16, rotate: 8, fill: 'primary' },
        { shape: 'rect', x: 20, y: 58, w: 50, h: 14, rx: 7, rotate: -18, fill: 'secondary' },
        { shape: 'circle', cx: 24, cy: 70, r: 7, fill: 'accent' },
        { shape: 'circle', cx: 64, cy: 30, r: 11, fill: 'paper' },
      ],
    },
    palette: {
      primary: '#101935',
      secondary: '#ffd23f',
      accent: '#ee4266',
      ink: '#101935',
      paper: '#f6f6f6',
    },
    signage: {
      kind: 'neon',
      secondary: 'fascia-letters',
      lettering: 'wide-geometric',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'neon',
      finish: 'black-steel',
      front: 'Dark front, flashing cabinet screens through the glass.',
    },
    format: 'self-service',
    district: 'lampside',
    hours: { opens: at(12), closes: at(1) },
    staff: [
      {
        id: 'attendant',
        title: 'Floor attendant',
        count: 2,
        duty: 'Unjams machines, refills prizes, settles disputes.',
      },
      {
        id: 'prize',
        title: 'Prize counter',
        count: 1,
        duty: 'Counts tickets, hands out the rubber duck.',
      },
    ],
    uniform: {
      pieces: ['tee', 'cap', 'lanyard'],
      main: 'primary',
      trim: 'secondary',
      note: 'Navy tee, yellow cap, ring of keys on the lanyard.',
    },
    services: [
      service(TILT, 'play', 'One play', 3, 5, 'Three lives. You will need four.'),
      service(TILT, 'card', 'Ten-play card', 25, 50, 'Ten plays for the price of eight and a bit.'),
      service(TILT, 'cabinet-hour', 'Cabinet hour', 40, 60, 'One machine, one hour, all yours.'),
    ],
  },

  {
    id: COPPER,
    name: 'Copperhold',
    sector: 'leisure',
    category: 'bank',
    tagline: 'We count it twice so you do not have to.',
    packaging: 'Card sleeves and envelopes with the bracket mark.',
    interior: 'A calm hall, cash machines outside, desks behind glass.',
    mark: {
      idea: 'Three stacked coins held inside a square bracket.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [10, 10],
            [34, 10],
            [34, 18],
            [18, 18],
            [18, 82],
            [34, 82],
            [34, 90],
            [10, 90],
          ],
          fill: 'primary',
        },
        {
          shape: 'polygon',
          points: [
            [90, 10],
            [66, 10],
            [66, 18],
            [82, 18],
            [82, 82],
            [66, 82],
            [66, 90],
            [90, 90],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 30, y: 30, w: 40, h: 11, rx: 5.5, fill: 'secondary' },
        { shape: 'rect', x: 30, y: 45, w: 40, h: 11, rx: 5.5, fill: 'secondary' },
        { shape: 'rect', x: 30, y: 60, w: 40, h: 11, rx: 5.5, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#1f4e5f',
      secondary: '#b87333',
      accent: '#e8d5b7',
      ink: '#0f2830',
      paper: '#faf7f2',
    },
    signage: {
      kind: 'fascia-letters',
      secondary: 'lightbox',
      lettering: 'high-contrast-serif',
      letterCase: 'title',
      letters: 'accent',
      light: 'halo',
      finish: 'white-stone',
      front: 'Stone front, a lit lobby of cash machines open all hours.',
    },
    format: 'counter',
    district: 'tower-quay',
    hours: { opens: at(9), closes: at(17) },
    staff: [
      {
        id: 'teller',
        title: 'Teller',
        count: 2,
        duty: 'Counts it twice behind the glass, slides it under.',
      },
      {
        id: 'advisor',
        title: 'Advisor',
        count: 1,
        duty: 'Explains the Stash, with a pen that is chained down.',
      },
      { id: 'guard', title: 'Guard', count: 1, duty: 'Stands by the door, nods at everyone.' },
    ],
    uniform: {
      pieces: ['shirt', 'blazer', 'name-badge'],
      main: 'primary',
      trim: 'secondary',
      note: 'Deep teal blazer, copper pin, pressed shirt.',
    },
    services: [
      service(COPPER, 'cash-machine', 'Cash machine', 0, 1, 'Your coins, out of the wall. No fee.'),
      service(COPPER, 'stash-desk', 'Stash desk', 0, 5, 'Put coins by. Out of reach of impulse.'),
      service(
        COPPER,
        'new-card',
        'Replacement card',
        15,
        5,
        'For the card that went through the wash.',
      ),
      service(
        COPPER,
        'safe-box',
        'Safe box, a week',
        20,
        5,
        'A small steel drawer for small precious things.',
      ),
    ],
  },

  {
    id: LASTDROP,
    name: 'Last Drop',
    sector: 'leisure',
    category: 'fuel',
    tagline: 'Fill up. Grab a pie. Get gone.',
    packaging: 'Paper bags with a drop mark, a hot food sleeve.',
    interior: 'Forecourt canopy, pumps, a small shop with a hot cabinet.',
    mark: {
      idea: 'A single drop with a straight road running through it.',
      shapes: [
        { shape: 'circle', cx: 50, cy: 62, r: 30, fill: 'secondary' },
        {
          shape: 'polygon',
          points: [
            [50, 6],
            [76, 48],
            [24, 48],
          ],
          fill: 'secondary',
        },
        {
          shape: 'polygon',
          points: [
            [44, 92],
            [56, 92],
            [53, 36],
            [47, 36],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 49, y: 44, w: 2, h: 8, fill: 'paper' },
        { shape: 'rect', x: 49, y: 60, w: 2, h: 8, fill: 'paper' },
        { shape: 'rect', x: 49, y: 76, w: 2, h: 8, fill: 'paper' },
      ],
    },
    palette: {
      primary: '#2e4057',
      secondary: '#f6ae2d',
      accent: '#86bbd8',
      ink: '#1a2433',
      paper: '#ffffff',
    },
    signage: {
      kind: 'canopy',
      secondary: 'totem',
      lettering: 'wide-geometric',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'face-lit',
      finish: 'painted',
      front: 'Lit canopy over four pumps, a price totem by the road.',
    },
    format: 'forecourt',
    district: 'ring-road',
    hours: { opens: at(0), closes: at(0) },
    staff: [
      {
        id: 'cashier',
        title: 'Kiosk cashier',
        count: 1,
        duty: 'Reads the pump number back, sells the pie too.',
      },
      {
        id: 'forecourt',
        title: 'Forecourt attendant',
        count: 1,
        duty: 'Checks tyres, wipes screens, fills the air line.',
      },
    ],
    uniform: {
      pieces: ['polo', 'hi-vis', 'cap'],
      main: 'primary',
      trim: 'secondary',
      note: 'Navy polo, amber hi-vis vest, navy cap.',
    },
    services: [
      service(LASTDROP, 'top-tank', 'Quarter tank', 25, 3, 'Enough to get home and complain.'),
      service(LASTDROP, 'full-tank', 'Full tank', 90, 6, 'Full. The needle finally moves right.'),
      service(LASTDROP, 'charge', 'Fast charge', 35, 25, 'Plug in, buy a coffee, unplug.'),
      service(LASTDROP, 'wash', 'Car wash', 20, 8, 'Big brushes. Close the windows first.'),
    ],
    shelves: {
      rules: [
        { category: 'drink', depth: 8, end: 'cheap' },
        { category: 'readymade', depth: 8, end: 'cheap' },
        { category: 'travel', depth: 4, end: 'cheap' },
      ],
      priceMultiplier: 1.25,
    },
  },

  {
    id: KEYTURN,
    name: 'Keyturn Motors',
    sector: 'leisure',
    category: 'car-dealer',
    tagline: 'Sign here. Smell the new seats.',
    packaging: 'Key fobs on a mark tag, glossy folders, number plates.',
    interior: 'Glass showroom, polished cars, a desk with a contract.',
    mark: {
      idea: 'A key whose head is a steering wheel.',
      shapes: [
        { shape: 'ring', cx: 32, cy: 50, r: 22, width: 7, fill: 'primary' },
        { shape: 'circle', cx: 32, cy: 50, r: 6, fill: 'accent' },
        { shape: 'rect', x: 12, y: 48, w: 40, h: 4, fill: 'primary' },
        { shape: 'rect', x: 30, y: 30, w: 4, h: 20, fill: 'primary' },
        { shape: 'rect', x: 54, y: 46, w: 40, h: 8, rx: 2, fill: 'secondary' },
        { shape: 'rect', x: 74, y: 54, w: 6, h: 10, fill: 'secondary' },
        { shape: 'rect', x: 86, y: 54, w: 6, h: 7, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#0e0e10',
      secondary: '#8f949b',
      accent: '#3a86ff',
      ink: '#0e0e10',
      paper: '#ffffff',
    },
    signage: {
      kind: 'totem',
      secondary: 'fascia-letters',
      lettering: 'wide-geometric',
      letterCase: 'upper',
      letters: 'paper',
      light: 'halo',
      finish: 'glass',
      front: 'Glass showroom, cars on turntables, a forecourt of flags.',
    },
    format: 'showroom',
    district: 'ring-road',
    hours: { opens: at(9), closes: at(19) },
    staff: [
      {
        id: 'sales',
        title: 'Sales advisor',
        count: 2,
        duty: 'Opens doors, talks through the specs, keeps smiling.',
      },
      {
        id: 'finance',
        title: 'Paperwork desk',
        count: 1,
        duty: 'Prints the papers, hands over the keys.',
      },
      {
        id: 'valet',
        title: 'Valet',
        count: 1,
        duty: 'Brings the car round, polished, for the handover.',
      },
    ],
    uniform: {
      pieces: ['shirt', 'blazer', 'name-badge'],
      main: 'primary',
      trim: 'accent',
      note: 'Black blazer, blue pocket square, shirt pressed sharp.',
    },
    vehicles: ['compact', 'hatchback', 'sedan', 'family', 'suv', 'pickup', 'large-suv'],
    services: [
      service(
        KEYTURN,
        'test-drive',
        'Test drive',
        0,
        20,
        'Twenty minutes round the Ring Road. Free.',
      ),
      service(
        KEYTURN,
        'valet',
        'Full valet',
        45,
        60,
        'Inside and out. Like the day you bought it.',
      ),
    ],
  },
];
