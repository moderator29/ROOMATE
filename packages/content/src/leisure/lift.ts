/**
 * The Lantern's lifts and doors: the plate in the car, the indicator over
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
  LANTERN_FLOOR_9,
  LANTERN_LOBBY,
  LANTERN_ROOF,
  LANTERN_ROOM_904,
  SEED_DISTRICT,
} from '../city/places.js';
import { LANTERN_IDS } from './lantern.js';
import { LANTERN_COPY } from './stay.js';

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
export const LANTERN_STOPS: readonly LiftStopDef[] = [
  { level: ROOF_LEVEL, plate: 'R', name: 'Roof and pool', place: LANTERN_ROOF },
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
  { level: 9, plate: '9', name: 'Ninth floor', place: LANTERN_FLOOR_9 },
  ...[8, 7, 6, 5, 4, 3, 2].map(guestsOnly),
  {
    level: 1,
    plate: '1',
    name: 'Restaurant',
    place: null,
    shutLine: 'Restaurant. The kitchen is between services.',
  },
  { level: 0, plate: 'G', name: 'Lobby', place: LANTERN_LOBBY },
];

/** The indicator over each landing's doors, keyed by the lift object. */
export const LANTERN_LIFT_INDICATORS: Readonly<Record<string, string>> = {
  [LANTERN_IDS.liftLobbyA]: 'G',
  [LANTERN_IDS.liftLobbyB]: 'G',
  [LANTERN_IDS.liftFloorA]: '9',
  [LANTERN_IDS.liftFloorB]: '9',
  [LANTERN_IDS.liftRoofA]: 'R',
  [LANTERN_IDS.liftRoofB]: 'R',
};

/** The served stops, with the lift objects that stand on each. */
const SERVED = [
  {
    place: LANTERN_LOBBY,
    level: 0,
    tag: 'g',
    cars: [LANTERN_IDS.liftLobbyA, LANTERN_IDS.liftLobbyB],
  },
  {
    place: LANTERN_FLOOR_9,
    level: 9,
    tag: '9',
    cars: [LANTERN_IDS.liftFloorA, LANTERN_IDS.liftFloorB],
  },
  {
    place: LANTERN_ROOF,
    level: ROOF_LEVEL,
    tag: 'r',
    cars: [LANTERN_IDS.liftRoofA, LANTERN_IDS.liftRoofB],
  },
] as const;

const LIFT_LABEL: Readonly<Record<string, string>> = {
  [LANTERN_LOBBY]: 'Lift to the lobby',
  [LANTERN_FLOOR_9]: 'Lift to nine',
  [LANTERN_ROOF]: 'Lift to the roof',
};

const LIFT_NOTE: Readonly<Record<string, string>> = {
  [LANTERN_LOBBY]: 'Lobby',
  [LANTERN_FLOOR_9]: 'Ninth floor',
  [LANTERN_ROOF]: 'Roof and pool',
};

/** Every ride between every pair of served floors, from both cars. */
function rides(): readonly PortalDef[] {
  return SERVED.flatMap((from) =>
    from.cars.flatMap((car, carIndex) =>
      SERVED.filter((to) => to.place !== from.place).map(
        (to): PortalDef => ({
          id: `lantern-lift-${from.tag}-${to.tag}-${String(carIndex)}`,
          from: from.place,
          objectId: car,
          kind: 'lift',
          to: to.place,
          label: LIFT_LABEL[to.place] ?? 'Lift',
          note: LIFT_NOTE[to.place] ?? '',
          seconds: liftRide(Math.abs(to.level - from.level)),
        }),
      ),
    ),
  );
}

export const LANTERN_PORTALS: readonly PortalDef[] = [
  {
    id: 'lantern-out',
    from: LANTERN_LOBBY,
    objectId: LANTERN_IDS.streetDoor,
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the street',
    note: 'Market Row',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'street-lantern',
    from: SEED_DISTRICT,
    objectId: 'the-lantern',
    kind: 'street',
    to: LANTERN_LOBBY,
    label: 'Into the Lantern',
    note: 'Lobby and reception',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'lantern-luggage',
    from: LANTERN_LOBBY,
    objectId: LANTERN_IDS.luggageDoor,
    kind: 'door',
    to: null,
    label: 'Luggage room',
    shutLine: LANTERN_COPY.staffOnly,
    seconds: 0,
  },
  ...rides(),
  /*
   * Room 904. The portal is open, because the room is built; whether the
   * door opens for this raccoon is the key card's question, asked in the
   * game before the crossing is taken (`packages/sim/src/stay`).
   */
  {
    id: 'lantern-904-in',
    from: LANTERN_FLOOR_9,
    objectId: LANTERN_IDS.door904,
    kind: 'door',
    to: LANTERN_ROOM_904,
    label: 'Into room 904',
    note: 'Tap the key card',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'lantern-904-out',
    from: LANTERN_ROOM_904,
    objectId: LANTERN_IDS.roomDoor,
    kind: 'door',
    to: LANTERN_FLOOR_9,
    label: 'Out to the corridor',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'lantern-902',
    from: LANTERN_FLOOR_9,
    objectId: 'lantern-door-902',
    kind: 'door',
    to: null,
    label: 'Room 902',
    shutLine: 'Do not disturb. The hanger means it.',
    seconds: 0,
  },
  {
    id: 'lantern-906',
    from: LANTERN_FLOOR_9,
    objectId: 'lantern-door-906',
    kind: 'door',
    to: null,
    label: 'Room 906',
    shutLine: 'Housekeeping is in. Somebody is singing.',
    seconds: 0,
  },
  {
    id: 'lantern-908',
    from: LANTERN_FLOOR_9,
    objectId: 'lantern-door-908',
    kind: 'door',
    to: null,
    label: 'Room 908',
    shutLine: 'A tray outside, a television inside. Leave it.',
    seconds: 0,
  },
  {
    id: 'lantern-fire-9',
    from: LANTERN_FLOOR_9,
    objectId: LANTERN_IDS.floorStair,
    kind: 'stair',
    to: null,
    label: 'Fire stair',
    shutLine: LANTERN_COPY.fireStair,
    seconds: flights(0),
  },
  {
    id: 'lantern-fire-roof',
    from: LANTERN_ROOF,
    objectId: LANTERN_IDS.roofStair,
    kind: 'stair',
    to: null,
    label: 'Fire stair',
    shutLine: LANTERN_COPY.fireStair,
    seconds: flights(0),
  },
];

/** The portal whose door needs a live key card before it opens. */
export const LANTERN_KEYED_DOORS: Readonly<Record<string, string>> = {
  'lantern-904-in': '904',
};
