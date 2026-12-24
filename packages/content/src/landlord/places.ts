/**
 * Where the Landlord's office and house stand in the world, and how they
 * join it: the same five tables as the showcase homes (`homes/places.ts`),
 * each spread into the world's own table by one line there.
 *
 * The ids build on the districts `homes/places.ts` declares, because
 * `city/places.ts` imports this file.
 */

import type { PortalDef } from '../building/types.js';
import type { InteriorSetting } from '../building/surround.js';
import type { DestinationEntry } from '../destinations.js';
import { PORTAL_TIMING } from '../building/timing.js';
import { FERN_CLOSE_DOORS } from '../homes/fern-close-ground.js';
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

/** His own front door opens on the close, as his neighbours' do. The office's is a street door (`building/streetDoors.ts`). */
export const LANDLORD_PORTALS: readonly PortalDef[] = [
  {
    id: 'number-9-out',
    from: LANDLORD_HOME_PLACE,
    objectId: 'landlord-home-door-street',
    kind: 'door',
    to: LARKHILL_CLOSE,
    label: 'Out to Fern Close',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'fern-close-into-number-9',
    from: LARKHILL_CLOSE,
    objectId: FERN_CLOSE_DOORS.number9,
    kind: 'door',
    to: LANDLORD_HOME_PLACE,
    label: 'Into Number 9',
    seconds: PORTAL_TIMING.door,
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
