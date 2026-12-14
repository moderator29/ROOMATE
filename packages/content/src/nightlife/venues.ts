/**
 * The five venues of Lampside's nightlife quarter.
 *
 * `docs/design/NIGHTLIFE.md` §2 is the brief for each. All five are in the
 * brand bible (Lane 11): The Deep End and Half Measures began there, Thin
 * Air, Loud Neighbours and Small Hours began here and were entered in
 * `brands/night.ts`. Each keeps its bible id, mark, palette, prices and
 * menu line ids exactly, and `brands.test.ts` holds the two equal.
 *
 * Every name is invented, read the same in every country, and checked by
 * hand against real venues and chains of its kind. Prices are Coins in
 * minor units: rent is 1,200 a week, so a big night out is a decision and
 * a quiet one is not.
 */

import { coins } from '../money.js';
import type { NightMenuLine, NightVenue } from './types.js';

/** Minutes since midnight for a whole hour. */
const at = (hour: number, minute = 0): number => hour * 60 + minute;

function line(
  venue: string,
  slug: string,
  name: string,
  kind: NightMenuLine['kind'],
  price: number,
  text: string,
  extra: Pick<NightMenuLine, 'contains' | 'restores'> = {},
): NightMenuLine {
  return {
    id: `${venue}-${slug}`,
    name,
    line: text,
    kind,
    priceMinor: coins(price),
    ...(extra.contains === undefined
      ? {}
      : { contains: extra.contains.map((part) => `${venue}-${part}`) }),
    ...(extra.restores === undefined ? {} : { restores: extra.restores }),
  };
}

export const DEEP_END = 'deep-end';
export const THIN_AIR = 'thin-air';
export const LOUD_NEIGHBOURS = 'loud-neighbours';
export const HALF_MEASURES = 'half-measures';
export const SMALL_HOURS = 'small-hours';

export const NIGHT_VENUES: readonly NightVenue[] = [
  {
    id: DEEP_END,
    brandId: DEEP_END,
    name: 'The Deep End',
    kind: 'club',
    street: 'late-lane',
    line: 'A club in the old baths. Dance in the drained pool.',
    tagline: 'Dance first. Regret at breakfast.',
    identity: 'Old public baths. The pool is the floor, the DJ plays from the high board.',
    palette: {
      primary: '#0b0f1a',
      secondary: '#00e5ff',
      accent: '#ff2e93',
      ink: '#0b0f1a',
      paper: '#f5f5f5',
    },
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
    sign: { form: 'neon-blade', lettering: 'monoline', letterCase: 'lower', letters: 'secondary' },
    hours: { opens: at(22), closes: at(4), lastEntry: at(3) },
    capacity: 420,
    entry: { doorMinor: coins(40), groupCap: 6, dress: 'no-sleepwear', refuseWobbly: true },
    music: 'House and disco; bass music on the late headline night.',
    menu: [
      line(DEEP_END, 'cooler', 'Neon cooler', 'drink', 18, 'Glows a bit. Nobody asks why.'),
      line(DEEP_END, 'house-pour', 'House pour', 'drink', 14, 'Whatever is on tap tonight.'),
      line(DEEP_END, 'water', 'Bottle of water', 'soft', 5, 'The smartest order of the night.'),
    ],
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
      {
        id: 'vip',
        title: 'Balcony host',
        count: 1,
        duty: 'Seats the gallery, keeps the rope straight.',
      },
      {
        id: 'lights',
        title: 'Lighting operator',
        count: 1,
        duty: 'Drops the lights on the beat. Mostly.',
      },
    ],
  },
  {
    id: THIN_AIR,
    brandId: THIN_AIR,
    name: 'Thin Air',
    kind: 'rooftop',
    street: 'lantern-parade',
    line: 'A lounge on the ninth floor. The skyline is the wall.',
    tagline: 'Nine floors up. Keep your voice down.',
    identity: 'Low sofas, fire tables, a glass rail and a pergola of warm bulbs.',
    palette: {
      primary: '#0f3d3e',
      secondary: '#e8b04b',
      accent: '#f3e3c3',
      ink: '#0a1f20',
      paper: '#f7f1e3',
    },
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
    sign: {
      form: 'halo',
      lettering: 'high-contrast-serif',
      letterCase: 'title',
      letters: 'secondary',
    },
    hours: { opens: at(17), closes: at(1), lastEntry: at(0, 30) },
    capacity: 110,
    entry: {
      doorMinor: 0,
      groupCap: 8,
      dress: 'smart',
      refuseWobbly: true,
      bookingMinor: coins(30),
    },
    music: 'Downtempo and soul, low enough to talk over.',
    menu: [
      line(THIN_AIR, 'spritz', 'Sunset spritz', 'drink', 22, 'Orange, bitter, tastes like a view.'),
      line(
        THIN_AIR,
        'lemonade',
        'Rooftop lemonade',
        'soft',
        12,
        'Pressed lemons, mint, no altitude sickness.',
      ),
      line(
        THIN_AIR,
        'olives',
        'Warm olives',
        'food',
        9,
        'A bowl. The stones go in the other bowl.',
        {
          restores: { hunger: 6 },
        },
      ),
      line(
        THIN_AIR,
        'board',
        'Sharing board',
        'food',
        34,
        'Bread, cheese, cured things, one fig.',
        {
          restores: { hunger: 22 },
        },
      ),
    ],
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
  },
  {
    id: LOUD_NEIGHBOURS,
    brandId: LOUD_NEIGHBOURS,
    name: 'Loud Neighbours',
    kind: 'live',
    street: 'late-lane',
    line: 'A small theatre turned gig hall. Real bands, real loud.',
    tagline: 'Sorry about the noise. Not really.',
    identity: 'A marquee of chaser bulbs, a standing floor, a horseshoe balcony.',
    palette: {
      primary: '#7a0f1c',
      secondary: '#fff1d6',
      accent: '#ffb627',
      ink: '#1a0a0c',
      paper: '#fff8ec',
    },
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
    sign: {
      form: 'marquee',
      lettering: 'condensed-caps',
      letterCase: 'upper',
      letters: 'secondary',
    },
    hours: { opens: at(19), closes: at(23, 30), lastEntry: at(22) },
    capacity: 600,
    entry: { doorMinor: coins(16), groupCap: 8, dress: 'any', refuseWobbly: true },
    music: 'Original bands: indie, funk, dream pop, synth and a choir night.',
    menu: [
      line(
        LOUD_NEIGHBOURS,
        'pale',
        'Can of pale',
        'drink',
        12,
        'Cold, cheap, sticky floor included.',
      ),
      line(LOUD_NEIGHBOURS, 'cola', 'Cola', 'soft', 6, 'In a plastic cup. Gig rules.'),
      line(
        LOUD_NEIGHBOURS,
        'pretzel',
        'Big pretzel',
        'food',
        7,
        'Salted, warm, too big for one hand.',
        {
          restores: { hunger: 10 },
        },
      ),
    ],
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
  },
  {
    id: HALF_MEASURES,
    brandId: HALF_MEASURES,
    name: 'Half Measures',
    kind: 'music-bar',
    street: 'lantern-parade',
    line: 'A listening bar. Records on, voices down.',
    tagline: 'Full glasses. Half decisions.',
    identity: 'A wall of records, two turntables behind the bar, big wooden speakers.',
    palette: {
      primary: '#2f3e46',
      secondary: '#e8913a',
      accent: '#84a98c',
      ink: '#1b2428',
      paper: '#f6f1e7',
    },
    mark: {
      idea: 'A glass filled exactly halfway, drawn level.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [16, 4],
            [84, 4],
            [74, 96],
            [26, 96],
          ],
          fill: 'primary',
        },
        {
          shape: 'polygon',
          points: [
            [27, 14],
            [73, 14],
            [66, 86],
            [34, 86],
          ],
          fill: 'paper',
        },
        {
          shape: 'polygon',
          points: [
            [23, 50],
            [77, 50],
            [72, 90],
            [28, 90],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 6, y: 44, w: 88, h: 10, rx: 5, fill: 'accent' },
      ],
    },
    sign: { form: 'halo', lettering: 'hand-painted', letterCase: 'title', letters: 'secondary' },
    hours: { opens: at(16), closes: at(1) },
    capacity: 60,
    entry: { doorMinor: 0, groupCap: 6, dress: 'any', refuseWobbly: false },
    music: 'Records only: soul, jazz, the odd request.',
    menu: [
      line(
        HALF_MEASURES,
        'half',
        'Half a house pour',
        'drink',
        8,
        'For a quick one that never is.',
      ),
      line(HALF_MEASURES, 'full', 'Full house pour', 'drink', 14, 'The decision, made properly.'),
      line(
        HALF_MEASURES,
        'cordial',
        'Herb cordial',
        'soft',
        12,
        'Fizzy, green, grown-up, alcohol-free.',
      ),
      line(HALF_MEASURES, 'nuts', 'Bowl of nuts', 'food', 6, 'Salted, shared, gone.', {
        restores: { hunger: 4 },
      }),
      line(
        HALF_MEASURES,
        'board',
        'Sharing board',
        'food',
        36,
        'Cheese, bread, pickles. Arguments over the last bit.',
        {
          restores: { hunger: 24 },
        },
      ),
    ],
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
      {
        id: 'selector',
        title: 'Selector',
        count: 1,
        duty: 'Pulls the next record before this one ends.',
      },
    ],
  },
  {
    id: SMALL_HOURS,
    brandId: SMALL_HOURS,
    name: 'Small Hours',
    kind: 'late-food',
    street: 'lantern-parade',
    line: 'Noodles and grill until the first bus. The night ends here.',
    tagline: 'Open when the night gets hungry.',
    identity: 'Steamed glass, a long counter of stools, an open grill, a lit board.',
    palette: {
      primary: '#c1121f',
      secondary: '#fff4e0',
      accent: '#ffb703',
      ink: '#1d0e0b',
      paper: '#fffaf0',
    },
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
    sign: { form: 'awning', lettering: 'rounded-heavy', letterCase: 'upper', letters: 'secondary' },
    hours: { opens: at(20), closes: at(5) },
    capacity: 36,
    entry: { doorMinor: 0, groupCap: 8, dress: 'any', refuseWobbly: false },
    music: 'A radio in the kitchen, the grill, the extractor.',
    menu: [
      line(
        SMALL_HOURS,
        'noodles',
        'Midnight noodles',
        'food',
        16,
        'Broth, noodles, an egg. Fixes most things.',
        {
          restores: { hunger: 34, energy: 4 },
        },
      ),
      line(
        SMALL_HOURS,
        'skewers',
        'Grilled skewers',
        'food',
        14,
        'Three sticks, charred, a sticky glaze.',
        {
          restores: { hunger: 24 },
        },
      ),
      line(SMALL_HOURS, 'bun', 'Egg bun', 'food', 9, 'Soft bun, fried egg, chilli if you dare.', {
        restores: { hunger: 16 },
      }),
      line(SMALL_HOURS, 'tea', 'Hot tea', 'soft', 4, 'In a glass. Too hot. Worth it.', {
        restores: { energy: 6 },
      }),
      line(
        SMALL_HOURS,
        'box',
        'After-club box',
        'combo',
        26,
        'Noodles, skewers and tea, for less.',
        {
          contains: ['noodles', 'skewers', 'tea'],
          restores: { hunger: 58, energy: 10 },
        },
      ),
    ],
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
  },
];

export function nightVenueById(id: string): NightVenue | undefined {
  return NIGHT_VENUES.find((venue) => venue.id === id);
}

/** Every menu line in the quarter, for a ledger or a receipt to name. */
export function nightMenuLine(id: string): { venue: NightVenue; line: NightMenuLine } | undefined {
  for (const venue of NIGHT_VENUES) {
    const found = venue.menu.find((entry) => entry.id === id);
    if (found !== undefined) return { venue, line: found };
  }
  return undefined;
}
