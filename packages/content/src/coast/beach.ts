/**
 * Gull Point's beach: the sand below the seawall, from the promenade down
 * to the surf, and everything on it. Read by `apps/client/src/world/coast/`
 * (the beach, its furniture, the bar, the lifeguard and the people on it).
 *
 * The town is the coastal tram town of the founder's references; the beach
 * is what a summer's day in it needs: rows of hired umbrellas and loungers
 * under the halt, towels on the open sand, a bar at the bottom of the
 * steps with somebody working it, a lifeguard on a tower, swimmers in the
 * shallows. Every number is in metres and the sea is towards -z.
 */

import { COAST_LAYOUT } from './rail.js';

export const COAST_BEACH = {
  /** The still waterline, z. The sand runs from here up to the seawall's foot. */
  waterlineZ: -43.4,
  /** Metres of sand landward of the waterline: up to the seawall face. */
  landward: 26,
  /** Metres of beach along the shore, centred on x = 0. */
  length: 640,
  /** The stretch under the halt that is furnished and busy, x. */
  busy: { fromX: -118, toX: 46 },
  /** Steps down from the promenade to the sand, x of each flight. */
  stepsX: [-74, -22, 30],
  /** Timber walkways laid over the sand from the foot of each flight, metres seaward. */
  walkwayLength: 11,
  walkwayWidth: 1.6,
  /** The rows of hired umbrellas, each with two loungers. */
  rentalRows: [
    { z: -22.4, from: -112, to: -32, every: 4.4 },
    { z: -26.6, from: -110, to: -34, every: 4.4 },
    { z: -22.4, from: -12, to: 22, every: 4.4 },
    { z: -26.6, from: -14, to: 20, every: 4.4 },
  ],
  /** The open sand nearer the sea, where towels go down, z band. */
  towels: { nearZ: -36.5, farZ: -30.2, count: 46 },
  /** The beach bar at the foot of the middle steps. */
  bar: { x: -22, z: -21.2, width: 7.2, depth: 3.4, height: 3.0 },
  /** The lifeguard's tower, on the open sand, facing the water. */
  lifeguard: { x: 8, z: -31.5, platformY: 2.1 },
  /** Kept clear for a scene: the towel row in front of the bar. */
  clearing: { x: -44, z: -33.5, radius: 5.5 },
  /** Fabric colours: the umbrellas, the loungers' cushions and the towels. */
  umbrellas: ['#2f8f9c', '#e0533f', '#f5b427', '#2f6f8f'],
  cushions: ['#f2f0eb', '#d9cfc0', '#2f8f9c'],
  towelColours: ['#e0533f', '#f5b427', '#2f8f9c', '#7ba169', '#f2a7b6', '#4f7a9a', '#f2f0eb'],
  /** The words on the bar and the tower: our own, no brands. */
  copy: {
    bar: 'The Salty Gull',
    menu: ['Ice lollies', 'Cold drinks', 'Chips', 'Iced coffee'],
    tower: 'Lifeguard',
  },
  /** The sand's grade and the sea at the shore. */
  sand: { dry: '#e6d2ac', wet: '#9a8262', film: '#6e6150' },
} as const;

/** People on the beach and in the water, by how many. */
export const COAST_BEACH_PEOPLE = {
  onLoungers: 0.55,
  onTowels: 0.8,
  /** Standing about on the sand, chatting. */
  standing: 22,
  /** Up to the waist in the shallows. */
  swimmers: 14,
  /** On the bar's stools and in its queue. */
  atBar: 7,
} as const;

/**
 * Where a flight's passengers come out at Gull Point: on the halt, half way
 * along and half way across, looking at the sea (`apps/client/src/state/trip.ts`).
 */
export const COAST_ARRIVAL = {
  x: COAST_LAYOUT.haltCentreX,
  z: (COAST_LAYOUT.platform.edgeZ + COAST_LAYOUT.platform.backZ) / 2,
  facing: Math.PI,
} as const;

/** The words of the holiday: the landing, the arrival title and the way home. */
export const COAST_TRIP_COPY = {
  landing: { place: 'Gull Point', line: 'Wheels down. Sea air incoming.' },
  title: { place: 'Gull Point', line: '31°, sunny. No chores.' },
  flyHome: 'Fly home',
  flyHomeNote: 'Tram to the airport',
  home: { place: 'Number 14', line: 'Home. The sunburn stays.' },
} as const;
