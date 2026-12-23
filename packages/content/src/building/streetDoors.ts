/**
 * The front doors of places the city has no street to yet.
 *
 * A place reached by a journey (`LEFT_BY_JOURNEY`) still has a front door, and
 * a door he can see is a door he can walk out of. Outside it there is no
 * pavement to stand on, so stepping out is setting off: the same free walk
 * home that Go offers from there, by the same minutes, as far as the cab
 * stop on the Row. It is never quicker or cheaper than Go: the train and the
 * cab are taken there and paid for there.
 *
 * Taken by walking through and by nothing else: no key, no prompt.
 */

import { AIRPORT, SEED_DISTRICT } from '../city/places.js';
import { AIRPORT_DOOR_ID, AIRPORT_RAIL_DOOR } from '../flight/terminal.js';
import { PORTAL_TIMING } from './timing.js';
import type { PortalDef } from './types.js';

/** The side of the room a street door is in. */
export type DoorSide = 'north' | 'south' | 'east' | 'west';

export interface StreetDoorDef extends PortalDef {
  readonly side: DoorSide;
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
  },
];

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
