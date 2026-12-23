/**
 * Where the showcase homes stand in the world, and how they join it.
 *
 * Three small tables, each spread into the world's own table by one line
 * there: the place rows (`city/places.ts`), the interiors and the portals
 * (`building/index.ts`), and the surround setting (`building/surround.ts`).
 * Everything else about a home lives here, in Lane 26's folder.
 *
 * The ids are written out rather than built from `SEED_CITY` because
 * `city/places.ts` imports this file; `homes.test.ts` checks they agree.
 */

import type { InteriorDef } from '../apartment/types.js';
import { withEvening } from './homeEvening.js';
import type { PortalDef } from '../building/types.js';
import type { InteriorSetting } from '../building/surround.js';
import type { DestinationEntry } from '../destinations.js';
import { FERN_CLOSE_ARRIVAL, FERN_CLOSE_DOORS, FERN_CLOSE_GROUND } from './fern-close-ground.js';
import { GLASSHOUSE, GLASSHOUSE_DOOR } from './glasshouse.js';
import { DUPLEX_DOOR, DUPLEX_GROUND, DUPLEX_UPPER } from './larkhill-duplex.js';
import { LOFT_3B } from './loft-3b.js';
import { TERN_12A_DOOR, TERN_HOUSE_12A } from './tern-house-12a.js';
import { TERN_LANDING_12, TERN_LOBBY, TERN_LOBBY_DOOR } from './tern-house-tower.js';
import type { LiftStopDef } from '../building/lift.js';

/**
 * How long Tern House's crossings take. Twelve floors in a fast tower lift
 * is the doors, the wait and a smooth run; the stair is the long way round,
 * kept under the four seconds every crossing in the game is held to.
 */
const DOOR_SECONDS = 0.55;
const LIFT_SECONDS = 2.8;
const STAIR_SECONDS = 3.8;

/** Facing north, in the radians the simulation uses: 0 is +Z. */
const NORTH = Math.PI;

/** `SEED_CITY`, spelled out (see above). */
const CITY = 'mainland/riverside';

/** Tower Quay: tall, glassy, river light (`docs/design/STREETS.md`). */
export const TOWER_QUAY = `${CITY}/tower-quay`;
export const TERN_BLOCK = `${TOWER_QUAY}/block-a`;
export const TERN_HOUSE_PLACE = `${TERN_BLOCK}/tern-house`;
export const TERN_TWELFTH = `${TERN_HOUSE_PLACE}/f12`;
export const TERN_12A = `${TERN_TWELFTH}/12a`;

/** Larkhill: quiet, modern, new (`STREETS.md`); centre as the rail plan has it. */
export const LARKHILL = `${CITY}/larkhill`;
export const LARKHILL_CLOSE = `${LARKHILL}/fern-close`;
/** A bungalow is one building and one home, so the home is the building. */
export const GLASSHOUSE_PLACE = `${LARKHILL_CLOSE}/glasshouse`;
/** Number 4: a duplex is one building of two floors, a home on each. */
export const NUMBER_4 = `${LARKHILL_CLOSE}/number-4`;
export const NUMBER_4_GROUND = `${NUMBER_4}/f0`;
export const NUMBER_4_UPPER = `${NUMBER_4}/f1`;
/** East, in the radians the simulation uses. */
const EAST = Math.PI / 2;

/**
 * The rows the world graph reads, in the shape `SeedPlace` declares.
 *
 * Tower Quay itself is the riverside layout's district (`city/places.ts`);
 * the block sits in it, across the river from Market Row, which is a cab
 * ride: travel prices it from these positions. Only the home itself is a
 * destination (`venue.kind: 'home'` puts it in the Go sheet's Homes); the
 * block, the tower and the floor are its address.
 */
export const HOME_PLACES = [
  {
    id: TERN_BLOCK,
    name: 'The quay block',
    line: 'Towers round a planted court by the water.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 60, depth: 40 },
    arrival: { x: 0, z: 14, facing: NORTH },
    status: 'listed',
  },
  {
    id: TERN_HOUSE_PLACE,
    name: 'Tern House',
    line: 'Seventeen floors of flats, a desk, two lifts.',
    position: { x: -TERN_LOBBY.width / 2, y: 0, z: -TERN_LOBBY.depth / 2 },
    size: { width: TERN_LOBBY.width, depth: TERN_LOBBY.depth },
    /* Just inside the street doors, looking at the desk and the gates. */
    arrival: { x: TERN_LOBBY_DOOR.x, z: TERN_LOBBY_DOOR.z, facing: NORTH },
    status: 'open',
  },
  {
    id: TERN_TWELFTH,
    name: 'Tern House, twelfth floor',
    line: 'Three doors this side, the lifts, the stair.',
    position: { x: -TERN_LANDING_12.width / 2, y: 36, z: -TERN_LANDING_12.depth / 2 },
    size: { width: TERN_LANDING_12.width, depth: TERN_LANDING_12.depth },
    arrival: { x: 2.0, z: 1.6, facing: NORTH },
    status: 'open',
  },
  {
    id: TERN_12A,
    name: 'Studio 12A, Tern House',
    line: 'One bright room, a balcony, and the river.',
    position: { x: -TERN_HOUSE_12A.width / 2, y: 0, z: -TERN_HOUSE_12A.depth / 2 },
    size: { width: TERN_HOUSE_12A.width, depth: TERN_HOUSE_12A.depth },
    /* Just inside the front door, looking into the room. */
    arrival: { x: TERN_12A_DOOR.x, z: TERN_12A_DOOR.z, facing: NORTH },
    status: 'open',
    venue: { kind: 'home', ref: TERN_HOUSE_12A.id },
  },
  {
    id: LARKHILL_CLOSE,
    name: 'Fern Close',
    line: 'A leafy close: a bungalow, a duplex, hedges and drives.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: FERN_CLOSE_GROUND.width, depth: FERN_CLOSE_GROUND.depth },
    /* On the pavement at the foot of Glasshouse's path, looking at the house. */
    arrival: { x: FERN_CLOSE_ARRIVAL.x, z: FERN_CLOSE_ARRIVAL.z, facing: NORTH },
    status: 'open',
  },
  {
    id: GLASSHOUSE_PLACE,
    name: 'Glasshouse, Fern Close',
    line: 'Glass on the garden, a fire, a long table.',
    position: { x: -GLASSHOUSE.width / 2, y: 0, z: -GLASSHOUSE.depth / 2 },
    size: { width: GLASSHOUSE.width, depth: GLASSHOUSE.depth },
    /* Just inside the front door, looking down the hall. */
    arrival: { x: GLASSHOUSE_DOOR.x, z: GLASSHOUSE_DOOR.z, facing: EAST },
    status: 'open',
    venue: { kind: 'home', ref: GLASSHOUSE.id },
  },
  {
    id: NUMBER_4,
    name: 'Number 4, Fern Close',
    line: 'Two floors, a stair, a table for six.',
    position: { x: 22, y: 0, z: 0 },
    size: { width: DUPLEX_GROUND.width, depth: DUPLEX_GROUND.depth },
    arrival: { x: 0, z: 8, facing: NORTH },
    status: 'listed',
  },
  {
    id: NUMBER_4_GROUND,
    name: 'Number 4, Fern Close',
    line: 'An oak kitchen, the long table, the stair up.',
    position: { x: -DUPLEX_GROUND.width / 2, y: 0, z: -DUPLEX_GROUND.depth / 2 },
    size: { width: DUPLEX_GROUND.width, depth: DUPLEX_GROUND.depth },
    arrival: { x: DUPLEX_DOOR.x, z: DUPLEX_DOOR.z, facing: EAST },
    status: 'open',
    venue: { kind: 'home', ref: DUPLEX_GROUND.id },
  },
  {
    id: NUMBER_4_UPPER,
    name: 'Number 4, upstairs',
    line: 'Three bedrooms, a snug and a study.',
    position: { x: -DUPLEX_UPPER.width / 2, y: 3, z: -DUPLEX_UPPER.depth / 2 },
    size: { width: DUPLEX_UPPER.width, depth: DUPLEX_UPPER.depth },
    arrival: { x: 1.85, z: 4.4, facing: EAST },
    status: 'open',
  },
] as const;

/** The interiors standing at those places. */
export const HOME_INTERIORS: Readonly<Record<string, InteriorDef>> = withEvening({
  [TERN_12A]: TERN_HOUSE_12A,
  [TERN_HOUSE_PLACE]: TERN_LOBBY,
  [TERN_TWELFTH]: TERN_LANDING_12,
  [GLASSHOUSE_PLACE]: GLASSHOUSE,
  [NUMBER_4_GROUND]: DUPLEX_GROUND,
  [NUMBER_4_UPPER]: DUPLEX_UPPER,
});

/**
 * The front door. Tern House's lift lobby is Lane 10's shell and is not
 * built, so the door says so plainly and the Go sheet takes the player out.
 */
/**
 * The ground outside the homes: a place a player walks that is not itself a
 * home, so it is furnished by the street and not held to a home's rules.
 */
export const HOME_GROUNDS: Readonly<Record<string, InteriorDef>> = {
  [LARKHILL_CLOSE]: FERN_CLOSE_GROUND,
};

export const HOME_PORTALS: readonly PortalDef[] = [
  {
    id: 'tern-12a-out',
    from: TERN_12A,
    objectId: 'door-front',
    kind: 'door',
    to: TERN_TWELFTH,
    label: 'Out to the corridor',
    seconds: DOOR_SECONDS,
  },
  {
    id: 'tern-12-into-12a',
    from: TERN_TWELFTH,
    objectId: 'door-12a',
    kind: 'door',
    to: TERN_12A,
    label: 'Into Studio 12A',
    seconds: DOOR_SECONDS,
  },
  {
    id: 'tern-12-12b',
    from: TERN_TWELFTH,
    objectId: 'door-12b',
    kind: 'door',
    to: null,
    label: 'Flat 12B',
    shutLine: 'A doormat that says "Not today". Nobody answers.',
    seconds: 0,
  },
  {
    id: 'tern-12-12c',
    from: TERN_TWELFTH,
    objectId: 'door-12c',
    kind: 'door',
    to: null,
    label: 'Flat 12C',
    shutLine: 'Music behind it. They are not getting up.',
    seconds: 0,
  },
  ...['lift-12-1', 'lift-12-2'].map((objectId): PortalDef => ({
    id: `tern-12-${objectId}-down`,
    from: TERN_TWELFTH,
    objectId,
    kind: 'lift',
    to: TERN_HOUSE_PLACE,
    lands: { turned: 30 },
    label: 'Lift to the lobby',
    note: 'Ground floor',
    seconds: LIFT_SECONDS,
  })),
  ...['lift-lobby-1', 'lift-lobby-2'].map((objectId): PortalDef => ({
    id: `tern-lobby-${objectId}-up`,
    from: TERN_HOUSE_PLACE,
    objectId,
    kind: 'lift',
    to: TERN_TWELFTH,
    label: 'Lift to twelve',
    note: 'Twelfth floor',
    seconds: LIFT_SECONDS,
  })),
  {
    id: 'tern-lobby-stair-up',
    from: TERN_HOUSE_PLACE,
    objectId: 'stair-core',
    kind: 'stair',
    to: TERN_TWELFTH,
    label: 'Stair up',
    note: 'Twelve floors up',
    seconds: STAIR_SECONDS,
  },
  {
    id: 'tern-12-stair-down',
    from: TERN_TWELFTH,
    objectId: 'door-stair-12',
    kind: 'stair',
    to: TERN_HOUSE_PLACE,
    label: 'Stair down',
    note: 'Twelve floors down',
    seconds: STAIR_SECONDS,
  },
  {
    id: 'tern-lobby-out',
    from: TERN_HOUSE_PLACE,
    objectId: 'tern-door-street',
    kind: 'door',
    to: null,
    label: 'Out to the quay',
    shutLine: 'The quay is still being paved. Go takes you out.',
    seconds: 0,
  },
  {
    id: 'glasshouse-out',
    from: GLASSHOUSE_PLACE,
    objectId: 'door-front',
    kind: 'door',
    to: LARKHILL_CLOSE,
    label: 'Out to Fern Close',
    seconds: DOOR_SECONDS,
  },
  {
    id: 'fern-close-into-glasshouse',
    from: LARKHILL_CLOSE,
    objectId: FERN_CLOSE_DOORS.glasshouse,
    kind: 'door',
    to: GLASSHOUSE_PLACE,
    label: 'Into Glasshouse',
    seconds: DOOR_SECONDS,
  },
  {
    id: 'fern-close-into-number-4',
    from: LARKHILL_CLOSE,
    objectId: FERN_CLOSE_DOORS.number4,
    kind: 'door',
    to: NUMBER_4_GROUND,
    label: 'Into Number 4',
    seconds: DOOR_SECONDS,
  },
  {
    id: 'number-4-out',
    from: NUMBER_4_GROUND,
    objectId: 'door-front',
    kind: 'door',
    to: LARKHILL_CLOSE,
    label: 'Out to Fern Close',
    seconds: DOOR_SECONDS,
  },
  {
    id: 'number-4-up',
    from: NUMBER_4_GROUND,
    objectId: 'stair-up',
    kind: 'stair',
    to: NUMBER_4_UPPER,
    label: 'Stair up',
    note: 'Upstairs',
    seconds: 1.2,
  },
  {
    id: 'number-4-down',
    from: NUMBER_4_UPPER,
    objectId: 'stair-down',
    kind: 'stair',
    to: NUMBER_4_GROUND,
    label: 'Stair down',
    note: 'Downstairs',
    seconds: 1.2,
  },
];

/**
 * Twelve floors up. The landmark is Number 14 only because the surround
 * paints its storeys below from a Row building's colours; Tern House's own
 * facade arrives with Lane 10's tower.
 */
export const HOME_SETTINGS: Readonly<Record<string, InteriorSetting>> = {
  /* The rebuilt home draws its own street outside its windows (`scene/home/StreetOutlook.tsx`). */
  [LOFT_3B.id]: { storey: 3, landmark: 'number-14', street: 'north', ownGrounds: true },
  [TERN_HOUSE_12A.id]: { storey: 12, landmark: 'number-14', street: 'north', view: 'boulevard' },
  [TERN_LOBBY.id]: { storey: 0, landmark: 'number-14', street: 'south', view: 'boulevard' },
  [TERN_LANDING_12.id]: { storey: 12, landmark: 'number-14', street: 'north', view: 'boulevard' },
  /* On the ground, street to the front. Lane 10's bungalow shell replaces the Row's terrace. */
  [GLASSHOUSE.id]: { storey: 0, landmark: 'number-14', street: 'south', view: 'duplex-row' },
  [DUPLEX_GROUND.id]: { storey: 0, landmark: 'number-14', street: 'south', view: 'duplex-row' },
  [DUPLEX_UPPER.id]: { storey: 1, landmark: 'number-14', street: 'south', view: 'duplex-row' },
  /* The close draws its own lane, sky and homes: nothing of the Row stands round it. */
  [FERN_CLOSE_GROUND.id]: {
    storey: 0,
    landmark: 'number-14',
    street: 'south',
    ownGrounds: true,
    openAir: true,
  },
};

/**
 * The map's registry rows (`destinations.ts`, Lane 15). Activities name only
 * what works today: walking the home and the balcony. Sleeping and cooking
 * join when a home's furniture is usable outside Flat 3B.
 */
export const HOME_DESTINATIONS: readonly DestinationEntry[] = [
  {
    place: TERN_12A,
    purpose: 'home',
    prominence: 'local',
    hours: 'always',
    activities: ['Look round', 'Balcony over the river'],
    keywords: ['home', 'studio', 'apartment', 'tower', 'balcony'],
  },
  {
    place: TERN_HOUSE_PLACE,
    purpose: 'home',
    prominence: 'local',
    hours: 'always',
    activities: ['Ride the lift', 'Sit in the lobby'],
    keywords: ['tower', 'lobby', 'lift', 'apartments', 'tern house'],
  },

  {
    place: GLASSHOUSE_PLACE,
    purpose: 'home',
    prominence: 'local',
    hours: 'always',
    activities: ['Look round', 'Fire and garden glass'],
    keywords: ['home', 'bungalow', 'house', 'garden', 'glass'],
  },
  {
    place: NUMBER_4_GROUND,
    purpose: 'home',
    prominence: 'local',
    hours: 'always',
    activities: ['Look round', 'Up the stair'],
    keywords: ['home', 'duplex', 'house', 'family', 'stair'],
  },
];

/**
 * Every showcase home as a player knows it: the place they travel to, and
 * every floor's interior. A one-floor home has one.
 */
export const SHOWCASE_HOMES: readonly {
  readonly entry: string;
  readonly floors: readonly InteriorDef[];
}[] = [
  { entry: TERN_12A, floors: [TERN_HOUSE_12A] },
  { entry: GLASSHOUSE_PLACE, floors: [GLASSHOUSE] },
  { entry: NUMBER_4_GROUND, floors: [DUPLEX_GROUND, DUPLEX_UPPER] },
];

/**
 * Tern House's lift panel, top floor first: the floors the lift opens onto
 * are the lobby and the twelfth; the rest are people's homes, and say so.
 */
export const TERN_LIFT_STOPS: readonly LiftStopDef[] = [
  ...Array.from({ length: 17 }, (_, index): LiftStopDef => {
    const level = 17 - index;
    if (level === 12) {
      return { level, plate: '12', name: 'Twelfth floor', place: TERN_TWELFTH };
    }
    return {
      level,
      plate: String(level),
      name: `Floor ${level}`,
      place: null,
      shutLine: 'Residents of that floor only. Your fob says twelve.',
    };
  }),
  { level: 0, plate: 'G', name: 'Lobby', place: TERN_HOUSE_PLACE },
];

/**
 * How Tern House's cars run on the shared lift machine: a tower's express
 * cars, so the twelfth floor is a ride you watch count, not a wait.
 */
export const TERN_LIFT_TUNING = {
  speed: 7,
  accel: 2.4,
  doorTime: 1,
  dwell: 2,
  chimeLead: 0.7,
} as const;

/** Tern House floor to floor, metres. */
export const TERN_STOREY = 3;

/** What the display over each car's doors reads, by the lift object's id. */
export const TERN_LIFT_INDICATORS: Readonly<Record<string, string>> = {
  'lift-lobby-1': 'G',
  'lift-lobby-2': 'G',
  'lift-12-1': '12',
  'lift-12-2': '12',
};
