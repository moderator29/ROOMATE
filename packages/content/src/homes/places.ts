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
import type { PortalDef } from '../building/types.js';
import type { InteriorSetting } from '../building/surround.js';
import type { DestinationEntry } from '../destinations.js';
import { TERN_12A_DOOR, TERN_HOUSE_12A } from './tern-house-12a.js';

/** Facing north, in the radians the simulation uses: 0 is +Z. */
const NORTH = Math.PI;

/** `SEED_CITY`, spelled out (see above). */
const CITY = 'mainland/riverside';

/** Tower Quay: tall, glassy, river light (`docs/design/STREETS.md`). */
export const TOWER_QUAY = `${CITY}/tower-quay`;
export const TERN_BLOCK = `${TOWER_QUAY}/block-a`;
export const TERN_HOUSE = `${TERN_BLOCK}/tern-house`;
export const TERN_TWELFTH = `${TERN_HOUSE}/f12`;
export const TERN_12A = `${TERN_TWELFTH}/12a`;

/**
 * The rows the world graph reads, in the shape `SeedPlace` declares.
 *
 * Tower Quay sits across the river from Market Row, which is a cab ride:
 * travel prices it from these positions. Only the home itself is a
 * destination (`venue.kind: 'home'` puts it in the Go sheet's Homes); the
 * block, the tower and the floor are its address.
 */
export const HOME_PLACES = [
  {
    id: TOWER_QUAY,
    name: 'Tower Quay',
    line: 'Tall glass, river light, and lifts that talk.',
    position: { x: 420, y: 0, z: -60 },
    size: { width: 220, depth: 160 },
    arrival: { x: 0, z: 0, facing: NORTH },
    status: 'listed',
  },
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
    id: TERN_HOUSE,
    name: 'Tern House',
    line: 'Twenty floors of studios over the river.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 24, depth: 18 },
    arrival: { x: 0, z: 10, facing: NORTH },
    status: 'listed',
  },
  {
    id: TERN_TWELFTH,
    name: 'Twelfth floor',
    line: 'Six studios and a view either way.',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 24, depth: 18 },
    arrival: { x: 0, z: 0, facing: NORTH },
    status: 'listed',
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
] as const;

/** The interiors standing at those places. */
export const HOME_INTERIORS: Readonly<Record<string, InteriorDef>> = {
  [TERN_12A]: TERN_HOUSE_12A,
};

/**
 * The front door. Tern House's lift lobby is Lane 10's shell and is not
 * built, so the door says so plainly and the Go sheet takes the player out.
 */
export const HOME_PORTALS: readonly PortalDef[] = [
  {
    id: 'tern-12a-out',
    from: TERN_12A,
    objectId: 'door-front',
    kind: 'door',
    to: null,
    label: 'Out to the lifts',
    shutLine: 'The lift lobby is being tiled. Go takes you out.',
    seconds: 0,
  },
];

/**
 * Twelve floors up. The landmark is Number 14 only because the surround
 * paints its storeys below from a Row building's colours; Tern House's own
 * facade arrives with Lane 10's tower.
 */
export const HOME_SETTINGS: Readonly<Record<string, InteriorSetting>> = {
  [TERN_HOUSE_12A.id]: { storey: 12, landmark: 'number-14', street: 'north' },
};

/**
 * The map's registry rows (`destinations.ts`, Lane 15). Activities name only
 * what works today: walking the home and the balcony. Sleeping and cooking
 * join when a home's furniture is usable outside Flat 3B.
 */
export const HOME_DESTINATIONS: readonly DestinationEntry[] = [
  {
    place: TOWER_QUAY,
    purpose: 'area',
    mark: 'district',
    prominence: 'landmark',
    hours: 'always',
    activities: [],
    keywords: ['district', 'towers', 'river', 'apartments'],
  },
  {
    place: TERN_12A,
    purpose: 'home',
    prominence: 'local',
    hours: 'always',
    activities: ['Look round', 'Balcony over the river'],
    keywords: ['home', 'studio', 'apartment', 'tower', 'balcony'],
  },
];
