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
  MARKET_BUILDING,
  MARKET_ROW_ANCHORS,
  SEED_CITY,
  SEED_PLACES,
  SHOP_ANCHORS,
  SHOWROOM,
  type SeedPlace,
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
 * On the north pavement of `street-e2`, just inside the kerb edge. That
 * street's centre line is z 26 and it is 18 m wide with 2.4 m pavements
 * (`MARKET_ROW.grid`), so the block edge is z 17, the kerb edge z 19.4, and
 * the stop stands at z 19. It was at z 26, on the centre line, so the
 * Loop stopped in the middle of the road (found by Lane 15, 14 December).
 */
/**
 * The pavement lines the Loop's kerbs stand on, in district metres: just
 * inside the kerb edge of the street, never in the carriageway or a
 * junction. `street-e2`'s centre is z 26 and `street-e1`'s is z -26; each
 * street is 18 m wide with 2.4 m pavements (`MARKET_ROW.grid`), so the
 * kerb edges are 6.6 m from the centre and a stop stands 0.4 m inside one.
 * A test checks every kerb against the generated streets.
 */
const KERB_LINE = {
  northOfE2: 19,
  southOfE2: 33,
  northOfE1: -19,
} as const;

export const HOME_KERB: TransitStop = {
  id: 'block-gate',
  name: 'Block Gate',
  x: MARKET_ROW_ANCHORS.home.x + 4,
  /* Across the road from the door: the near kerb is where the player's own
     vehicles stand (DECISIONS, 15 December, MKT-051). */
  z: KERB_LINE.southOfE2,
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
      /* The far kerb, so the player's own row outside Number 14 is clear. */
      z: KERB_LINE.southOfE2,
      placeId: CORNER_SHOP,
    },
    {
      id: 'crate-steps',
      name: 'Crate Steps',
      /* West of the junction, so the coach never stands across the crossing. */
      x: SHOP_ANCHORS.grocer.x - 8,
      z: KERB_LINE.northOfE2,
      placeId: GROCER,
    },
    {
      id: 'thread-corner',
      name: 'Thread Corner',
      /* Past the stall, a clear 14 m from Block Gate. */
      x: SHOP_ANCHORS.clothingStall.x - 6,
      z: KERB_LINE.northOfE2,
      placeId: CLOTHING_STALL,
    },
    {
      id: 'hall-steps',
      name: 'Hall Steps',
      x: MARKET_ROW_ANCHORS.market.x - 5,
      z: KERB_LINE.northOfE1,
      placeId: MARKET_BUILDING,
    },
    {
      id: 'works-end',
      name: 'Works End',
      /* East of the junction, on the pavement rather than its centre line. */
      x: SHOP_ANCHORS.hardwareStall.x + 14,
      z: KERB_LINE.northOfE2,
      placeId: HARDWARE_STALL,
    },
    {
      id: 'long-room-gate',
      name: 'Long Room Gate',
      x: SHOP_ANCHORS.showroom.x + 3,
      z: KERB_LINE.southOfE2,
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
 * Everywhere the Kerb will take you, and the places it will not yet.
 *
 * Derived, never declared: the Loop's own kerbs, each described by the line
 * of the place it serves (`city/places.ts`), and every district of the city
 * that is `listed` there. A district is refused honestly — named, with its
 * own line, and nothing offered — until it is built. The destination
 * registry (`destinations.ts`, Lane 15) is the one list of places; this is a
 * view of it for the kerb, so the two can never disagree.
 *
 * Coordinates are district metres for the kerbs. A listed district stands at
 * its city position, which is the same frame: Market Row's origin is the
 * city's origin (`docs/design/TRAIN.md` §4).
 */
const PLACE_BY_ID: ReadonlyMap<string, SeedPlace> = new Map(
  SEED_PLACES.map((place) => [place.id, place]),
);

export const KERB_DESTINATIONS: readonly KerbDestination[] = [
  ...LOOP_ROUTE.stops.slice(1).map((stop): KerbDestination => ({
    id: stop.id,
    name: stop.name,
    line: PLACE_BY_ID.get(stop.placeId)?.line ?? stop.name,
    placeId: stop.placeId,
    x: stop.x,
    z: stop.z,
    served: ['flag', 'loop'],
    walkable: true,
  })),
  ...SEED_PLACES.filter(
    (place) =>
      place.status === 'listed' &&
      place.id.startsWith(`${SEED_CITY}/`) &&
      place.id.split('/').length === SEED_CITY.split('/').length + 1,
  ).map((place): KerbDestination => ({
    id: place.id.split('/').pop() ?? place.id,
    name: place.name,
    line: place.line,
    placeId: place.id,
    x: place.position.x,
    z: place.position.z,
    served: [],
    walkable: false,
  })),
];

export function stopById(id: string): TransitStop | undefined {
  return LOOP_ROUTE.stops.find((stop) => stop.id === id);
}

export function destinationById(id: string): KerbDestination | undefined {
  return KERB_DESTINATIONS.find((place) => place.id === id);
}
