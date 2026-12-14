/**
 * The city's vehicle makers: an automotive industry of our own.
 *
 * The founder's vehicle directive (14 December, late night,
 * `docs/refs/chat-prompts/2026-12-14-vehicle-collection-and-directives.md`
 * §3): "original fictional manufacturers, model names, badges, dealerships
 * and vehicle classifications … a genuine automotive market with
 * affordable, middle-class, premium and extremely expensive vehicles". No
 * real maker's name, badge, grille, light signature or livery.
 *
 * Each maker is a brand like any other here: a name, a badge drawn from the
 * same shapes as every mark (so the mark pipeline draws it on a grille, a
 * key fob, a showroom totem and the phone), a palette, and then what makes a
 * maker a maker: its tier, the segments it builds, a design language a
 * modeller can follow, and the dealership it sells through. Lane 19 names
 * the models against this list and designs them in its language; Lane 12
 * prices and drives them; Lane 11 builds the showrooms.
 *
 * Nothing here is a model. A maker says "long bonnet, low glasshouse, one
 * light bar"; the car that answers it is Lane 19's.
 */

import type { VehicleKindId } from '../transit/vehicles.js';
import type { BrandMark, BrandPalette, FrontFinish } from './types.js';

/** The four rungs of the market, cheapest first. */
export type MakerTier = 'affordable' | 'middle' | 'premium' | 'extreme';

/**
 * What a maker's catalogue is made of, in the founder's own list of
 * classes. These are segments of the market, not game vehicle kinds: Lane 19
 * maps a segment to the geometry it builds.
 */
export type MakerSegment =
  // Cars
  | 'city-car'
  | 'hatchback'
  | 'sedan'
  | 'executive-sedan'
  | 'estate'
  | 'suv'
  | 'luxury-suv'
  | 'off-road'
  | 'pickup'
  | 'van'
  | 'taxi'
  | 'sports-coupe'
  | 'convertible'
  | 'roadster'
  | 'supercar'
  | 'hypercar'
  // Two wheels
  | 'commuter-motorcycle'
  | 'naked'
  | 'sports-bike'
  | 'superbike'
  | 'cruiser'
  | 'touring'
  | 'adventure'
  | 'cafe-racer'
  | 'scooter'
  | 'retro-scooter'
  | 'maxi-scooter'
  | 'electric-scooter';

export const CAR_SEGMENTS: ReadonlySet<MakerSegment> = new Set<MakerSegment>([
  'city-car',
  'hatchback',
  'sedan',
  'executive-sedan',
  'estate',
  'suv',
  'luxury-suv',
  'off-road',
  'pickup',
  'van',
  'taxi',
  'sports-coupe',
  'convertible',
  'roadster',
  'supercar',
  'hypercar',
]);

export interface MakerDesign {
  /** The whole look in one line, twelve words or fewer. */
  readonly language: string;
  /** Three to five things every model carries, each twelve words or fewer. */
  readonly cues: readonly string[];
  /** The light signature, front and back, by which it is known at night. */
  readonly lights: string;
}

export interface MakerDealership {
  /**
   * Where its vehicles are sold: a dealer brand's id (Keyturn Motors, The
   * Short Lease), or `own` for a maker with a showroom of its own.
   */
  readonly soldAt: string;
  /** The showroom in a line, twelve words or fewer. */
  readonly look: string;
  /** The showroom front's frame, as every brand front has one. */
  readonly finish: FrontFinish;
}

export interface VehicleMaker {
  /** Kebab case, stable for ever. Model ids start with it. */
  readonly id: string;
  /** On the badge and the showroom. */
  readonly name: string;
  readonly wheels: 'four' | 'two';
  readonly tier: MakerTier;
  /** Twelve words or fewer. */
  readonly tagline: string;
  /** The badge, drawn like every brand mark. */
  readonly badge: BrandMark;
  readonly palette: BrandPalette;
  readonly segments: readonly MakerSegment[];
  /**
   * Which of the game's vehicle kinds it already supplies. Empty where
   * Lane 19 has not built a kind for its segments yet (the hypercar).
   */
  readonly kinds: readonly VehicleKindId[];
  readonly design: MakerDesign;
  readonly dealership: MakerDealership;
}

/**
 * What a tier does to a vehicle kind's list price (`transit/vehicles.ts`).
 * Lane 12 prices models; this keeps the rungs of the market apart, so an
 * extremely expensive car is out of reach for a long time, honestly.
 */
export const MAKER_TIER_PRICE: Readonly<Record<MakerTier, number>> = {
  affordable: 0.85,
  middle: 1,
  premium: 1.8,
  extreme: 6,
};

export const VEHICLE_MAKERS: readonly VehicleMaker[] = [
  // ---------------------------------------------------------------- cars
  {
    id: 'pebble',
    name: 'Pebble',
    wheels: 'four',
    tier: 'affordable',
    tagline: 'Small outside. Room for the whole flat inside.',
    badge: {
      idea: 'A smooth pebble with one dot, like a friendly face.',
      shapes: [
        { shape: 'rect', x: 10, y: 28, w: 80, h: 46, rx: 23, fill: 'primary' },
        { shape: 'circle', cx: 66, cy: 46, r: 6, fill: 'paper' },
      ],
    },
    palette: {
      primary: '#3f9c93',
      secondary: '#fdf6e3',
      accent: '#f4a259',
      ink: '#1f3b3a',
      paper: '#fffdf7',
    },
    segments: ['city-car', 'hatchback', 'suv'],
    kinds: ['compact', 'hatchback', 'suv'],
    design: {
      language: 'Round, friendly and upright, all glass and short overhangs.',
      cues: [
        'Wheels pushed right out to the corners.',
        'A two-tone roof in a contrast colour.',
        'Round lamps with a single light dot each.',
      ],
      lights: 'Two round dots at the front, two soft pills at the back.',
    },
    dealership: {
      soldAt: 'keyturn',
      look: 'A bright corner of the Keyturn floor, cars on turntables.',
      finish: 'painted',
    },
  },
  {
    id: 'everyway',
    name: 'Everyway',
    wheels: 'four',
    tier: 'affordable',
    tagline: 'There and back. Every day. For years.',
    badge: {
      idea: 'Two arrows chasing round a ring: there and back again.',
      shapes: [
        { shape: 'ring', cx: 50, cy: 50, r: 30, width: 8, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [70, 20],
            [88, 34],
            [66, 40],
          ],
          fill: 'accent',
        },
        {
          shape: 'polygon',
          points: [
            [30, 80],
            [12, 66],
            [34, 60],
          ],
          fill: 'accent',
        },
      ],
    },
    palette: {
      primary: '#2d4f8b',
      secondary: '#e9eef7',
      accent: '#e0a12a',
      ink: '#152440',
      paper: '#f7f9fc',
    },
    segments: ['sedan', 'estate', 'taxi', 'van', 'pickup'],
    kinds: ['sedan', 'family', 'pickup'],
    design: {
      language: 'Plain, square and honest: built to be a taxi for a decade.',
      cues: [
        'Tall doors that open wide for the back seat.',
        'Black bumpers that shrug off the kerb.',
        'One straight shoulder line, front to back.',
      ],
      lights: 'Square lamps, amber corners, a red bar across the boot.',
    },
    dealership: {
      soldAt: 'keyturn',
      look: 'Fleet row on the Keyturn forecourt, taxis and vans in line.',
      finish: 'painted',
    },
  },
  {
    id: 'wrenmoor',
    name: 'Wrenmoor',
    wheels: 'four',
    tier: 'middle',
    tagline: 'For the family that has places to be.',
    badge: {
      idea: 'A small bird’s wing in three feathers over a line.',
      shapes: [
        { shape: 'rect', x: 22, y: 26, w: 56, h: 10, rx: 5, rotate: -18, fill: 'primary' },
        { shape: 'rect', x: 26, y: 42, w: 46, h: 10, rx: 5, rotate: -18, fill: 'primary' },
        { shape: 'rect', x: 30, y: 58, w: 36, h: 10, rx: 5, rotate: -18, fill: 'accent' },
        { shape: 'rect', x: 14, y: 78, w: 72, h: 4, rx: 2, fill: 'primary' },
      ],
    },
    palette: {
      primary: '#55683f',
      secondary: '#ece6d6',
      accent: '#b5523b',
      ink: '#23281d',
      paper: '#faf8f2',
    },
    segments: ['sedan', 'estate', 'suv', 'hatchback'],
    kinds: ['sedan', 'family', 'suv', 'hatchback'],
    design: {
      language: 'Calm, well made, a little upright; nothing shouts.',
      cues: [
        'A wing-shaped crease rising along each door.',
        'Roof rails as standard on every body.',
        'Wood-look trim inside, cloth seats that last.',
      ],
      lights: 'Three-feather running lights at the front, a slim bar behind.',
    },
    dealership: {
      soldAt: 'keyturn',
      look: 'Keyturn’s family aisle: open doors, child seats fitted, a play corner.',
      finish: 'timber',
    },
  },
  {
    id: 'ironvale',
    name: 'Ironvale',
    wheels: 'four',
    tier: 'middle',
    tagline: 'Where the road gives up, keep going.',
    badge: {
      idea: 'A mountain cut into a shield, a road climbing it.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [20, 14],
            [80, 14],
            [80, 56],
            [50, 88],
            [20, 56],
          ],
          fill: 'primary',
        },
        {
          shape: 'polygon',
          points: [
            [28, 62],
            [50, 28],
            [72, 62],
          ],
          fill: 'secondary',
        },
        { shape: 'rect', x: 46, y: 40, w: 5, h: 28, rx: 2, rotate: 25, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#3e3a36',
      secondary: '#d9cbb0',
      accent: '#e07a2f',
      ink: '#1c1a18',
      paper: '#f6f2ea',
    },
    segments: ['off-road', 'pickup', 'suv'],
    kinds: ['large-suv', 'pickup'],
    design: {
      language: 'Boxy, tall and armoured, built around big tyres.',
      cues: [
        'Flat panels, exposed bolts, a full-size spare on the back.',
        'High bumpers with recovery hooks in orange.',
        'A clamshell bonnet you could stand on.',
      ],
      lights: 'Round lamps in square bezels, a roof bar of spots.',
    },
    dealership: {
      soldAt: 'keyturn',
      look: 'A gravel ramp outside Keyturn with a pickup parked halfway up.',
      finish: 'black-steel',
    },
  },
  {
    id: 'halcyra',
    name: 'Halcyra',
    wheels: 'four',
    tier: 'premium',
    tagline: 'Arrive rested.',
    badge: {
      idea: 'A sun on the horizon inside a thin champagne ring.',
      shapes: [
        { shape: 'ring', cx: 50, cy: 50, r: 38, width: 3, fill: 'secondary' },
        { shape: 'circle', cx: 50, cy: 52, r: 16, fill: 'secondary' },
        { shape: 'rect', x: 18, y: 60, w: 64, h: 4, rx: 2, fill: 'secondary' },
      ],
    },
    palette: {
      primary: '#1d2a3a',
      secondary: '#c8b68e',
      accent: '#e9e4d8',
      ink: '#0f1620',
      paper: '#f5f2ec',
    },
    segments: ['executive-sedan', 'luxury-suv', 'convertible'],
    kinds: ['sedan', 'large-suv'],
    design: {
      language: 'Long, quiet and polished: a lounge that happens to move.',
      cues: [
        'A long bonnet and a short, set-back cabin.',
        'Champagne brightwork round the windows, nowhere else.',
        'Doors that close with a soft, slow thud.',
      ],
      lights: 'One thin horizon line across the nose and across the tail.',
    },
    dealership: {
      soldAt: 'own',
      look: 'Stone floor, one car under a skylight, a lounge with coffee.',
      finish: 'white-stone',
    },
  },
  {
    id: 'arrowmere',
    name: 'Arrowmere',
    wheels: 'four',
    tier: 'premium',
    tagline: 'The long way home, on purpose.',
    badge: {
      idea: 'A swept arrowhead over three speed lines.',
      shapes: [
        {
          shape: 'polygon',
          points: [
            [14, 30],
            [86, 46],
            [14, 62],
            [30, 46],
          ],
          fill: 'primary',
        },
        { shape: 'rect', x: 14, y: 70, w: 60, h: 4, rx: 2, fill: 'accent' },
        { shape: 'rect', x: 14, y: 78, w: 46, h: 4, rx: 2, fill: 'accent' },
        { shape: 'rect', x: 14, y: 86, w: 32, h: 4, rx: 2, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#a3122a',
      secondary: '#f2efe9',
      accent: '#1b1b1f',
      ink: '#121214',
      paper: '#faf8f5',
    },
    segments: ['sports-coupe', 'roadster', 'convertible'],
    kinds: ['sedan'],
    design: {
      language: 'Low, wide and taut, drawn as one swept arrow.',
      cues: [
        'A nose that dips below the wheel tops.',
        'Twin exhausts set in a black diffuser.',
        'A fastback roof that runs straight into the tail.',
      ],
      lights: 'Arrowhead lamps at the front, a full-width red blade behind.',
    },
    dealership: {
      soldAt: 'own',
      look: 'Dark gallery, cars on lit plinths, a window into the workshop.',
      finish: 'dark-stone',
    },
  },
  {
    id: 'kestrava',
    name: 'Kestrava',
    wheels: 'four',
    tier: 'extreme',
    tagline: 'Built in tens. Spoken of in hundreds.',
    badge: {
      idea: 'A falcon’s head drawn as one sharp folded line.',
      shapes: [
        { shape: 'rect', x: 8, y: 8, w: 84, h: 84, rx: 6, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [22, 70],
            [40, 26],
            [78, 34],
            [56, 46],
            [66, 72],
          ],
          fill: 'secondary',
        },
        { shape: 'circle', cx: 52, cy: 36, r: 3.5, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#0c0c0f',
      secondary: '#c9d1d9',
      accent: '#4cc9f0',
      ink: '#050507',
      paper: '#f4f6f8',
    },
    segments: ['supercar', 'hypercar'],
    kinds: [],
    design: {
      language: 'A wing on wheels: carbon, glass canopy, nothing wasted.',
      cues: [
        'A canopy cabin set forward, the engine on show behind.',
        'Doors that open upward like folded wings.',
        'Air channels cut right through the body.',
      ],
      lights: 'Two talon-shaped slashes at the front, a single ice-blue line behind.',
    },
    dealership: {
      soldAt: 'own',
      look: 'By appointment: one car, black room, a spotlight and a host.',
      finish: 'black-steel',
    },
  },

  // ------------------------------------------------------------ two wheels
  {
    id: 'nippa',
    name: 'Nippa',
    wheels: 'two',
    tier: 'affordable',
    tagline: 'Through the traffic, round the corner, parked already.',
    badge: {
      idea: 'A scooter wheel as a smiling ring with a speed dash.',
      shapes: [
        { shape: 'ring', cx: 52, cy: 58, r: 24, width: 9, fill: 'primary' },
        { shape: 'rect', x: 12, y: 22, w: 42, h: 8, rx: 4, fill: 'accent' },
        { shape: 'rect', x: 22, y: 36, w: 24, h: 8, rx: 4, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#f26430',
      secondary: '#fff3e6',
      accent: '#1a936f',
      ink: '#2b1a10',
      paper: '#fffaf5',
    },
    segments: ['scooter', 'retro-scooter', 'commuter-motorcycle'],
    kinds: ['scooter', 'motorcycle'],
    design: {
      language: 'Light, cheerful and tough: two colours, rounded panels, a big basket.',
      cues: [
        'A flat floor you can stand a bag on.',
        'Chunky small wheels with white sidewalls.',
        'A round headlamp in the handlebar.',
      ],
      lights: 'One round lamp up front, a little smile of red behind.',
    },
    dealership: {
      soldAt: 'the-short-lease',
      look: 'A row on the Short Lease pavement, helmets hung on the rail.',
      finish: 'painted',
    },
  },
  {
    id: 'hushride',
    name: 'Hushride',
    wheels: 'two',
    tier: 'middle',
    tagline: 'All the go. None of the noise.',
    badge: {
      idea: 'A sound wave settling flat into silence.',
      shapes: [
        { shape: 'rect', x: 12, y: 30, w: 8, h: 40, rx: 4, fill: 'primary' },
        { shape: 'rect', x: 26, y: 36, w: 8, h: 28, rx: 4, fill: 'primary' },
        { shape: 'rect', x: 40, y: 42, w: 8, h: 16, rx: 4, fill: 'primary' },
        { shape: 'rect', x: 54, y: 47, w: 34, h: 6, rx: 3, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#4361ee',
      secondary: '#e8ecff',
      accent: '#2ec4b6',
      ink: '#141b3d',
      paper: '#f8f9ff',
    },
    segments: ['electric-scooter', 'maxi-scooter'],
    kinds: ['scooter'],
    design: {
      language: 'Smooth and seamless: one moulded shell, no visible fixings.',
      cues: [
        'A floating seat over a lit charging port.',
        'Hub-motor wheels with solid discs.',
        'A slim screen where the dials would be.',
      ],
      lights: 'A continuous light ring round the nose, a thin tail line.',
    },
    dealership: {
      soldAt: 'the-short-lease',
      look: 'A charging wall at the Short Lease with three on test.',
      finish: 'glass',
    },
  },
  {
    id: 'gravelle',
    name: 'Gravelle',
    wheels: 'two',
    tier: 'middle',
    tagline: 'Tarmac optional.',
    badge: {
      idea: 'A knobbly tyre ring around a compass point.',
      shapes: [
        { shape: 'ring', cx: 50, cy: 50, r: 34, width: 10, fill: 'primary' },
        { shape: 'rect', x: 46, y: 6, w: 8, h: 10, rx: 2, fill: 'primary' },
        { shape: 'rect', x: 46, y: 84, w: 8, h: 10, rx: 2, fill: 'primary' },
        { shape: 'rect', x: 6, y: 46, w: 10, h: 8, rx: 2, fill: 'primary' },
        { shape: 'rect', x: 84, y: 46, w: 10, h: 8, rx: 2, fill: 'primary' },
        {
          shape: 'polygon',
          points: [
            [50, 28],
            [58, 50],
            [50, 72],
            [42, 50],
          ],
          fill: 'accent',
        },
      ],
    },
    palette: {
      primary: '#8a5a2b',
      secondary: '#f1e4cf',
      accent: '#2f6f4f',
      ink: '#2a1b0e',
      paper: '#fbf6ee',
    },
    segments: ['adventure', 'naked', 'commuter-motorcycle'],
    kinds: ['motorcycle'],
    design: {
      language: 'Tall, lean and rugged, with luggage that belongs.',
      cues: [
        'A beak mudguard under a tall screen.',
        'Crash bars and hard panniers in matching olive.',
        'Spoked wheels with knobbly tyres.',
      ],
      lights: 'Stacked twin lamps behind a grille, a square tail lamp.',
    },
    dealership: {
      soldAt: 'the-short-lease',
      look: 'A dusty demo bike at the Short Lease, a trail map on the wall.',
      finish: 'timber',
    },
  },
  {
    id: 'longstroke',
    name: 'Longstroke',
    wheels: 'two',
    tier: 'premium',
    tagline: 'Slow down. Enjoy every beat.',
    badge: {
      idea: 'Two pistons side by side, leaning apart in a V.',
      shapes: [
        { shape: 'rect', x: 26, y: 18, w: 14, h: 52, rx: 4, rotate: -20, fill: 'primary' },
        { shape: 'rect', x: 60, y: 18, w: 14, h: 52, rx: 4, rotate: 20, fill: 'primary' },
        { shape: 'circle', cx: 50, cy: 74, r: 12, fill: 'accent' },
      ],
    },
    palette: {
      primary: '#2b2b2b',
      secondary: '#d8c3a5',
      accent: '#9c2c2c',
      ink: '#141414',
      paper: '#f7f3ee',
    },
    segments: ['cruiser', 'touring', 'cafe-racer'],
    kinds: ['motorcycle'],
    design: {
      language: 'Low, long and heavy, chrome kept to the engine.',
      cues: [
        'A big V-twin as the centrepiece, polished fins.',
        'A low leather seat and forward pegs.',
        'Teardrop tank with a hand-painted pinstripe.',
      ],
      lights: 'One big round lamp, two round tails on a chrome bar.',
    },
    dealership: {
      soldAt: 'own',
      look: 'Brick showroom, bikes on a timber floor, a jacket wall, coffee.',
      finish: 'brick',
    },
  },
  {
    id: 'sabrecut',
    name: 'Sabrecut',
    wheels: 'two',
    tier: 'extreme',
    tagline: 'Faster than the sentence about it.',
    badge: {
      idea: 'A blade-thin slash cut through a red disc.',
      shapes: [
        { shape: 'circle', cx: 50, cy: 50, r: 40, fill: 'primary' },
        { shape: 'rect', x: 8, y: 46, w: 84, h: 7, rx: 3.5, rotate: -35, fill: 'paper' },
      ],
    },
    palette: {
      primary: '#c1121f',
      secondary: '#f5f5f5',
      accent: '#111111',
      ink: '#0a0a0a',
      paper: '#ffffff',
    },
    segments: ['superbike', 'sports-bike'],
    kinds: ['motorcycle'],
    design: {
      language: 'Knife-edged fairings and winglets, built around the rider’s tuck.',
      cues: [
        'Winglets on the fairing flanks.',
        'A single-sided swingarm showing the whole wheel.',
        'A tail cut short and high.',
      ],
      lights: 'Two narrow slits in the nose, a thin red line under the tail.',
    },
    dealership: {
      soldAt: 'own',
      look: 'White track-lab room, one bike on a stand, telemetry screens.',
      finish: 'glass',
    },
  },
];

export function vehicleMakerById(id: string): VehicleMaker | undefined {
  return VEHICLE_MAKERS.find((maker) => maker.id === id);
}
