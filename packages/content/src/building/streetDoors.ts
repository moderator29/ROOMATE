/**
 * The front doors of places the city has no street to yet.
 *
 * A place reached by a journey from the map still has a front door, and
 * a door he can see is a door he can walk out of. Outside it there is no
 * pavement to stand on, so stepping out is setting off: the same free walk
 * home that Go offers from there, by the same minutes, as far as the cab
 * stop on the Row. It is never quicker or cheaper than Go: the train and the
 * cab are taken there and paid for there.
 *
 * Taken by walking through and by nothing else: no key, no prompt.
 */

import {
  AIRPORT,
  GLASSWHARF,
  KEYTURN_PLACE,
  SEED_DISTRICT,
  SHORT_LEASE_SHOWROOM_PLACE,
} from '../city/places.js';
import { AIRPORT_DOOR_ID, AIRPORT_RAIL_DOOR } from '../flight/terminal.js';
import { FERN_CLOSE_GATE } from '../homes/fern-close-ground.js';
import { LARKHILL_CLOSE, TERN_HOUSE_PLACE } from '../homes/places.js';
import { KEYHOLE_PLACE, LANDLORD_HOME_PLACE } from '../landlord/places.js';
import { PORTAL_TIMING } from './timing.js';
import type { PortalDef } from './types.js';

/** The side of the room a street door is in. */
export type DoorSide = 'north' | 'south' | 'east' | 'west';

/**
 * How it is hung, as its place's entrance picture has it: two glass leaves,
 * one tall pane, bronze, low glass gates, a barrier that lifts, a five-bar
 * gate, or a leaf on
 * hinges like any other door.
 */
export type DoorHang = 'glass' | 'pane' | 'bronze' | 'low' | 'barrier' | 'gate' | 'hinged';

export interface StreetDoorDef extends PortalDef {
  readonly side: DoorSide;
  readonly hangs: DoorHang;
  /** A leaf on hinges in its own paint, as the street sees it, and whether a keyhole is cut through it. */
  readonly leaf?: { readonly paint: string; readonly keyhole: boolean };
  /** Metres from the door's head up to the middle of its exit plate, where the usual is taken. */
  readonly plateOver?: number;
}

/** A front door in the south wall, and the long walk behind it. */
function walkOut(
  id: string,
  from: string,
  objectId: string,
  label: string,
  hangs: DoorHang,
): StreetDoorDef {
  return {
    id,
    from,
    objectId,
    kind: 'street',
    to: SEED_DISTRICT,
    label,
    seconds: PORTAL_TIMING.door,
    side: 'south',
    hangs,
  };
}

export const STREET_DOORS: readonly StreetDoorDef[] = [
  {
    id: 'air-out',
    from: AIRPORT,
    objectId: AIRPORT_DOOR_ID,
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the kerb',
    seconds: PORTAL_TIMING.door,
    side: 'south',
    hangs: 'glass',
    plateOver: 0.62,
  },
  {
    id: 'air-rail-out',
    from: AIRPORT,
    objectId: AIRPORT_RAIL_DOOR,
    kind: 'street',
    to: null,
    label: 'To the train',
    shutLine: 'Train passengers only. Your ticket is in Go.',
    seconds: PORTAL_TIMING.door,
    side: 'south',
    hangs: 'glass',
  },
  walkOut('plaza-out', GLASSWHARF, 'gw-gates', 'Out to the boulevard', 'low'),
  walkOut('keyturn-out', KEYTURN_PLACE, 'keyturn-showroom-street-door', 'Out to the road', 'pane'),
  walkOut(
    'short-lease-out',
    SHORT_LEASE_SHOWROOM_PLACE,
    'short-lease-showroom-street-door',
    'Out to the road',
    'barrier',
  ),
  walkOut('tern-lobby-out', TERN_HOUSE_PLACE, 'tern-door-street', 'Out to the quay', 'bronze'),
  {
    ...walkOut('keyhole-out', KEYHOLE_PLACE, 'keyhole-door-street', 'Out to the quay', 'hinged'),
    leaf: { paint: '#24604a', keyhole: true },
  },
  {
    ...walkOut('close-out', LARKHILL_CLOSE, FERN_CLOSE_GATE.id, 'Out of the close', 'gate'),
    side: 'east',
  },
  /* His front door has the close itself behind it: he is through it and there, at once. */
  {
    ...walkOut(
      'number-9-out',
      LANDLORD_HOME_PLACE,
      'landlord-home-door-street',
      'Out to Fern Close',
      'hinged',
    ),
    kind: 'door',
    to: LARKHILL_CLOSE,
    leaf: { paint: '#2b5747', keyhole: false },
  },
];

/** Whether a door has only the long walk behind it, and no place he could be put down in. */
export const leadsToTheWalk = ({ id, to }: PortalDef): boolean =>
  to === SEED_DISTRICT && STREET_DOORS.some((door) => door.id === id);

export const streetDoorsAt = (place: string): readonly StreetDoorDef[] =>
  STREET_DOORS.filter((door) => door.from === place);

/** How a street door is walked through, metres. */
export const STREET_DOOR = {
  /** Floor outside the sill: a body and a stride. */
  outside: 1.1,
  /** This far past the wall's line he is through. */
  throughAt: 0.25,
  /** Nearer than this he is told what stepping out is; further than `forgets`, he may be told again. */
  saysAt: 2.6,
  forgets: 5,
  /** This much nearer than he was, he is on his way to it. */
  comingBy: 0.3,
  /** The leaves: wide open before he can touch one, and when they start. */
  openBy: 1.3,
  reach: 2.9,
} as const;

/** The lit plate over a door that leads out, metres. */
export const EXIT_PLATE = {
  green: '#0a8a42',
  ink: '#f4fff8',
  wide: 0.9,
  tall: 0.32,
  thick: 0.06,
  /** Off the door's own middle, into the room. */
  off: 0.24,
  over: 0.24,
} as const;
