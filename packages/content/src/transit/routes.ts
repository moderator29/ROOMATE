/**
 * The Loop: one shared vehicle, a fixed route, stops and a timetable.
 *
 * The cheap, slow way across Market Row. It runs a ring of seven kerbs past
 * the places that already exist, so a stop is never a pin with nothing
 * behind it: every one of them is somewhere a raccoon can walk into.
 *
 * Stop names, the route's name and the kerbs are all ours. No real transit
 * network, operator or landmark is named here or ever may be.
 *
 * Coordinates are district metres, the same ones `packages/world`'s district
 * layout uses, so a stop and the building it serves agree without a second
 * table to keep in step.
 */

import {
  CLOTHING_STALL,
  CORNER_SHOP,
  GROCER,
  HARDWARE_STALL,
  HOME_BUILDING,
  LAMPSIDE,
  MARKET_BUILDING,
  MARKET_ROW_ANCHORS,
  SHOP_ANCHORS,
  SHOWROOM,
  THE_GREEN,
} from '../city/places.js';

export interface TransitStop {
  readonly id: string;
  /** Player-facing. Two or three words, ours, and no landmark anywhere. */
  readonly name: string;
  /** The kerb itself, in district metres. */
  readonly x: number;
  readonly z: number;
  /** The place a rider is at when they step off here. */
  readonly placeId: string;
}

/**
 * Where the player stands to leave: the kerb outside their own door.
 *
 * Two metres out from the building line, which is the pavement in
 * `MARKET_ROW.grid`, so a vehicle pulling in has somewhere to pull in to.
 */
export const HOME_KERB: TransitStop = {
  id: 'block-gate',
  name: 'Block Gate',
  x: MARKET_ROW_ANCHORS.home.x + 4,
  z: MARKET_ROW_ANCHORS.home.z + 6,
  placeId: HOME_BUILDING,
};

export interface TransitRoute {
  readonly id: string;
  /** Player-facing. The lexicon's name for the shared service. */
  readonly name: string;
  /** One short line: what it is, in twelve words or fewer. */
  readonly line: string;
  /** In order, and a ring: the last stop is followed by the first. */
  readonly stops: readonly TransitStop[];
  /** Sim minutes between one departure and the next. */
  readonly headwayMinutes: number;
  /** First and last departure from the first stop, as a sim minute of day. */
  readonly firstMinute: number;
  readonly lastMinute: number;
  /** How long it stands at each kerb, in sim minutes. */
  readonly dwellMinutes: number;
  /** Rolling speed between kerbs. Slower than a Flag, and that is the point. */
  readonly speedKph: number;
  /** The vehicle that runs it, by `VehicleKind` id. */
  readonly vehicleKindId: 'coach';
}

export const LOOP_ROUTE: TransitRoute = {
  id: 'the-loop',
  name: 'the Loop',
  line: 'Seven kerbs, one fare, every twenty minutes.',
  stops: [
    HOME_KERB,
    {
      id: 'late-corner',
      name: 'Late Corner',
      x: SHOP_ANCHORS.cornerShop.x + 3,
      z: SHOP_ANCHORS.cornerShop.z + 5,
      placeId: CORNER_SHOP,
    },
    {
      id: 'crate-steps',
      name: 'Crate Steps',
      x: SHOP_ANCHORS.grocer.x + 2,
      z: SHOP_ANCHORS.grocer.z + 5,
      placeId: GROCER,
    },
    {
      id: 'thread-corner',
      name: 'Thread Corner',
      x: SHOP_ANCHORS.clothingStall.x + 3,
      z: SHOP_ANCHORS.clothingStall.z + 5,
      placeId: CLOTHING_STALL,
    },
    {
      id: 'hall-steps',
      name: 'Hall Steps',
      x: MARKET_ROW_ANCHORS.market.x - 5,
      z: MARKET_ROW_ANCHORS.market.z + 7,
      placeId: MARKET_BUILDING,
    },
    {
      id: 'works-end',
      name: 'Works End',
      x: SHOP_ANCHORS.hardwareStall.x + 2,
      z: SHOP_ANCHORS.hardwareStall.z - 5,
      placeId: HARDWARE_STALL,
    },
    {
      id: 'long-room-gate',
      name: 'Long Room Gate',
      x: SHOP_ANCHORS.showroom.x + 3,
      z: SHOP_ANCHORS.showroom.z - 5,
      placeId: SHOWROOM,
    },
  ],
  headwayMinutes: 20,
  firstMinute: 360,
  lastMinute: 1380,
  dwellMinutes: 0.5,
  speedKph: 18,
  vehicleKindId: 'coach',
};

export const TRANSIT_ROUTES: readonly TransitRoute[] = [LOOP_ROUTE];

/** Which services can take a raccoon to a place. Walking is always one. */
export type ServiceId = 'walk' | 'flag' | 'loop';

export interface KerbDestination {
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer: what is there, not that it is coming. */
  readonly line: string;
  readonly placeId: string;
  readonly x: number;
  readonly z: number;
  /**
   * The paid services that reach it. Empty means nothing runs there yet,
   * which the screen says in one honest line rather than hiding the place.
   */
  readonly served: readonly Exclude<ServiceId, 'walk'>[];
  /** False for somewhere only listed on the map: no walking there either. */
  readonly walkable: boolean;
}

/**
 * Everywhere the Kerb will take you, and two places it will not.
 *
 * The two refusals are deliberate and they are the honest kind: Lampside and
 * The Green are `listed` in `city/places.ts` — real pins, named, with a line
 * saying what they are — and no service reaches them until they are built.
 */
/** What is at each kerb, in twelve words or fewer. One line each, no filler. */
const KERB_LINES: Readonly<Record<string, string>> = {
  'late-corner': 'The late shop, open when nothing else is.',
  'crate-steps': 'The grocer. Vegetables, and a queue.',
  'thread-corner': 'Second-hand clothes, on a rail, out front.',
  'hall-steps': 'The market hall, and everything inside it.',
  'works-end': 'Hardware. Buckets, nails, and a kettle.',
  'long-room-gate': 'Furniture nobody could carry home.',
};

export const KERB_DESTINATIONS: readonly KerbDestination[] = [
  ...LOOP_ROUTE.stops.slice(1).map(
    (stop): KerbDestination => ({
      id: stop.id,
      name: stop.name,
      line: KERB_LINES[stop.id] ?? stop.name,
      placeId: stop.placeId,
      x: stop.x,
      z: stop.z,
      served: ['flag', 'loop'],
      walkable: true,
    }),
  ),
  {
    id: 'row-end',
    name: 'Row End',
    line: 'The far end of the Row, past the stalls.',
    placeId: LOOP_ROUTE.stops[4]?.placeId ?? HOME_KERB.placeId,
    x: 96,
    z: -44,
    served: ['flag'],
    walkable: true,
  },
  {
    id: 'lampside',
    name: 'Lampside',
    line: 'The next district over. Nothing runs there yet.',
    placeId: LAMPSIDE,
    x: 0,
    z: 0,
    served: [],
    walkable: false,
  },
  {
    id: 'the-green',
    name: 'The Green',
    line: 'Parkland across the city. Nothing runs there yet.',
    placeId: THE_GREEN,
    x: 0,
    z: 0,
    served: [],
    walkable: false,
  },
];

export function stopById(id: string): TransitStop | undefined {
  return LOOP_ROUTE.stops.find((stop) => stop.id === id);
}

export function destinationById(id: string): KerbDestination | undefined {
  return KERB_DESTINATIONS.find((place) => place.id === id);
}
