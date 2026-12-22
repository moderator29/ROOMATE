/**
 * Where you stand to be served, worked out once.
 *
 * A counter's position is never typed into a component. The generator put
 * the building on the street and the building knows where its own entrance
 * is, so the counter is a pace out from that entrance, facing the pavement —
 * which means the seed, the lot widths or the district's grid can all change
 * and the stall is still in front of its own shop.
 *
 * The same values feed the props and the reach test, so what a raccoon walks
 * up to is exactly what is drawn.
 */

import {
  AIRPORT,
  DEEP_END_LOT,
  DEEP_END_PLACE,
  SEED_PLACES,
  FORKYARD_ARRIVAL,
  FORKYARD_COUNTERS,
  FORKYARD_PLACE,
  CONCOURSE_ARRIVAL,
  GALLERIA_INTERIOR,
  GALLERIA_LEVEL_1,
  GALLERIA_LEVEL_2,
  UPPER_ARRIVALS,
  RIVERSIDE_CENTRAL_PLACE,
  STATION_INTERIOR,
  STATION_OFFSET,
  GALLERIA_OFFSET,
  GALLERIA_PLACE,
  GLASSWHARF,
  GLASSWHARF_ARRIVAL,
  AIRPORT_GATE_DESK_ID,
  AIRPORT_GATES,
  AIRPORT_PASS_GATE_ID,
  CHECKIN_DESK_ID,
  HOSPITAL,
  KEYTURN_PLACE,
  SHORT_LEASE_SHOWROOM_PLACE,
  MEND_DESK_ID,
  SOCIAL_VENUE,
  VENUES,
  interiorAt,
  playerOrderSpot,
  venueAt,
  type InteriorObjectDef,
  type VenueDef,
} from '@roomate/content';
import { mendFrontStand } from '../hospital/mendFront.ts';
import { overnightStand } from '../leisure/overnightStands.ts';
import {
  facingRadians,
  radiansFromDegrees,
  type BuildingRecord,
  type DistrictLayout,
  type Landing,
} from '@roomate/world';

/* Dev vantages that stand a raccoon at each counter of the flight flow. */
const AIRPORT_COUNTERS: Readonly<Record<string, string>> = {
  'airport-desk': CHECKIN_DESK_ID,
  'airport-pass': AIRPORT_PASS_GATE_ID,
  'airport-board': AIRPORT_GATE_DESK_ID,
  ...Object.fromEntries(AIRPORT_GATES.map((g) => [`airport-board-${g.gate}`, g.deskId])),
};

/**
 * How far a counter sits out from the entrance, in metres.
 *
 * The generator already puts an entrance a little over a metre clear of the
 * building face, so this is measured from there, out towards the road.
 */
const COUNTER_OUT = 0.95;
/** And how far out again the raccoon stands to be served. */
const STAND_OUT = 2.3;
/**
 * Metres from the Deep End's door to the far pavement across the road: the
 * road's centre is 8.25 m out and its kerbs 6.6 m either side of it.
 */
const ACROSS_FROM_CLUB_M = 15.6;
/** How close a raccoon has to be before a counter offers itself, in metres. */
export const COUNTER_REACH = 2.4;

export interface Counter {
  readonly venue: VenueDef;
  /** The counter itself, in district metres. */
  readonly x: number;
  readonly z: number;
  /** Radians about Y: the way the keeper looks, out over the counter. */
  readonly facing: number;
  /** Where the raccoon stands to be served. */
  readonly stand: { readonly x: number; readonly z: number };
  /**
   * The shop's own door, and the unit vector from it towards the road.
   *
   * Everything a stall is made of hangs off these two: the signboard goes
   * back onto the facade, the canopy reaches from the facade out over the
   * counter, the keeper stands between them. Without them each part had to
   * guess where the wall was, and they floated apart.
   */
  readonly entrance: { readonly x: number; readonly z: number };
  readonly out: { readonly x: number; readonly z: number };
}

/**
 * The shopfront a venue trades from, found by address.
 *
 * By place and not by `venue.ref`: a building's ref names whatever system
 * trades there, and the market hall's already belonged to the market's own
 * rules — so matching on the ref left the market, the cheapest shop in the
 * game and the one the whole walk is for, with no counter on the street and
 * nothing to buy from. An address cannot drift like that: the venue declares
 * the place it trades at, and that is the building standing on it.
 *
 * **This relies on one building per place in a layout.** The generator gives
 * a place only to a landmark — every other building carries `null` — and one
 * landmark becomes one building, so two buildings share a place only if two
 * landmark definitions declare the same one. Adding a landmark with a place
 * another already has would silently hand a venue the wrong shopfront, which
 * reads as an art bug and is not one, so `packages/world/src/shopLots.test.ts`
 * fails on a repeated place before it can happen.
 */
function buildingFor(layout: DistrictLayout, venue: VenueDef): BuildingRecord | undefined {
  return (
    layout.buildings.find((building) => building.place === venue.place) ??
    layout.buildings.find((building) => building.venue?.ref === venue.id)
  );
}

/**
 * Every counter that trades from the pavement.
 *
 * A venue with an interior is left out on purpose: you do not buy from the
 * grocer through the window, you walk in. Its counter is an object in its
 * own interior and the reach test finds it there.
 */
export function streetCounters(layout: DistrictLayout): readonly Counter[] {
  return VENUES.flatMap((venue) => {
    if (interiorAt(venue.place) !== null) return [];
    const building = buildingFor(layout, venue);
    if (building === undefined) return [];
    /*
     * `entrance.facing` is the way somebody standing at the door looks: back
     * at the building. The pavement, and therefore the counter, is the other
     * way — so everything here is measured along the opposite vector, and
     * the keeper faces out along it at whoever walks up.
     */
    const inward = facingRadians(building.entrance.facing);
    const out = { x: -Math.sin(inward), z: -Math.cos(inward) };
    return [
      {
        venue,
        x: building.entrance.x + out.x * COUNTER_OUT,
        z: building.entrance.z + out.z * COUNTER_OUT,
        facing: inward + Math.PI,
        stand: {
          x: building.entrance.x + out.x * STAND_OUT,
          z: building.entrance.z + out.z * STAND_OUT,
        },
        entrance: { x: building.entrance.x, z: building.entrance.z },
        out,
      },
    ];
  });
}

/**
 * The counter inside a venue's own interior, if the player is standing in one.
 *
 * Found by kind rather than by a hard-coded id, so a second shop interior
 * needs no change here: a shop has a counter, and that is what you stand at.
 */
export function interiorCounter(
  place: string,
): { readonly venue: VenueDef; readonly object: InteriorObjectDef } | null {
  const venue = venueAt(place);
  const interior = interiorAt(place);
  if (venue === undefined || interior === null) return null;
  const object = interior.objects.find(
    (candidate) => candidate.kind === 'counter' && candidate.interactAt !== undefined,
  );
  return object === undefined ? null : { venue, object };
}

/**
 * The two places on the Row a player goes to that have no counter: the
 * square itself, and the room on it.
 *
 * `square` stands on the terrace outside the venue's door, looking at it,
 * which is the frame that has the fountain, the bandstand and the venue's
 * front in it at once. `the-long-night` stands just inside the door.
 */
/** A content arrival (degrees, 0 is +Z) as a landing. */
function arrivalLanding(at: {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}): Landing {
  return { x: at.x, z: at.z, facing: radiansFromDegrees(at.facing) };
}

/**
 * `street:<street id>:<0..1 along it>:<degrees>`: standing on a street's
 * centre line, looking along it. The city proof pack's boulevard frame
 * (`world/city/vantages.ts`), the vantage the founder's references are
 * taken from, with no stall or shelter in front of the lens.
 */
function streetStand(
  layout: DistrictLayout,
  id: string,
): { readonly place: string; readonly landing: Landing } | null {
  const [, streetId, along, degrees] = id.split(':');
  const street = layout.streets.find((candidate) => candidate.id === streetId);
  const t = Number(along);
  const facing = Number(degrees);
  if (street === undefined || !Number.isFinite(t) || !Number.isFinite(facing)) return null;
  return {
    place: layout.def.id,
    landing: {
      x: street.from.x + (street.to.x - street.from.x) * t,
      z: street.from.z + (street.to.z - street.from.z) * t,
      facing: radiansFromDegrees(facing),
    },
  };
}

function openPlace(
  layout: DistrictLayout,
  id: string,
): { readonly place: string; readonly landing: Landing } | null {
  if (id === 'square') {
    const pavilion = layout.buildings.find((building) => building.landmarkId === 'the-long-night');
    if (pavilion === undefined) return null;
    const inward = facingRadians(pavilion.entrance.facing);
    return {
      place: layout.def.id,
      landing: {
        x: pavilion.entrance.x - Math.sin(inward) * 5.5,
        z: pavilion.entrance.z - Math.cos(inward) * 5.5,
        facing: inward,
      },
    };
  }
  if (id === 'home-kerb') {
    /* The pavement outside Number 14, beside the kerb a bought vehicle
       stands at: where Lane 30's vehicle proof begins its walk. */
    const home = layout.buildings.find((building) => building.landmarkId === 'number-14');
    if (home === undefined) return null;
    const inward = facingRadians(home.entrance.facing);
    return {
      place: layout.def.id,
      landing: {
        x: home.entrance.x - Math.sin(inward) * 2.2,
        z: home.entrance.z - Math.cos(inward) * 2.2,
        facing: inward + Math.PI,
      },
    };
  }
  if (id === 'deep-end-front') {
    /*
     * On the far pavement across the road from the Deep End's door, looking
     * at it. It stood 6 m out, which is the westbound lane: the traffic
     * stopped for the raccoon standing there, and a van sat in front of
     * the club in every shot.
     */
    const club = layout.buildings.find((building) => building.id === DEEP_END_LOT);
    if (club === undefined) return null;
    const inward = facingRadians(club.entrance.facing);
    return {
      place: layout.def.id,
      landing: {
        x: club.entrance.x - Math.sin(inward) * ACROSS_FROM_CLUB_M,
        z: club.entrance.z - Math.cos(inward) * ACROSS_FROM_CLUB_M,
        facing: inward,
      },
    };
  }
  if (id === 'the-deep-end') {
    /* Just in from the door, on the deck. */
    const arrival = SEED_PLACES.find((entry) => entry.id === DEEP_END_PLACE)?.arrival;
    if (arrival === undefined) return null;
    return {
      place: DEEP_END_PLACE,
      landing: { x: arrival.x, z: arrival.z, facing: arrival.facing },
    };
  }
  if (id.startsWith('street:')) return streetStand(layout, id);
  if (id.startsWith('the-overnight')) return overnightStand(layout, id);
  if (id === 'the-mend-front') {
    const stand = mendFrontStand(layout);
    if (stand === null) return null;
    return { place: layout.def.id, landing: stand };
  }
  if (id === 'the-mend') {
    /* At the front desk, a pace off it, with the nurse across it. */
    const desk = interiorAt(HOSPITAL)?.objects.find((o) => o.id === MEND_DESK_ID)?.interactAt;
    if (desk === undefined) return null;
    return {
      place: HOSPITAL,
      landing: { x: desk.x, z: desk.z, facing: (desk.facing * Math.PI) / 180 },
    };
  }
  if (id === 'the-mend-ward') {
    /* In the ward's aisle, looking up it at the beds. */
    return { place: HOSPITAL, landing: { x: 11.4, z: 6.4, facing: Math.PI } };
  }
  if (id === 'the-mend-bed') {
    /* At the foot of bed one, where a called patient is sent. */
    return { place: HOSPITAL, landing: { x: 10.5, z: 3.1, facing: Math.PI } };
  }
  /* Riverside International: the hall, security, and the gate with the jet beyond. */
  if (id === 'airport') {
    return { place: AIRPORT, landing: { x: 8.6, z: 29.5, facing: Math.PI } };
  }
  if (id === 'airport-checkin') {
    /* At the end of the check-in line, looking along it to the desks. */
    return { place: AIRPORT, landing: { x: 12.4, z: 20.0, facing: (-3 * Math.PI) / 4 } };
  }
  if (id === 'airport-security') {
    return { place: AIRPORT, landing: { x: 15.4, z: 21.4, facing: Math.PI / 2 } };
  }
  if (id === 'airport-apron') {
    /* Out on the apron, looking back at the hall's glass and roof. */
    return { place: AIRPORT, landing: { x: 30, z: 8, facing: 0 } };
  }
  if (id === 'airport-gate') {
    return { place: AIRPORT, landing: { x: 41.2, z: 19.6, facing: Math.PI } };
  }
  /* The three counters of the flight flow, standing where a raccoon is served. */
  const served = AIRPORT_COUNTERS[id];
  if (served !== undefined) {
    const at = interiorAt(AIRPORT)?.objects.find((o) => o.id === served)?.interactAt;
    if (at === undefined) return null;
    return {
      place: AIRPORT,
      landing: { x: at.x, z: at.z, facing: (at.facing * Math.PI) / 180 },
    };
  }
  /* Glasswharf, Forkyard and the two showrooms: Lane 11's places. */
  if (id === 'glasswharf') {
    return { place: GLASSWHARF, landing: arrivalLanding(GLASSWHARF_ARRIVAL) };
  }
  if (id === 'glasswharf-fronts') {
    /* Mid-plaza, looking up at the shopfronts and the gallery above them. */
    return { place: GLASSWHARF, landing: { x: 21, z: 13.5, facing: Math.PI } };
  }
  if (id === 'galleria' || id === 'galleria-atrium' || id === 'galleria-east') {
    /* Inside the doors; by the middle planter, looking up the atrium; at the supermarket's front. */
    const at =
      id === 'galleria'
        ? (GALLERIA_INTERIOR.spawnPoints[0] ?? { x: 2.4, z: 12 })
        : id === 'galleria-atrium'
          ? { x: GALLERIA_OFFSET.x - 21, z: GALLERIA_OFFSET.z + 5.4 }
          : { x: GALLERIA_OFFSET.x + 27.5, z: GALLERIA_OFFSET.z - 6 };
    return {
      place: GALLERIA_PLACE,
      landing: { x: at.x, z: at.z, facing: (CONCOURSE_ARRIVAL.facing * Math.PI) / 180 },
    };
  }
  if (id === 'galleria-1' || id === 'galleria-2') {
    /* The two upper floors, where the escalator and the map put him. */
    const place = id === 'galleria-1' ? GALLERIA_LEVEL_1 : GALLERIA_LEVEL_2;
    const floor = id === 'galleria-1' ? 'l1' : 'l2';
    const { x, z, facing } = UPPER_ARRIVALS[floor];
    return {
      place,
      landing: {
        x: GALLERIA_OFFSET.x + x,
        z: GALLERIA_OFFSET.z + z,
        facing: (facing * Math.PI) / 180,
      },
    };
  }
  if (id === 'galleria-queue' || id === 'galleria-doughnut') {
    /* The two floors' jokes, from a few paces off. */
    const queue = id === 'galleria-queue';
    return {
      place: queue ? GALLERIA_LEVEL_1 : GALLERIA_LEVEL_2,
      landing: {
        x: GALLERIA_OFFSET.x + (queue ? 19.6 : -16.6),
        z: GALLERIA_OFFSET.z + 9.6,
        facing: queue ? Math.PI / 2 : 1.7,
      },
    };
  }
  if (id === 'station' || id === 'station-gates') {
    /* Inside the middle doors, looking up the hall at the board; or at the gate line. */
    const spawn = STATION_INTERIOR.spawnPoints[0] ?? { x: 32, z: 16 };
    const at = id === 'station' ? spawn : { x: STATION_OFFSET.x + 6, z: 3.2 };
    return { place: RIVERSIDE_CENTRAL_PLACE, landing: { x: at.x, z: at.z, facing: Math.PI } };
  }
  if (id === 'forkyard') {
    return { place: FORKYARD_PLACE, landing: arrivalLanding(FORKYARD_ARRIVAL) };
  }
  if (id.startsWith('forkyard-counter-')) {
    /* At the head of one counter's queue, looking at the till. */
    const slot = FORKYARD_COUNTERS[Number(id.slice('forkyard-counter-'.length))];
    if (slot === undefined) return null;
    return { place: FORKYARD_PLACE, landing: arrivalLanding(playerOrderSpot(slot)) };
  }
  if (id === 'keyturn' || id === 'short-lease-glasswharf') {
    const place = id === 'keyturn' ? KEYTURN_PLACE : SHORT_LEASE_SHOWROOM_PLACE;
    const spawn = interiorAt(place)?.spawnPoints[0];
    if (spawn === undefined) return null;
    return { place, landing: { x: spawn.x, z: spawn.z, facing: Math.PI } };
  }
  if (id === 'airport-skydive') {
    /* At the drop zone's desk in the landside hall (Lane 18), facing the counter. */
    return { place: AIRPORT, landing: { x: 2.4, z: 29.4, facing: -Math.PI / 2 } };
  }
  if (id === 'the-long-night') {
    const interior = interiorAt(SOCIAL_VENUE);
    const spawn = interior?.spawnPoints[0];
    if (spawn === undefined) return null;
    return { place: SOCIAL_VENUE, landing: { x: spawn.x, z: spawn.z, facing: Math.PI } };
  }
  return null;
}

/**
 * Where a raccoon stands to be served at a named venue, place and all.
 *
 * Only the screenshot pass uses this, through `?at=`. The founder's proof
 * pack wants the front of six shops, a buy and an interior at five screen
 * sizes, and every one of those is a fifteen to eighty metre walk: at the
 * frame rate software rendering manages, shooting them by walking took
 * hours and told nobody anything the walking test does not already prove.
 * So the picture starts where the walk would have ended. The loop itself is
 * still walked, on the keys, in `tests/e2e/venues.spec.ts`.
 */
export function standingAt(
  layout: DistrictLayout,
  venueId: string,
): { readonly place: string; readonly landing: Landing } | null {
  /*
   * Two places on the Row that sell nothing and are still worth standing
   * in: the square, and the venue on it. Neither is a `VenueDef` — you do
   * not buy a park — so neither can be found the way a shop counter is, and
   * the proof pack would otherwise have to walk a raccoon seventy metres
   * under software rendering to photograph them. Same instrument, same
   * dev-only gate in `placeStore.ts`, same rule: it moves nobody anywhere a
   * portal could not have taken them.
   */
  const open = openPlace(layout, venueId);
  if (open !== null) return open;

  const venue = VENUES.find((candidate) => candidate.id === venueId);
  if (venue === undefined) return null;

  /*
   * Which way the raccoon ends up looking, written down once because the two
   * branches below take their facing from data that means different things.
   *
   * An `InteractionPoint.facing` is degrees, and it is already the way the
   * raccoon looks while using the thing — the apartment's own type says so —
   * so it is converted and left alone. A `Counter.facing` is the *keeper's*
   * look, out over the counter at whoever walks up, so the customer's is that
   * turned around. Both end up with a raccoon facing the counter, which is
   * the convention: you look at what you are buying from.
   */
  const inside = interiorCounter(venue.place);
  if (inside !== null) {
    const spot = inside.object.interactAt;
    if (spot === undefined) return null;
    return {
      place: venue.place,
      landing: { x: spot.x, z: spot.z, facing: radiansFromDegrees(spot.facing) },
    };
  }

  const counter = streetCounters(layout).find((candidate) => candidate.venue.id === venueId);
  if (counter === undefined) return null;
  return {
    place: layout.def.id,
    /* The keeper's facing, turned around: the customer looks back at him. */
    landing: { x: counter.stand.x, z: counter.stand.z, facing: counter.facing + Math.PI },
  };
}
