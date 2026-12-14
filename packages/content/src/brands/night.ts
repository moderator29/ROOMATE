/**
 * Lane 13's own venues, entered in the bible.
 *
 * Lane 13 (nightlife) builds and runs the quarter's five venues
 * (`nightlife/venues.ts`). Two of them, The Deep End and Half Measures,
 * started here. These three started there: a rooftop lounge, a live music
 * hall and a late-night food counter. They are entered here so the city has
 * one brand catalogue, one clash check and one mark pipeline, and so their
 * signs come out of the same atlas as every other shop on the street.
 *
 * Name, tagline, palette, mark, hours, staff and every menu line id and
 * price are Lane 13's, copied exactly; `brands.test.ts` holds the two files
 * equal. What the bible adds is what its standard asks of every brand: the
 * sign in the pipeline's terms, a uniform, packaging and the room in a line.
 * The entry price and the table booking are services (`-entry`, `-booking`, as The Deep End's were), at Lane 13's prices.
 */

import { at, dish, service } from './build.js';
import type { Brand } from './types.js';

const THIN_AIR = 'thin-air';
const LOUD = 'loud-neighbours';
const SMALL_HOURS = 'small-hours';

export const NIGHT_BRANDS: readonly Brand[] = [
  {
    id: THIN_AIR,
    name: 'Thin Air',
    sector: 'leisure',
    category: 'lounge',
    tagline: 'Nine floors up. Keep your voice down.',
    packaging: 'Heavy glasses, linen napkins, a brass table number.',
    interior: 'Low sofas, fire tables, a glass rail, a pergola of bulbs.',
    mark: {
      idea: 'A thick crescent moon over three rising rooflines.',
      shapes: [
        { shape: 'circle', cx: 60, cy: 28, r: 24, fill: 'secondary' },
        { shape: 'circle', cx: 72, cy: 20, r: 20, fill: 'paper' },
        { shape: 'rect', x: 8, y: 58, w: 24, h: 32, fill: 'secondary' },
        { shape: 'rect', x: 38, y: 46, w: 24, h: 44, fill: 'secondary' },
        { shape: 'rect', x: 68, y: 66, w: 24, h: 24, fill: 'secondary' },
        { shape: 'rect', x: 4, y: 90, w: 92, h: 7, rx: 3.5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#0f3d3e',
      secondary: '#e8b04b',
      accent: '#f3e3c3',
      ink: '#0a1f20',
      paper: '#f7f1e3',
    },
    signage: {
      kind: 'fascia-letters',
      lettering: 'high-contrast-serif',
      letterCase: 'title',
      letters: 'secondary',
      light: 'halo',
      finish: 'dark-stone',
      front: 'A lit lift lobby at street level, a host with a list.',
    },
    format: 'door-and-bar',
    district: 'lampside',
    hours: { opens: at(17), closes: at(1) },
    staff: [
      {
        id: 'lift',
        title: 'Lift host',
        count: 1,
        duty: 'Checks the list, rides you up, says mind the gap.',
      },
      {
        id: 'bar',
        title: 'Bartender',
        count: 2,
        duty: 'Builds the spritz, garnishes like it matters.',
      },
      {
        id: 'floor',
        title: 'Floor server',
        count: 2,
        duty: 'Seats tables, lights the fire, clears glasses.',
      },
      {
        id: 'dj',
        title: 'Sunset selector',
        count: 1,
        duty: 'Plays the sun down. Fridays and Saturdays.',
      },
    ],
    uniform: {
      pieces: ['shirt', 'waistcoat', 'name-badge'],
      main: 'primary',
      trim: 'secondary',
      note: 'Deep teal shirt, gold-edged waistcoat.',
    },
    menu: [
      dish(THIN_AIR, 'spritz', 'Sunset spritz', 'drink', 22, 'Orange, bitter, tastes like a view.'),
      dish(
        THIN_AIR,
        'lemonade',
        'Rooftop lemonade',
        'drink',
        12,
        'Pressed lemons, mint, no altitude sickness.',
      ),
      dish(
        THIN_AIR,
        'olives',
        'Warm olives',
        'side',
        9,
        'A bowl. The stones go in the other bowl.',
      ),
      dish(THIN_AIR, 'board', 'Sharing board', 'main', 34, 'Bread, cheese, cured things, one fig.'),
    ],
    services: [
      service(THIN_AIR, 'booking', 'Table booking', 30, 0, 'A table by the rail, held for you.'),
    ],
  },

  {
    id: LOUD,
    name: 'Loud Neighbours',
    sector: 'leisure',
    category: 'live-music',
    tagline: 'Sorry about the noise. Not really.',
    packaging: 'Paper wristbands, plastic cups, a ticket stub to keep.',
    interior: 'A standing floor, a horseshoe balcony, a stage, a merch desk.',
    mark: {
      idea: 'Two bold gables touching at the eaves, sound rings off the roof.',
      shapes: [
        /* The red ground, so the cream gable and rings read on a light tile too. */
        { shape: 'rect', x: 2, y: 2, w: 96, h: 96, rx: 12, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [8, 52],
            [30, 30],
            [50, 52],
            [50, 90],
            [8, 90],
          ],
          fill: 'secondary',
        },
        {
          shape: 'polygon',
          points: [
            [50, 52],
            [70, 32],
            [92, 52],
            [92, 90],
            [50, 90],
          ],
          fill: 'accent',
        },
        { shape: 'ring', cx: 70, cy: 30, r: 10, width: 5, fill: 'secondary' },
        { shape: 'ring', cx: 70, cy: 30, r: 18, width: 5, fill: 'secondary' },
        { shape: 'ring', cx: 70, cy: 30, r: 26, width: 5, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#7a0f1c',
      secondary: '#fff1d6',
      accent: '#ffb627',
      ink: '#1a0a0c',
      paper: '#fff8ec',
    },
    signage: {
      kind: 'marquee',
      lettering: 'condensed-caps',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'face-lit',
      finish: 'painted',
      front: 'A marquee of chaser bulbs, tonight’s band in loose letters.',
    },
    format: 'ticketed',
    district: 'lampside',
    hours: { opens: at(19), closes: at(23, 30) },
    staff: [
      {
        id: 'box',
        title: 'Box office',
        count: 1,
        duty: 'Scans tickets, sells the last few on the door.',
      },
      { id: 'merch', title: 'Merch desk', count: 1, duty: 'Sells the shirts. Only large left.' },
      { id: 'bar', title: 'Bar crew', count: 3, duty: 'Cans and cups, fast, between songs.' },
      {
        id: 'steward',
        title: 'Steward',
        count: 3,
        duty: 'Keeps the front safe and the balcony seated.',
      },
      {
        id: 'sound',
        title: 'Sound engineer',
        count: 1,
        duty: 'Mixes from the desk, hates feedback.',
      },
    ],
    uniform: {
      pieces: ['tee', 'lanyard'],
      main: 'primary',
      trim: 'accent',
      note: 'Red crew tee, amber lanyard, a torch for the steps.',
    },
    menu: [
      dish(LOUD, 'pale', 'Can of pale', 'drink', 12, 'Cold, cheap, sticky floor included.'),
      dish(LOUD, 'cola', 'Cola', 'drink', 6, 'In a plastic cup. Gig rules.'),
      dish(LOUD, 'pretzel', 'Big pretzel', 'side', 7, 'Salted, warm, too big for one hand.'),
    ],
    services: [
      service(LOUD, 'entry', 'Entry', 16, 240, 'Tonight’s bands, the whole night, one stamp.'),
    ],
  },

  {
    id: SMALL_HOURS,
    name: 'Small Hours',
    sector: 'food',
    category: 'late-food',
    tagline: 'Open when the night gets hungry.',
    packaging: 'Lidded paper bowls, skewers in a paper sleeve, a red bag.',
    interior: 'Steamed glass, a long counter of stools, an open grill.',
    mark: {
      idea: 'A bowl with two chopsticks and a quarter moon of steam.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [12, 54],
            [88, 54],
            [76, 80],
            [24, 80],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 30, y: 82, w: 40, h: 6, rx: 3, fill: 'primary' },
        { shape: 'rect', x: 52, y: 14, w: 5, h: 46, rx: 2.5, rotate: 18, fill: 'accent' },
        { shape: 'rect', x: 64, y: 16, w: 5, h: 44, rx: 2.5, rotate: 24, fill: 'accent' },
        { shape: 'ring', cx: 34, cy: 34, r: 12, width: 6, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#c1121f',
      secondary: '#fff4e0',
      accent: '#ffb703',
      ink: '#1d0e0b',
      paper: '#fffaf0',
    },
    signage: {
      kind: 'awning-print',
      lettering: 'rounded-heavy',
      letterCase: 'upper',
      letters: 'secondary',
      light: 'spot-lit',
      finish: 'tile',
      front: 'Red awning, a lit menu board, steam on the window.',
    },
    format: 'counter',
    district: 'lampside',
    hours: { opens: at(20), closes: at(5) },
    staff: [
      {
        id: 'grill',
        title: 'Grill cook',
        count: 1,
        duty: 'Turns the skewers, shouts the numbers.',
      },
      {
        id: 'wok',
        title: 'Noodle cook',
        count: 1,
        duty: 'Pulls, boils, ladles. Fast, every time.',
      },
      {
        id: 'counter',
        title: 'Counter',
        count: 1,
        duty: 'Takes the order, pours the tea, calls you back.',
      },
    ],
    uniform: {
      pieces: ['tee', 'apron', 'headband'],
      main: 'primary',
      trim: 'secondary',
      note: 'Red tee, cream apron, a headband against the steam.',
    },
    menu: [
      dish(
        SMALL_HOURS,
        'noodles',
        'Midnight noodles',
        'main',
        16,
        'Broth, noodles, an egg. Fixes most things.',
      ),
      dish(
        SMALL_HOURS,
        'skewers',
        'Grilled skewers',
        'main',
        14,
        'Three sticks, charred, a sticky glaze.',
      ),
      dish(SMALL_HOURS, 'bun', 'Egg bun', 'side', 9, 'Soft bun, fried egg, chilli if you dare.'),
      dish(SMALL_HOURS, 'tea', 'Hot tea', 'drink', 4, 'In a glass. Too hot. Worth it.'),
      dish(
        SMALL_HOURS,
        'box',
        'After-club box',
        'combo',
        26,
        'Noodles, skewers and tea, for less.',
        ['noodles', 'skewers', 'tea'],
      ),
    ],
  },
];
