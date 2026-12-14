/**
 * The Overnight's lifts and doors: the plate in the car, the indicator over
 * each landing, and every portal in and out of the hotel.
 *
 * The plate shows all twelve storeys and the roof, as Number 14's shows all
 * six (`building/lift.ts`): a hotel whose lift offered three buttons would
 * be a hotel that lies about its height. The floors that are not built are
 * floors your key card does not open, which is how a real hotel lift
 * behaves, and each says so in one line.
 *
 * Both cars serve the same floors, so every ride is written once per car
 * from one table. The rides take the shared lift timing
 * (`building/timing.ts`); the moving car of `HOTELS.md` §7 is the shared
 * building part, and these portals are what it will carry.
 */

import type { LiftStopDef } from '../building/lift.js';
import { PORTAL_TIMING, flights, liftRide } from '../building/timing.js';
import type { PortalDef } from '../building/types.js';
import {
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_LOBBY,
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOM_904,
  SEED_DISTRICT,
} from '../city/places.js';
import { OVERNIGHT_IDS } from './overnight.js';
import { OVERNIGHT_COPY } from './stay.js';

/** The storey the roof stands on, for the ride's length. */
const ROOF_LEVEL = 12;

const guestsOnly = (n: number): LiftStopDef => ({
  level: n,
  plate: String(n),
  name: `Floor ${String(n)}`,
  place: null,
  shutLine: 'Guest floor. Your card only opens nine.',
});

/** The plate, top button first. */
export const OVERNIGHT_STOPS: readonly LiftStopDef[] = [
  { level: ROOF_LEVEL, plate: 'R', name: 'Roof and pool', place: OVERNIGHT_ROOF },
  {
    level: 11,
    plate: '11',
    name: 'Suites',
    place: null,
    shutLine: 'Suites. A different card, and a different wallet.',
  },
  {
    level: 10,
    plate: '10',
    name: 'Suites',
    place: null,
    shutLine: 'Suites. A different card, and a different wallet.',
  },
  { level: 9, plate: '9', name: 'Ninth floor', place: OVERNIGHT_FLOOR_9 },
  ...[8, 7, 6, 5, 4, 3, 2].map(guestsOnly),
  {
    level: 1,
    plate: '1',
    name: 'Restaurant',
    place: null,
    shutLine: 'Restaurant. The kitchen is between services.',
  },
  { level: 0, plate: 'G', name: 'Lobby', place: OVERNIGHT_LOBBY },
];

/** The indicator over each landing's doors, keyed by the lift object. */
export const OVERNIGHT_LIFT_INDICATORS: Readonly<Record<string, string>> = {
  [OVERNIGHT_IDS.liftLobbyA]: 'G',
  [OVERNIGHT_IDS.liftLobbyB]: 'G',
  [OVERNIGHT_IDS.liftFloorA]: '9',
  [OVERNIGHT_IDS.liftFloorB]: '9',
  [OVERNIGHT_IDS.liftRoofA]: 'R',
  [OVERNIGHT_IDS.liftRoofB]: 'R',
};

/** The served stops, with the lift objects that stand on each. */
const SERVED = [
  {
    place: OVERNIGHT_LOBBY,
    level: 0,
    tag: 'g',
    cars: [OVERNIGHT_IDS.liftLobbyA, OVERNIGHT_IDS.liftLobbyB],
  },
  {
    place: OVERNIGHT_FLOOR_9,
    level: 9,
    tag: '9',
    cars: [OVERNIGHT_IDS.liftFloorA, OVERNIGHT_IDS.liftFloorB],
  },
  {
    place: OVERNIGHT_ROOF,
    level: ROOF_LEVEL,
    tag: 'r',
    cars: [OVERNIGHT_IDS.liftRoofA, OVERNIGHT_IDS.liftRoofB],
  },
] as const;

const LIFT_LABEL: Readonly<Record<string, string>> = {
  [OVERNIGHT_LOBBY]: 'Lift to the lobby',
  [OVERNIGHT_FLOOR_9]: 'Lift to nine',
  [OVERNIGHT_ROOF]: 'Lift to the roof',
};

const LIFT_NOTE: Readonly<Record<string, string>> = {
  [OVERNIGHT_LOBBY]: 'Ground floor, reception',
  [OVERNIGHT_FLOOR_9]: 'Ninth floor',
  [OVERNIGHT_ROOF]: 'Roof and pool',
};

/** Every ride between every pair of served floors, from both cars. */
function rides(): readonly PortalDef[] {
  return SERVED.flatMap((from) =>
    from.cars.flatMap((car, carIndex) =>
      SERVED.filter((to) => to.place !== from.place).map((to): PortalDef => ({
        id: `overnight-lift-${from.tag}-${to.tag}-${String(carIndex)}`,
        from: from.place,
        objectId: car,
        kind: 'lift',
        to: to.place,
        label: LIFT_LABEL[to.place] ?? 'Lift',
        note: LIFT_NOTE[to.place] ?? '',
        seconds: liftRide(Math.abs(to.level - from.level)),
      })),
    ),
  );
}

export const OVERNIGHT_PORTALS: readonly PortalDef[] = [
  {
    id: 'overnight-out',
    from: OVERNIGHT_LOBBY,
    objectId: OVERNIGHT_IDS.streetDoor,
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the street',
    note: 'Market Row',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'street-overnight',
    from: SEED_DISTRICT,
    objectId: 'the-overnight',
    kind: 'street',
    to: OVERNIGHT_LOBBY,
    label: 'Into the Overnight',
    note: 'Lobby and reception',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'overnight-luggage',
    from: OVERNIGHT_LOBBY,
    objectId: OVERNIGHT_IDS.luggageDoor,
    kind: 'door',
    to: null,
    label: 'Luggage room',
    shutLine: OVERNIGHT_COPY.staffOnly,
    seconds: 0,
  },
  ...rides(),
  /*
   * Room 904. The portal is open, because the room is built; whether the
   * door opens for this raccoon is the key card's question, asked in the
   * game before the crossing is taken (`packages/sim/src/stay`).
   */
  {
    id: 'overnight-904-in',
    from: OVERNIGHT_FLOOR_9,
    objectId: OVERNIGHT_IDS.door904,
    kind: 'door',
    to: OVERNIGHT_ROOM_904,
    label: 'Into room 904',
    note: 'Tap the key card',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'overnight-904-out',
    from: OVERNIGHT_ROOM_904,
    objectId: OVERNIGHT_IDS.roomDoor,
    kind: 'door',
    to: OVERNIGHT_FLOOR_9,
    label: 'Out to the corridor',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'overnight-902',
    from: OVERNIGHT_FLOOR_9,
    objectId: 'overnight-door-902',
    kind: 'door',
    to: null,
    label: 'Room 902',
    shutLine: 'Do not disturb. The hanger means it.',
    seconds: 0,
  },
  {
    id: 'overnight-906',
    from: OVERNIGHT_FLOOR_9,
    objectId: 'overnight-door-906',
    kind: 'door',
    to: null,
    label: 'Room 906',
    shutLine: 'Housekeeping is in. Somebody is singing.',
    seconds: 0,
  },
  {
    id: 'overnight-908',
    from: OVERNIGHT_FLOOR_9,
    objectId: 'overnight-door-908',
    kind: 'door',
    to: null,
    label: 'Room 908',
    shutLine: 'A tray outside, a television inside. Leave it.',
    seconds: 0,
  },
  {
    id: 'overnight-fire-9',
    from: OVERNIGHT_FLOOR_9,
    objectId: OVERNIGHT_IDS.floorStair,
    kind: 'stair',
    to: null,
    label: 'Fire stair',
    shutLine: OVERNIGHT_COPY.fireStair,
    seconds: flights(0),
  },
  {
    id: 'overnight-fire-roof',
    from: OVERNIGHT_ROOF,
    objectId: OVERNIGHT_IDS.roofStair,
    kind: 'stair',
    to: null,
    label: 'Fire stair',
    shutLine: OVERNIGHT_COPY.fireStair,
    seconds: flights(0),
  },
];

/** The portal whose door needs a live key card before it opens. */
export const OVERNIGHT_KEYED_DOORS: Readonly<Record<string, string>> = {
  'overnight-904-in': '904',
};

/**
 * How the Overnight's cars run on the shared lift machine
 * (`packages/sim/src/lift`): a hotel's express cars, quicker than the kit's
 * default, so twelve floors is a ride you watch count, not a wait.
 */
export const OVERNIGHT_LIFT_TUNING = {
  speed: 6,
  accel: 2,
  doorTime: 1,
  dwell: 2,
  chimeLead: 0.7,
} as const;

/** Floor to floor, metres: the street's own storey (`SURROUND.storeyHeight`). */
export const OVERNIGHT_STOREY = 3;
