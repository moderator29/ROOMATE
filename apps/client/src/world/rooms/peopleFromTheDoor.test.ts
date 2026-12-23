/**
 * Every public room has people in it, and whoever comes in walks towards
 * them: they are before him as he stands, and not at the far end only.
 */

import { describe, expect, it } from 'vitest';
import {
  FORKYARD_CROWD,
  GLASSWHARF_CROWD,
  MEND_CROWD,
  OVERNIGHT_AREAS,
  OVERNIGHT_GUESTS,
  OVERNIGHT_LOBBY,
  OVERNIGHT_PRIVATE_PLACES,
  OVERNIGHT_STAFF,
  PORTALS,
  ROOM_LIFE,
  SEED_PLACES,
  SHOWROOMS,
  THE_MEND,
  interiorAt,
  interiorSetting,
  isHomeInterior,
  type PlaceCrowdDef,
} from '@roomate/content';
import { fillPlace } from '@roomate/sim';
import { placeVisitors } from '../people/crowdPlan.ts';
import { landingFor } from '../place/arrive.ts';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Everybody who stays where they are; whoever walks through comes on top. */
const everybody = (crowd: PlaceCrowdDef): readonly Spot[] => [
  ...crowd.posted,
  ...placeVisitors(crowd).map((one) => (one.kind === 'seat' ? one.anchor : one)),
];

/** The hotel fills by the hour: one in the afternoon, as the sheet is taken. */
function lobbyAt(hour: number): readonly Spot[] {
  const interior = interiorAt(OVERNIGHT_LOBBY);
  if (interior === null) return [];
  const { staff, guests } = fillPlace({
    place: OVERNIGHT_LOBBY,
    hour,
    areas: OVERNIGHT_AREAS,
    staff: OVERNIGHT_STAFF,
    slots: OVERNIGHT_GUESTS,
    privatePlaces: OVERNIGHT_PRIVATE_PLACES,
  });
  return [
    ...staff,
    ...guests.flatMap(({ spot }): Spot[] => {
      if (spot.kind !== 'seat') return [spot];
      const seat = interior.objects.find(({ id }) => id === spot.objectId)?.restAt?.[spot.seat];
      return seat === undefined ? [] : [seat];
    }),
  ];
}

const PEOPLE = new Map<string, readonly Spot[]>([
  ...Object.entries(ROOM_LIFE).flatMap(([id, { crowd }]) =>
    crowd === undefined ? [] : [[id, everybody(crowd)] as const],
  ),
  ...SHOWROOMS.map(({ interior, crowd }) => [interior.id, everybody(crowd)] as const),
  ...[FORKYARD_CROWD, GLASSWHARF_CROWD].map(
    (crowd) => [crowd.interior.id, everybody(crowd)] as const,
  ),
  [
    MEND_CROWD.interior.id,
    [...everybody(MEND_CROWD), ...THE_MEND.objects.filter(({ kind }) => kind === 'staff')],
  ],
  [interiorAt(OVERNIGHT_LOBBY)?.id ?? '', lobbyAt(13)],
]);

/** Who are seen to elsewhere: another lane's rooms, and two whose crowd is a scene of its own. The list only shrinks. */
const OPEN = [
  'keyhole-lettings',
  'landlord-home',
  'number-14-fifth',
  'number-14-ground',
  'number-14-third',
  'overnight-floor-9',
  'overnight-roof',
  'overnight-room-904',
  'riverside-intl',
  'tern-house-12',
  'tern-house-lobby',
  'the-deep-end',
];

/** As far as a face is still somebody's, metres. */
const IN_SIGHT_M = 14;
/** Up to this many square metres a room is a small one. */
const SMALL_M2 = 130;

const ROOMS = [
  ...new Set(
    SEED_PLACES.flatMap(({ id }) => {
      const interior = interiorAt(id);
      return interior === null ||
        isHomeInterior(interior.id) ||
        interiorSetting(interior.id).openAir === true
        ? []
        : [id];
    }),
  ),
];

describe('the people of a public room', () => {
  it('are in every one of them, but for those still open', () => {
    const without = ROOMS.map((id) => interiorAt(id)?.id ?? '').filter((id) => !PEOPLE.has(id));
    expect(without.sort()).toEqual(OPEN);
  });

  it('are seen from the door: five in a big room, two in a small one', () => {
    for (const place of ROOMS) {
      const interior = interiorAt(place);
      const people = PEOPLE.get(interior?.id ?? '');
      if (interior === null || people === undefined) continue;
      /* The way in from outside: its street door, or where the map puts him down. */
      const door = PORTALS.find(({ to, kind }) => to === place && kind === 'street');
      const arrival = SEED_PLACES.find(({ id }) => id === place)?.arrival;
      const landing = door === undefined ? arrival : landingFor(door);
      if (landing === undefined) throw new Error(place);
      const seen = people.filter(({ x, z }) => {
        const [dx, dz] = [x - landing.x, z - landing.z];
        const ahead = dx * Math.sin(landing.facing) + dz * Math.cos(landing.facing);
        /* Within sight, and within a third of a turn of the way he walks. */
        return Math.hypot(dx, dz) < IN_SIGHT_M && ahead > Math.hypot(dx, dz) * 0.5;
      }).length;
      const wanted = interior.width * interior.depth > SMALL_M2 ? 5 : 2;
      expect(seen, `${interior.id} from ${door?.id ?? 'its arrival'}`).toBeGreaterThanOrEqual(
        wanted,
      );
    }
  });
});
