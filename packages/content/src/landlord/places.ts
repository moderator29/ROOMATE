/**
 * Where the Landlord's office and house stand in the world, and how they
 * join it: the same five tables as the showcase homes (`homes/places.ts`),
 * each spread into the world's own table by one line there.
 *
 * The ids build on the districts `homes/places.ts` declares, because
 * `city/places.ts` imports this file.
 */

import type { InteriorDef } from '../apartment/types.js';
import type { PortalDef } from '../building/types.js';
import type { InteriorSetting } from '../building/surround.js';
import type { DestinationEntry } from '../destinations.js';
import { LARKHILL_CLOSE, TOWER_QUAY } from '../homes/places.js';
import { LANDLORD_HOME, LANDLORD_HOME_DOOR } from './home.js';
import { KEYHOLE_DOOR, KEYHOLE_LETTINGS } from './office.js';

/** Facing north, in the radians the simulation uses: 0 is +Z. */
const NORTH = Math.PI;

/**
 * Keyhole Lettings, at the foot of Tower Quay, among the developers and
 * the money. It is reached by Go, the way the quay's homes are: a Market
 * Row shopfront would need its own lot in the Row's four-kilobyte street
 * data, which is the city lane's to spend.
 */
export const KEYHOLE_PLACE = `${TOWER_QUAY}/keyhole-lettings`;
/** Number 9, Fern Close: one storey, one home, so the home is the building. */
export const LANDLORD_HOME_PLACE = `${LARKHILL_CLOSE}/number-9`;

export const LANDLORD_PLACES = [
  {
    id: KEYHOLE_PLACE,
    name: 'Keyhole Lettings',
    line: 'Flats to let in the window, keys on hooks.',
    position: { x: -40, y: 0, z: 0 },
    size: { width: KEYHOLE_LETTINGS.width, depth: KEYHOLE_LETTINGS.depth },
    arrival: { x: KEYHOLE_DOOR.x, z: KEYHOLE_DOOR.z, facing: NORTH },
    status: 'open',
  },
  {
    id: LANDLORD_HOME_PLACE,
    name: 'Number 9, Fern Close',
    line: 'Neat as a ledger. The Landlord lives here.',
    position: { x: -24, y: 0, z: 0 },
    size: { width: LANDLORD_HOME.width, depth: LANDLORD_HOME.depth },
    arrival: { x: LANDLORD_HOME_DOOR.x, z: LANDLORD_HOME_DOOR.z, facing: NORTH },
    status: 'open',
  },
] as const;

export const LANDLORD_INTERIORS: Readonly<Record<string, InteriorDef>> = {
  [KEYHOLE_PLACE]: KEYHOLE_LETTINGS,
  [LANDLORD_HOME_PLACE]: LANDLORD_HOME,
};

/** Neither street is walkable from inside yet, so each door says so and Go takes you out. */
export const LANDLORD_PORTALS: readonly PortalDef[] = [
  {
    id: 'keyhole-out',
    from: KEYHOLE_PLACE,
    objectId: 'keyhole-door-street',
    kind: 'door',
    to: null,
    label: 'Out to the quay',
    shutLine: 'The quay is still being paved. Go takes you out.',
    seconds: 0,
  },
  {
    id: 'number-9-out',
    from: LANDLORD_HOME_PLACE,
    objectId: 'landlord-home-door-street',
    kind: 'door',
    to: null,
    label: 'Out to the close',
    shutLine: 'The close is still being planted. Go takes you out.',
    seconds: 0,
  },
];

export const LANDLORD_SETTINGS: Readonly<Record<string, InteriorSetting>> = {
  [KEYHOLE_LETTINGS.id]: { storey: 0, landmark: 'number-14', street: 'south' },
  [LANDLORD_HOME.id]: { storey: 0, landmark: 'number-14', street: 'south' },
};

export const LANDLORD_DESTINATIONS: readonly DestinationEntry[] = [
  {
    place: KEYHOLE_PLACE,
    purpose: 'home',
    prominence: 'local',
    hours: 'always',
    activities: ['See the Landlord', 'Read the listings'],
    keywords: ['landlord', 'lettings', 'rent', 'office', 'flats to let'],
  },
  {
    place: LANDLORD_HOME_PLACE,
    purpose: 'home',
    prominence: 'local',
    hours: 'always',
    activities: ['Look round'],
    keywords: ['landlord', 'house', 'home', 'fern close'],
  },
];
