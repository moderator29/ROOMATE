/**
 * The Tailway: Riverside's one connected public network.
 *
 * Two metro lines, the Glide on its viaduct to the airport, the Saltmere
 * Express, five bus routes (the Loop among them) and two ferries. Every stop
 * stands somewhere, every line has a track through its stops, and every
 * timetable, board, fare and journey plan is computed from this table by
 * `packages/sim/src/transit/network/`. The design is `docs/design/TRAIN.md`.
 *
 * Coordinates are **city metres** with Market Row's origin at (0, 0), x east,
 * z south: the frame `../city/places.ts` already places Lampside, The Green
 * and Saltmere in. The positions of the districts that are not yet laid out
 * are Lane 14's proposal; Lane 2 owns the layout, and moving a district means
 * moving its stops in this one table. A test checks every stop sits inside
 * its district and on every line's track.
 *
 * Every name is ours. No real network, operator, landmark or place.
 */

import { LAMPSIDE, SECOND_CITY, SEED_DISTRICT, THE_GREEN } from '../city/places.js';
import { LOOP_ROUTE } from '../transit/routes.js';

export type TailwayMode = 'metro' | 'glide' | 'intercity' | 'bus' | 'ferry';
export type TailwayStopKind = 'station' | 'bus-stop' | 'bus-station' | 'pier';
export type TailwayZone = 1 | 2 | 'airport' | 'coast';

/** Which ticket a line's rides are paid with (`./fares.ts`). */
export type TailwayFareId =
  'metro' | 'glide' | 'bus' | 'night-bus' | 'loop' | 'river-ferry' | 'express' | 'coast-ferry';

export interface CityPoint {
  readonly x: number;
  readonly z: number;
}

/** A track point. `y` is the rail height above the street, for viaducts. */
export interface TrackPoint extends CityPoint {
  readonly y?: number;
}

export interface TailwayDistrict {
  readonly id: string;
  readonly name: string;
  /** Proposed centre and reach, in city metres. Lane 2 owns the layout. */
  readonly centre: CityPoint;
  readonly radius: number;
  /**
   * The `SEED_PLACES` id of the district, once it exists as a place. A stop in
   * a district without one is drawn on the map as listed (named, dimmed, never
   * offered); Lane 2 sets it when the district is laid out.
   */
  readonly place?: string;
}

export interface TailwayStop {
  readonly id: string;
  /** On the signs, the boards and the map. */
  readonly name: string;
  readonly kind: TailwayStopKind;
  /** A `TAILWAY_DISTRICTS` id, for Lane 15's grouping. */
  readonly district: string;
  /** The entrance (or the kerb, or the gangway), in city metres. */
  readonly at: CityPoint;
  readonly zone: TailwayZone;
  /** `listed`: drawn dimmed, never planned to, from or through. */
  readonly status: 'open' | 'listed';
  /** What it is, in twelve words or fewer. */
  readonly line: string;
}

export interface TailwayLine {
  readonly id: string;
  readonly name: string;
  readonly mode: TailwayMode;
  /** Signage and the map stripe. Never an interface surface. */
  readonly colour: string;
  /** Stop ids in outbound order. A ring returns to the first by itself. */
  readonly stops: readonly string[];
  /** The track, first stop to last, through every stop. */
  readonly path: readonly TrackPoint[];
  /** A ring runs one way and comes back to its first stop. */
  readonly ring: boolean;
  /**
   * First and last departure from the first stop, as minutes of the service
   * day. `last` may pass 1440: 00:30 the next morning is 1470.
   */
  readonly service: { readonly first: number; readonly last: number };
  readonly headwayMinutes: number;
  /** Set for a line that runs at fixed times instead of every headway. */
  readonly fixedDepartures?: readonly number[];
  readonly speedKph: number;
  /** Added to every run between stops: pulling away and braking. */
  readonly accelMinutes: number;
  readonly dwellMinutes: number;
  /** `'from>to'` run overrides where the map is compressed. Either way round. */
  readonly runMinutes?: Readonly<Record<string, number>>;
  /** Stop id to [outbound, inbound] platform, bay or berth. */
  readonly platforms: Readonly<Record<string, readonly [string, string]>>;
  readonly fare: TailwayFareId;
  readonly cars: number;
}

/** The districts the network serves, with proposed centres (Lane 2 owns them). */
export const TAILWAY_DISTRICTS: readonly TailwayDistrict[] = [
  {
    id: 'market-row',
    name: 'Market Row',
    centre: { x: 0, z: 0 },
    radius: 140,
    place: SEED_DISTRICT,
  },
  { id: 'ring-road', name: 'The Ring Road', centre: { x: 190, z: 30 }, radius: 90 },
  { id: 'tower-quay', name: 'Tower Quay', centre: { x: 450, z: 60 }, radius: 120 },
  {
    id: 'lampside',
    name: 'Lampside',
    centre: { x: 380, z: -260 },
    radius: 110,
    place: LAMPSIDE,
  },
  { id: 'hillcrest', name: 'Hillcrest', centre: { x: 60, z: -440 }, radius: 150 },
  { id: 'larkhill', name: 'Larkhill', centre: { x: -360, z: -160 }, radius: 150 },
  { id: 'old-lanes', name: 'The Old Lanes', centre: { x: -60, z: 340 }, radius: 120 },
  {
    id: 'the-green',
    name: 'The Green',
    centre: { x: -420, z: 300 },
    radius: 150,
    place: THE_GREEN,
  },
  { id: 'waterfront', name: 'The Waterfront', centre: { x: 390, z: 440 }, radius: 120 },
  { id: 'airport', name: 'Airport district', centre: { x: 1400, z: 150 }, radius: 260 },
  { id: 'villa-estate', name: 'The villa estate', centre: { x: -80, z: -720 }, radius: 150 },
  {
    id: 'saltmere',
    name: 'Saltmere',
    centre: { x: 5200, z: -1800 },
    radius: 1000,
    place: SECOND_CITY,
  },
];

/** The Loop's seven kerbs, as network stops in Market Row. */
const LOOP_STOPS: readonly TailwayStop[] = LOOP_ROUTE.stops.map((kerb) => ({
  id: kerb.id,
  name: kerb.name,
  kind: 'bus-stop' as const,
  district: 'market-row',
  at: { x: kerb.x, z: kerb.z },
  zone: 1 as const,
  status: 'open' as const,
  line: 'A kerb on the Loop, with a shelter and a panel.',
}));

export const TAILWAY_STOPS: readonly TailwayStop[] = [
  {
    id: 'central',
    name: 'Riverside Central',
    kind: 'station',
    district: 'ring-road',
    at: { x: 180, z: 0 },
    zone: 1,
    status: 'open',
    line: 'The glass hall. Every line, and the airport train.',
  },
  {
    id: 'central-bus',
    name: 'Central Bus Station',
    kind: 'bus-station',
    district: 'ring-road',
    at: { x: 200, z: 60 },
    zone: 1,
    status: 'open',
    line: 'Eight bays under one canopy, beside Riverside Central.',
  },
  {
    id: 'tower-quay',
    name: 'Tower Quay',
    kind: 'station',
    district: 'tower-quay',
    at: { x: 440, z: 40 },
    zone: 1,
    status: 'open',
    line: 'Two levels over the street, towers on every side.',
  },
  {
    id: 'lampside',
    name: 'Lampside',
    kind: 'station',
    district: 'lampside',
    at: { x: 380, z: -260 },
    zone: 1,
    status: 'open',
    line: 'Up the steps and straight into the neon.',
  },
  {
    id: 'hillcrest',
    name: 'Hillcrest',
    kind: 'station',
    district: 'hillcrest',
    at: { x: 60, z: -440 },
    zone: 2,
    status: 'open',
    line: 'Stone, glass and very quiet neighbours.',
  },
  {
    id: 'larkhill',
    name: 'Larkhill',
    kind: 'station',
    district: 'larkhill',
    at: { x: -360, z: -160 },
    zone: 2,
    status: 'open',
    line: 'End of the Copper Line, under a timber canopy.',
  },
  {
    id: 'old-lanes',
    name: 'Old Lanes',
    kind: 'station',
    district: 'old-lanes',
    at: { x: -60, z: 330 },
    zone: 1,
    status: 'open',
    line: 'An old brick hall that still smells of rain.',
  },
  {
    id: 'the-green',
    name: 'The Green',
    kind: 'station',
    district: 'the-green',
    at: { x: -420, z: 300 },
    zone: 2,
    status: 'open',
    line: 'Off the train and onto the grass.',
  },
  {
    id: 'harbour',
    name: 'Harbour',
    kind: 'station',
    district: 'waterfront',
    at: { x: 380, z: 420 },
    zone: 1,
    status: 'open',
    line: 'Trains, buses and the pier, all in one walk.',
  },
  {
    id: 'airport-parkway',
    name: 'Airport Parkway',
    kind: 'station',
    district: 'airport',
    at: { x: 1320, z: 120 },
    zone: 'airport',
    status: 'open',
    line: 'A glass box on the viaduct, beside the car parks.',
  },
  {
    id: 'airport-terminal',
    name: 'Airport Terminal',
    kind: 'station',
    district: 'airport',
    at: { x: 1480, z: 180 },
    zone: 'airport',
    status: 'open',
    line: 'A bridge straight into departures.',
  },
  {
    id: 'saltmere',
    name: 'Saltmere Central',
    kind: 'station',
    district: 'saltmere',
    at: { x: 5200, z: -1800 },
    zone: 'coast',
    status: 'listed',
    line: 'The coast city. Open to travellers once Riverside is whole.',
  },
  {
    id: 'villa-gate',
    name: 'Villa Gate',
    kind: 'bus-stop',
    district: 'villa-estate',
    at: { x: -80, z: -720 },
    zone: 2,
    status: 'open',
    line: 'A shelter by the estate gate. The gate is not yours.',
  },
  {
    id: 'harbour-pier',
    name: 'Harbour Pier',
    kind: 'pier',
    district: 'waterfront',
    at: { x: 400, z: 470 },
    zone: 1,
    status: 'open',
    line: 'Two ferries, a covered wait and a lot of gulls.',
  },
  {
    id: 'tower-quay-steps',
    name: 'Tower Quay Steps',
    kind: 'pier',
    district: 'tower-quay',
    at: { x: 470, z: 110 },
    zone: 1,
    status: 'open',
    line: 'Stone steps down to the river boat.',
  },
  {
    id: 'old-lanes-landing',
    name: 'Old Lanes Landing',
    kind: 'pier',
    district: 'old-lanes',
    at: { x: -40, z: 380 },
    zone: 1,
    status: 'open',
    line: 'A timber landing at the bottom of the lanes.',
  },
  {
    id: 'the-green-landing',
    name: 'The Green Landing',
    kind: 'pier',
    district: 'the-green',
    at: { x: -390, z: 350 },
    zone: 2,
    status: 'open',
    line: 'The river boat stops by the boathouse.',
  },
  {
    id: 'saltmere-pier',
    name: 'Saltmere Pier',
    kind: 'pier',
    district: 'saltmere',
    at: { x: 5150, z: -1750 },
    zone: 'coast',
    status: 'listed',
    line: 'The coast ferry calls here. Open once Saltmere is.',
  },
  ...LOOP_STOPS,
];

const STOP_BY_ID: ReadonlyMap<string, TailwayStop> = new Map(
  TAILWAY_STOPS.map((stop) => [stop.id, stop]),
);

/** A stop by id, or undefined. */
export function tailwayStop(id: string): TailwayStop | undefined {
  return STOP_BY_ID.get(id);
}

/** A stop's entrance as a track point, at a rail height. Unknown ids fail loudly in tests. */
function via(id: string, y = 0): TrackPoint {
  const stop = STOP_BY_ID.get(id);
  return stop === undefined ? { x: Number.NaN, z: Number.NaN, y } : { ...stop.at, y };
}

/** Viaduct deck height for the Glide, in metres above the street. */
const GLIDE_DECK = 9;

export const TAILWAY_LINES: readonly TailwayLine[] = [
  {
    id: 'copper',
    name: 'Copper Line',
    mode: 'metro',
    colour: '#b8733a',
    stops: ['larkhill', 'hillcrest', 'lampside', 'central'],
    path: [
      via('larkhill'),
      { x: -200, z: -380 },
      via('hillcrest'),
      { x: 240, z: -400 },
      via('lampside'),
      { x: 300, z: -100 },
      via('central'),
    ],
    ring: false,
    service: { first: 330, last: 1470 },
    headwayMinutes: 20,
    speedKph: 55,
    accelMinutes: 0.5,
    dwellMinutes: 1,
    platforms: {
      larkhill: ['1', '2'],
      hillcrest: ['1', '2'],
      lampside: ['1', '2'],
      central: ['2', '1'],
    },
    fare: 'metro',
    cars: 4,
  },
  {
    id: 'moss',
    name: 'Moss Line',
    mode: 'metro',
    colour: '#5f8a4c',
    stops: ['the-green', 'old-lanes', 'central', 'tower-quay', 'harbour'],
    path: [
      via('the-green'),
      { x: -240, z: 360 },
      via('old-lanes'),
      { x: 120, z: 200 },
      via('central'),
      { x: 320, z: 0 },
      via('tower-quay', 6),
      { x: 470, z: 260, y: 6 },
      via('harbour'),
    ],
    ring: false,
    service: { first: 330, last: 1470 },
    headwayMinutes: 20,
    speedKph: 55,
    accelMinutes: 0.5,
    dwellMinutes: 1,
    platforms: {
      'the-green': ['1', '2'],
      'old-lanes': ['1', '2'],
      central: ['3', '4'],
      'tower-quay': ['1', '2'],
      harbour: ['1', '2'],
    },
    fare: 'metro',
    cars: 4,
  },
  {
    id: 'glide',
    name: 'the Glide',
    mode: 'glide',
    colour: '#2f6fb3',
    stops: ['central', 'tower-quay', 'airport-parkway', 'airport-terminal'],
    path: [
      via('central', GLIDE_DECK),
      { x: 300, z: 10, y: GLIDE_DECK },
      via('tower-quay', 12),
      { x: 700, z: 70, y: 12 },
      { x: 1000, z: 100, y: 12 },
      via('airport-parkway', GLIDE_DECK),
      via('airport-terminal', GLIDE_DECK),
    ],
    ring: false,
    service: { first: 270, last: 1500 },
    headwayMinutes: 20,
    speedKph: 70,
    accelMinutes: 0.5,
    dwellMinutes: 1,
    platforms: {
      central: ['5', '6'],
      'tower-quay': ['3', '4'],
      'airport-parkway': ['1', '2'],
      'airport-terminal': ['1', '2'],
    },
    fare: 'glide',
    cars: 3,
  },
  {
    id: 'express',
    name: 'Saltmere Express',
    mode: 'intercity',
    colour: '#7a3b5e',
    stops: ['central', 'harbour', 'saltmere'],
    path: [
      via('central'),
      { x: 300, z: 200 },
      via('harbour'),
      { x: 900, z: 520 },
      { x: 3000, z: -200 },
      via('saltmere'),
    ],
    ring: false,
    service: { first: 360, last: 1320 },
    headwayMinutes: 120,
    speedKph: 140,
    accelMinutes: 1,
    dwellMinutes: 2,
    runMinutes: { 'harbour>saltmere': 70 },
    platforms: {
      central: ['7', '8'],
      harbour: ['3', '4'],
      saltmere: ['1', '2'],
    },
    fare: 'express',
    cars: 6,
  },
  {
    id: 'bus-1',
    name: '1 Ring Road',
    mode: 'bus',
    colour: '#c4473a',
    stops: [
      'central-bus',
      'tower-quay',
      'lampside',
      'hillcrest',
      'larkhill',
      'the-green',
      'old-lanes',
      'harbour',
    ],
    path: [
      via('central-bus'),
      via('tower-quay'),
      via('lampside'),
      via('hillcrest'),
      via('larkhill'),
      via('the-green'),
      via('old-lanes'),
      via('harbour'),
    ],
    ring: true,
    service: { first: 300, last: 1440 },
    headwayMinutes: 15,
    speedKph: 26,
    accelMinutes: 0.3,
    dwellMinutes: 0.5,
    platforms: { 'central-bus': ['1', '1'] },
    fare: 'bus',
    cars: 1,
  },
  {
    id: 'bus-4',
    name: '4 The Hills',
    mode: 'bus',
    colour: '#3a7bc4',
    stops: ['central-bus', 'hillcrest', 'villa-gate'],
    path: [via('central-bus'), { x: 120, z: -200 }, via('hillcrest'), via('villa-gate')],
    ring: false,
    service: { first: 360, last: 1380 },
    headwayMinutes: 20,
    speedKph: 28,
    accelMinutes: 0.3,
    dwellMinutes: 0.5,
    platforms: { 'central-bus': ['3', '4'] },
    fare: 'bus',
    cars: 1,
  },
  {
    id: 'bus-7',
    name: '7 Airport',
    mode: 'bus',
    colour: '#d08a1e',
    stops: ['central-bus', 'tower-quay', 'airport-parkway', 'airport-terminal'],
    path: [
      via('central-bus'),
      via('tower-quay'),
      { x: 800, z: 160 },
      via('airport-parkway'),
      via('airport-terminal'),
    ],
    ring: false,
    service: { first: 240, last: 1500 },
    headwayMinutes: 30,
    speedKph: 40,
    accelMinutes: 0.3,
    dwellMinutes: 0.5,
    platforms: { 'central-bus': ['5', '6'] },
    fare: 'bus',
    cars: 1,
  },
  {
    id: 'bus-n',
    name: 'N Night bus',
    mode: 'bus',
    colour: '#5a4fa8',
    stops: ['lampside', 'central-bus', 'block-gate', 'larkhill'],
    path: [via('lampside'), via('central-bus'), via('block-gate'), via('larkhill')],
    ring: false,
    service: { first: 1380, last: 1740 },
    headwayMinutes: 30,
    speedKph: 30,
    accelMinutes: 0.3,
    dwellMinutes: 0.5,
    platforms: { 'central-bus': ['7', '8'] },
    fare: 'night-bus',
    cars: 1,
  },
  {
    id: 'loop',
    name: LOOP_ROUTE.name,
    mode: 'bus',
    colour: '#8a6d3b',
    stops: LOOP_ROUTE.stops.map((kerb) => kerb.id),
    path: LOOP_ROUTE.stops.map((kerb) => ({ x: kerb.x, z: kerb.z })),
    ring: true,
    service: { first: LOOP_ROUTE.firstMinute, last: LOOP_ROUTE.lastMinute },
    headwayMinutes: LOOP_ROUTE.headwayMinutes,
    speedKph: LOOP_ROUTE.speedKph,
    accelMinutes: 0,
    dwellMinutes: LOOP_ROUTE.dwellMinutes,
    platforms: {},
    fare: 'loop',
    cars: 1,
  },
  {
    id: 'ferry-river',
    name: 'River Ferry',
    mode: 'ferry',
    colour: '#1f8a9a',
    stops: ['harbour-pier', 'tower-quay-steps', 'old-lanes-landing', 'the-green-landing'],
    path: [
      via('harbour-pier'),
      { x: 500, z: 300 },
      via('tower-quay-steps'),
      { x: 300, z: 280 },
      { x: 120, z: 400 },
      via('old-lanes-landing'),
      { x: -220, z: 400 },
      via('the-green-landing'),
    ],
    ring: false,
    service: { first: 420, last: 1320 },
    headwayMinutes: 30,
    speedKph: 18,
    accelMinutes: 1,
    dwellMinutes: 3,
    platforms: { 'harbour-pier': ['A', 'A'] },
    fare: 'river-ferry',
    cars: 1,
  },
  {
    id: 'ferry-coast',
    name: 'Saltmere Ferry',
    mode: 'ferry',
    colour: '#16607a',
    stops: ['harbour-pier', 'saltmere-pier'],
    path: [via('harbour-pier'), { x: 900, z: 700 }, { x: 3000, z: 0 }, via('saltmere-pier')],
    ring: false,
    service: { first: 480, last: 1080 },
    headwayMinutes: 300,
    fixedDepartures: [480, 780, 1080],
    speedKph: 30,
    accelMinutes: 2,
    dwellMinutes: 3,
    runMinutes: { 'harbour-pier>saltmere-pier': 150 },
    platforms: { 'harbour-pier': ['B', 'B'], 'saltmere-pier': ['B', 'B'] },
    fare: 'coast-ferry',
    cars: 1,
  },
];

const LINE_BY_ID: ReadonlyMap<string, TailwayLine> = new Map(
  TAILWAY_LINES.map((line) => [line.id, line]),
);

/** A line by id, or undefined. */
export function tailwayLine(id: string): TailwayLine | undefined {
  return LINE_BY_ID.get(id);
}

/** Every line that calls at a stop. */
export function tailwayLinesAt(stopId: string): readonly TailwayLine[] {
  return TAILWAY_LINES.filter((line) => line.stops.includes(stopId));
}
