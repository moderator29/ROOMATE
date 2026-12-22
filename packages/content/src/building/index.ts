/**
 * Every interior the game can walk into, and every portal between them.
 *
 * Two tables, keyed by place id. That keying is the point: the scene is told
 * a place and draws whatever interior stands at it, so adding a floor, a
 * shop or a hotel room is a line of data rather than a branch in a renderer,
 * and the flat's nine-room union never has to grow a tenth member.
 */

import { FLAT_3B } from '../apartment/flat-3b.js';
import type { InteriorDef } from '../apartment/types.js';
import {
  AIRPORT,
  FORKYARD_PLACE,
  GALLERIA_LEVEL_1,
  GALLERIA_LEVEL_2,
  GLASSWHARF,
  GROCER,
  KEYTURN_PLACE,
  SHORT_LEASE_SHOWROOM_PLACE,
  HOSPITAL,
  SOCIAL_VENUE,
  DEEP_END_LOT,
  DEEP_END_PLACE,
  GROUND_FLOOR,
  HOME_FLOOR,
  HOME_UNIT,
  MARKET_BUILDING,
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_LOBBY,
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOM_904,
  NEIGHBOUR_3A,
  NEIGHBOUR_3C,
  NEIGHBOUR_5C,
  SEED_DISTRICT,
  TOP_FLOOR,
} from '../city/places.js';
import { GREEN_CRATE } from '../city/grocer.js';
import { MARKET_HALL_DOOR_ID, MARKET_HALL_INTERIOR } from '../city/marketHall.js';
import { THE_LONG_NIGHT } from '../city/social-venue.js';
import { DEEP_END_DOOR_ID, DEEP_END_INTERIOR } from '../nightlife/deepEndHall.js';
import { MEND_DOOR_ID, THE_MEND } from '../city/hospital.js';
/*
 * No portal out: an airport is left the way it is reached, by cab from the
 * map's Go, never through a door onto a street it is not on.
 */
import { RIVERSIDE_INTL } from '../flight/terminal.js';
import { FORKYARD } from '../commerce/forkyard.js';
import { GLASSWHARF_PLAZA } from '../commerce/glasswharf.js';
import { RIVERSIDE_CENTRAL_PLACE, STATION_INTERIOR } from '../rail/place.js';
import {
  GALLERIA_DOOR_ID,
  GALLERIA_INTERIOR,
  GALLERIA_ESCALATORS_ID,
  GALLERIA_LIFT_ID,
  GALLERIA_PLACE,
} from '../mall/place.js';
import {
  GALLERIA_LEVEL_1_INTERIOR,
  GALLERIA_LEVEL_2_INTERIOR,
  UPPER_FLOOR_IDS,
} from '../mall/upperFloors.js';
import { KEYTURN_SHOWROOM, SHORT_LEASE_SHOWROOM } from '../commerce/dealerships.js';
import { NUMBER_14_FIFTH, NUMBER_14_GROUND, NUMBER_14_THIRD } from './number-14.js';
import type { PortalDef } from './types.js';
import { PORTAL_TIMING, flights, liftRide } from './timing.js';
import {
  OVERNIGHT_FLOOR_9_INTERIOR,
  OVERNIGHT_LOBBY_INTERIOR,
  OVERNIGHT_PORTALS,
  OVERNIGHT_ROOF_INTERIOR,
  OVERNIGHT_ROOM_904_INTERIOR,
} from '../leisure/index.js';
import { HOME_INTERIORS, HOME_PORTALS } from '../homes/places.js';
import { LANDLORD_INTERIORS, LANDLORD_PORTALS } from '../landlord/places.js';

export * from './types.js';
export * from './timing.js';
export * from './lift.js';
export * from './neighbours.js';
export * from './block.js';
export * from './kit.js';
export * from './vertical.js';
export * from './designs/index.js';
export { NUMBER_14_FIFTH, NUMBER_14_GROUND, NUMBER_14_THIRD } from './number-14.js';

/** The interior standing at a place, if the place has one built. */
export const INTERIORS: Readonly<Record<string, InteriorDef>> = {
  [HOME_UNIT]: FLAT_3B,
  [GROUND_FLOOR]: NUMBER_14_GROUND,
  [HOME_FLOOR]: NUMBER_14_THIRD,
  [TOP_FLOOR]: NUMBER_14_FIFTH,
  /* The first venue with an inside. Lane K. */
  [GROCER]: GREEN_CRATE,
  /* The market hall on the Row: its shell here, its stalls Lane G's. */
  [MARKET_BUILDING]: MARKET_HALL_INTERIOR,
  /* The first place that exists to be in rather than to buy from. */
  [SOCIAL_VENUE]: THE_LONG_NIGHT,
  /* The club in the old baths, on the square's north side. */
  [DEEP_END_PLACE]: DEEP_END_INTERIOR,
  /* The hospital on the Row. */
  [HOSPITAL]: THE_MEND,
  /* The Overnight, the city hotel: `docs/design/LEISURE.md`. Lane 27. */
  [OVERNIGHT_LOBBY]: OVERNIGHT_LOBBY_INTERIOR,
  [OVERNIGHT_FLOOR_9]: OVERNIGHT_FLOOR_9_INTERIOR,
  [OVERNIGHT_ROOM_904]: OVERNIGHT_ROOM_904_INTERIOR,
  [OVERNIGHT_ROOF]: OVERNIGHT_ROOF_INTERIOR,
  /* Riverside International, reached by cab. */
  [AIRPORT]: RIVERSIDE_INTL,
  /* Glasswharf (Lane 11): the plaza, its food court and the motor row. */
  [GLASSWHARF]: GLASSWHARF_PLAZA,
  [FORKYARD_PLACE]: FORKYARD,
  /* The mall behind the plaza's doors (lane `places`, 22 December). */
  [GALLERIA_PLACE]: GALLERIA_INTERIOR,
  [GALLERIA_LEVEL_1]: GALLERIA_LEVEL_1_INTERIOR,
  [GALLERIA_LEVEL_2]: GALLERIA_LEVEL_2_INTERIOR,
  /* Riverside Central's hall, reached by a journey. */
  [RIVERSIDE_CENTRAL_PLACE]: STATION_INTERIOR,
  [KEYTURN_PLACE]: KEYTURN_SHOWROOM.interior,
  [SHORT_LEASE_SHOWROOM_PLACE]: SHORT_LEASE_SHOWROOM.interior,
  /* The showcase homes, Lane 26: `homes/places.ts`. */
  ...HOME_INTERIORS,
  ...LANDLORD_INTERIORS,
};

/**
 * Places that are left the way they are reached: by a journey from the map,
 * priced and confirmed, never by a door. An airport stands at the edge of
 * the city; a door from its hall onto Market Row would be a free cab.
 */
export const LEFT_BY_JOURNEY: readonly string[] = [
  AIRPORT,
  /* The Ring Road's streets are not drawn: the station is left by train, bus or cab. */
  RIVERSIDE_CENTRAL_PLACE,
  /* Glasswharf's streets are Lane 10's, not drawn yet: its places are reached from the map. */
  GLASSWHARF,
  KEYTURN_PLACE,
  SHORT_LEASE_SHOWROOM_PLACE,
];

export function interiorAt(place: string): InteriorDef | null {
  return INTERIORS[place] ?? null;
}

/** How close the raccoon has to stand before a portal offers itself, in metres. */
export const PORTAL_REACH = 2.1;

const lift = liftRide;

/**
 * Every way out of every place that has one.
 *
 * A portal with `to: null` is a door that will not open, and it carries the
 * line that says why. The world directive forbids the alternative by name:
 * an unopenable door with no explanation.
 */
export const PORTALS: readonly PortalDef[] = [
  // ---- Flat 3B ----
  {
    id: 'flat-out',
    from: HOME_UNIT,
    objectId: 'door-front',
    kind: 'door',
    to: HOME_FLOOR,
    label: 'Out to the landing',
    seconds: PORTAL_TIMING.door,
  },

  // ---- Third floor ----
  {
    id: 'third-home',
    from: HOME_FLOOR,
    objectId: 'door-3b',
    kind: 'door',
    to: HOME_UNIT,
    label: 'Into Flat 3B',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'third-3a',
    from: HOME_FLOOR,
    objectId: 'door-3a',
    kind: 'door',
    to: null,
    label: 'Flat 3A',
    shutLine: 'Locked. 3A has never once answered the door.',
    seconds: 0,
  },
  /*
   * 3C answers, which is why its line is not written here.
   *
   * The other two shut doors say one fixed thing for ever. This one is a
   * person with a shift: what knocking gets you depends on the hour, and the
   * game works it out from her routine in `neighbours.ts`. The `shutLine`
   * below is only what is said if nobody ever asks the clock.
   */
  {
    id: 'third-3c',
    from: HOME_FLOOR,
    objectId: 'door-3c',
    kind: 'door',
    to: null,
    label: 'Flat 3C',
    shutLine: 'The Night Nurse lives here. She keeps her own hours.',
    seconds: 0,
  },
  {
    id: 'third-stair-down',
    from: HOME_FLOOR,
    objectId: 'stair-third',
    kind: 'stair',
    to: GROUND_FLOOR,
    label: 'Stair down',
    note: 'Three flights down',
    seconds: flights(3),
  },
  {
    id: 'third-stair-up',
    from: HOME_FLOOR,
    objectId: 'stair-third',
    kind: 'stair',
    to: TOP_FLOOR,
    label: 'Stair up',
    note: 'Two flights up',
    seconds: flights(2),
  },
  {
    id: 'third-lift-ground',
    from: HOME_FLOOR,
    objectId: 'lift-third',
    kind: 'lift',
    to: GROUND_FLOOR,
    label: 'Lift to ground',
    note: 'Ground floor',
    seconds: lift(3),
  },
  {
    id: 'third-lift-top',
    from: HOME_FLOOR,
    objectId: 'lift-third',
    kind: 'lift',
    to: TOP_FLOOR,
    label: 'Lift to fifth',
    note: 'Fifth floor',
    seconds: lift(2),
  },

  // ---- Ground floor ----
  {
    id: 'ground-street',
    from: GROUND_FLOOR,
    objectId: 'door-street',
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the street',
    note: 'Market Row',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'ground-bins',
    from: GROUND_FLOOR,
    objectId: 'door-bins',
    kind: 'door',
    to: null,
    label: 'Bin store',
    shutLine: 'Bolted from the other side. Nobody admits to it.',
    seconds: 0,
  },
  {
    id: 'ground-stair-up',
    from: GROUND_FLOOR,
    objectId: 'stair-ground',
    kind: 'stair',
    to: HOME_FLOOR,
    label: 'Stair up',
    note: 'Three flights up',
    seconds: flights(3),
  },
  {
    id: 'ground-lift-third',
    from: GROUND_FLOOR,
    objectId: 'lift-ground',
    kind: 'lift',
    to: HOME_FLOOR,
    label: 'Lift to third',
    note: 'Third floor',
    seconds: lift(3),
  },
  {
    id: 'ground-lift-top',
    from: GROUND_FLOOR,
    objectId: 'lift-ground',
    kind: 'lift',
    to: TOP_FLOOR,
    label: 'Lift to fifth',
    note: 'Fifth floor',
    seconds: lift(5),
  },

  // ---- Fifth floor ----
  {
    id: 'fifth-5c',
    from: TOP_FLOOR,
    objectId: 'door-5c',
    kind: 'door',
    to: null,
    label: 'Flat 5C',
    shutLine: 'Shut, and something behind it is barking.',
    seconds: 0,
  },
  {
    id: 'fifth-stair-down',
    from: TOP_FLOOR,
    objectId: 'stair-fifth',
    kind: 'stair',
    to: HOME_FLOOR,
    label: 'Stair down',
    note: 'Two flights down',
    seconds: flights(2),
  },
  {
    id: 'fifth-lift-third',
    from: TOP_FLOOR,
    objectId: 'lift-fifth',
    kind: 'lift',
    to: HOME_FLOOR,
    label: 'Lift to third',
    note: 'Third floor',
    seconds: lift(2),
  },
  {
    id: 'fifth-lift-ground',
    from: TOP_FLOOR,
    objectId: 'lift-fifth',
    kind: 'lift',
    to: GROUND_FLOOR,
    label: 'Lift to ground',
    note: 'Ground floor',
    seconds: lift(5),
  },

  // ---- The Green Crate: the first shop you walk inside ----
  {
    id: 'grocer-out',
    from: GROCER,
    objectId: 'grocer-door-street',
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the street',
    note: 'Market Row',
    seconds: PORTAL_TIMING.street,
  },

  {
    id: 'market-hall-out',
    from: MARKET_BUILDING,
    objectId: MARKET_HALL_DOOR_ID,
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the street',
    note: 'Market Row',
    seconds: PORTAL_TIMING.street,
  },

  // ---- The Long Night, on Fairlight Square ----
  {
    id: 'venue-out',
    from: SOCIAL_VENUE,
    objectId: 'venue-door-square',
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the square',
    note: 'Fairlight Square',
    seconds: PORTAL_TIMING.street,
  },

  // ---- The Deep End, across Fairlight Square ----
  {
    id: 'deep-end-out',
    from: DEEP_END_PLACE,
    objectId: DEEP_END_DOOR_ID,
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the square',
    note: 'Fairlight Square',
    seconds: PORTAL_TIMING.street,
  },

  // ---- The Mend, the hospital on the Row ----
  {
    id: 'mend-out',
    from: HOSPITAL,
    objectId: MEND_DOOR_ID,
    kind: 'street',
    to: SEED_DISTRICT,
    label: 'Out to the street',
    note: 'Market Row',
    seconds: PORTAL_TIMING.street,
  },

  // ---- Market Row, back in through the front door ----
  {
    id: 'street-home',
    from: SEED_DISTRICT,
    objectId: 'number-14',
    kind: 'street',
    to: GROUND_FLOOR,
    label: 'Into Number 14',
    /* Where the door actually puts you, not the name again: the pill said
       `Into Number 14` over `Number 14` and taught the player nothing. */
    note: 'Ground floor',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'street-venue',
    from: SEED_DISTRICT,
    objectId: 'the-long-night',
    kind: 'street',
    to: SOCIAL_VENUE,
    label: 'Into The Long Night',
    note: 'Bar, stage and a games room',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'street-deep-end',
    from: SEED_DISTRICT,
    objectId: DEEP_END_LOT,
    kind: 'street',
    to: DEEP_END_PLACE,
    label: 'Into The Deep End',
    note: 'Dance in the drained pool',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'street-mend',
    from: SEED_DISTRICT,
    objectId: 'the-mend',
    kind: 'street',
    to: HOSPITAL,
    label: 'Into the Mend',
    note: 'Desk, ward and pharmacy',
    seconds: PORTAL_TIMING.street,
  },
  {
    id: 'street-grocer',
    from: SEED_DISTRICT,
    objectId: 'green-crate',
    kind: 'street',
    to: GROCER,
    label: 'Into the grocer',
    note: 'The Green Crate',
    seconds: PORTAL_TIMING.street,
  },

  {
    id: 'street-market-hall',
    from: SEED_DISTRICT,
    objectId: 'market-hall',
    kind: 'street',
    to: MARKET_BUILDING,
    label: 'Into the market hall',
    note: 'Stalls and the counter',
    seconds: PORTAL_TIMING.street,
  },

  // ---- Glasswharf: the plaza's doors into the Galleria, its lifts up to the food court ----
  {
    id: 'glasswharf-in',
    from: GLASSWHARF,
    objectId: 'gw-doors',
    kind: 'door',
    to: GALLERIA_PLACE,
    label: 'Into the Galleria',
    note: 'Three floors of shops',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'galleria-out',
    from: GALLERIA_PLACE,
    objectId: GALLERIA_DOOR_ID,
    kind: 'door',
    to: GLASSWHARF,
    label: 'Out to the plaza',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'galleria-escalator-1',
    from: GALLERIA_PLACE,
    objectId: GALLERIA_ESCALATORS_ID,
    kind: 'stair',
    to: GALLERIA_LEVEL_1,
    label: 'Up the escalator',
    note: 'Level 1, clothes and haircuts',
    seconds: flights(1),
  },
  {
    id: 'galleria-up-1',
    from: GALLERIA_PLACE,
    objectId: GALLERIA_LIFT_ID,
    kind: 'lift',
    to: GALLERIA_LEVEL_1,
    label: 'Lift to Level 1',
    note: 'Clothes and haircuts',
    seconds: lift(1),
  },
  {
    id: 'galleria-up',
    from: GALLERIA_PLACE,
    objectId: GALLERIA_LIFT_ID,
    kind: 'lift',
    to: GALLERIA_LEVEL_2,
    label: 'Lift to Level 2',
    note: 'Cinema and Forkyard',
    seconds: lift(2),
  },
  {
    id: 'galleria-1-down',
    from: GALLERIA_LEVEL_1,
    objectId: UPPER_FLOOR_IDS.l1.down,
    kind: 'stair',
    to: GALLERIA_PLACE,
    label: 'Down the escalator',
    note: 'Ground floor and the doors',
    seconds: flights(1),
  },
  {
    id: 'galleria-1-up',
    from: GALLERIA_LEVEL_1,
    objectId: UPPER_FLOOR_IDS.l1.up,
    kind: 'stair',
    to: GALLERIA_LEVEL_2,
    label: 'Up the escalator',
    note: 'Level 2, cinema and Forkyard',
    seconds: flights(1),
  },
  {
    id: 'galleria-1-lift-ground',
    from: GALLERIA_LEVEL_1,
    objectId: UPPER_FLOOR_IDS.l1.lift,
    kind: 'lift',
    to: GALLERIA_PLACE,
    label: 'Lift to ground',
    note: 'Ground floor and the doors',
    seconds: lift(1),
  },
  {
    id: 'galleria-1-lift-2',
    from: GALLERIA_LEVEL_1,
    objectId: UPPER_FLOOR_IDS.l1.lift,
    kind: 'lift',
    to: GALLERIA_LEVEL_2,
    label: 'Lift to Level 2',
    note: 'Cinema and Forkyard',
    seconds: lift(1),
  },
  {
    id: 'galleria-2-down',
    from: GALLERIA_LEVEL_2,
    objectId: UPPER_FLOOR_IDS.l2.down,
    kind: 'stair',
    to: GALLERIA_LEVEL_1,
    label: 'Down the escalator',
    note: 'Level 1, clothes and haircuts',
    seconds: flights(1),
  },
  {
    id: 'galleria-2-lift-ground',
    from: GALLERIA_LEVEL_2,
    objectId: UPPER_FLOOR_IDS.l2.lift,
    kind: 'lift',
    to: GALLERIA_PLACE,
    label: 'Lift to ground',
    note: 'Ground floor and the doors',
    seconds: lift(2),
  },
  {
    id: 'galleria-2-lift-1',
    from: GALLERIA_LEVEL_2,
    objectId: UPPER_FLOOR_IDS.l2.lift,
    kind: 'lift',
    to: GALLERIA_LEVEL_1,
    label: 'Lift to Level 1',
    note: 'Clothes and haircuts',
    seconds: lift(1),
  },
  {
    id: 'galleria-forkyard',
    from: GALLERIA_LEVEL_2,
    objectId: UPPER_FLOOR_IDS.l2.forkyard,
    kind: 'door',
    to: FORKYARD_PLACE,
    label: 'Into Forkyard',
    note: 'Eight counters, one hall',
    seconds: PORTAL_TIMING.door,
  },
  {
    id: 'forkyard-down',
    from: FORKYARD_PLACE,
    objectId: 'fy-escalator',
    kind: 'stair',
    to: GALLERIA_LEVEL_2,
    label: 'Out to the Galleria',
    note: 'Level 2, the cinema side',
    seconds: flights(1),
  },
  // ---- The Overnight, the city hotel ----
  ...OVERNIGHT_PORTALS,
  /* The showcase homes' doors, Lane 26. */
  ...HOME_PORTALS,
  ...LANDLORD_PORTALS,
];

/** The places the neighbours' shut doors address, for the map to skip. */
export const SHUT_NEIGHBOURS: readonly string[] = [NEIGHBOUR_3A, NEIGHBOUR_3C, NEIGHBOUR_5C];

export function portalsAt(place: string): readonly PortalDef[] {
  return PORTALS.filter((portal) => portal.from === place);
}

export function portalById(id: string): PortalDef | null {
  return PORTALS.find((portal) => portal.id === id) ?? null;
}

/**
 * The portal at the far end that leads back the way you came, if there is
 * one. Coming out of a lift should put a raccoon at that lift's doors rather
 * than wherever the floor's fallback arrival is, and this is how that stays
 * a data question: the counterpart is the portal of the same kind pointing
 * home again.
 */
export function counterpartOf(portal: PortalDef): PortalDef | null {
  if (portal.to === null) return null;
  const to = portal.to;
  return (
    PORTALS.find(
      (other) => other.from === to && other.to === portal.from && other.kind === portal.kind,
    ) ??
    PORTALS.find((other) => other.from === to && other.to === portal.from) ??
    null
  );
}
export * from './surround.js';
