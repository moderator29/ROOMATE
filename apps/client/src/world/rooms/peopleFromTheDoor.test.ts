/**
 * Every public room has people in it, and whoever comes in walks towards
 * them: they are before him as he stands, and not at the far end only.
 */

import { describe, expect, it } from 'vitest';
import {
  FORKYARD_CROWD,
  GLASSWHARF_CROWD,
  INTERIORS,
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
import {
  buildObstacles,
  fillPlace,
  roomThings,
  seatsOf,
  stepMovement,
  type MoverState,
} from '@roomate/sim';
import { placeVisitors } from '../people/crowdPlan.ts';
import { forgetRoom, goTo, roomWalk, stepRoomWalk, useRoomKey } from '../room/roomThing.ts';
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

/** Somebody this near a seat is in it, as the gold key has it (`RoomKey`). */
const IN_SEAT_M = 0.45;

describe('the gold key in a public room', () => {
  const ours = Object.values(INTERIORS).filter(({ id }) => id in ROOM_LIFE);

  it.each(ours.map((room) => [room.id, room] as const))(
    'gives him every seat drawn in %s, two things to look at, and leaves him seats',
    (id, room) => {
      const things = roomThings(room, buildObstacles(room));
      const seats = room.objects.flatMap(seatsOf).map((seat) => seat.id);
      const sit = things.filter(({ does }) => does === 'sit');
      expect(sit.map((one) => one.id)).toEqual(seats);
      expect(things.length - sit.length).toBeGreaterThanOrEqual(2);
      const free = sit.filter(
        ({ at }) =>
          !(PEOPLE.get(id) ?? []).some(({ x, z }) => Math.hypot(x - at.x, z - at.z) < IN_SEAT_M),
      );
      expect(
        free.length,
        `${id}: ${String(free.length)} of ${String(sit.length)} free`,
      ).toBeGreaterThanOrEqual(Math.min(2, sit.length));
    },
  );

  it.each(ours.map((room) => [room.id, room] as const))(
    'walks him from the way in to every seat of %s, and he is sitting in it',
    async (_id, room) => {
      const obstacles = buildObstacles(room);
      const from = room.spawnPoints[0] ?? { x: room.width / 2, z: room.depth / 2 };
      for (const thing of roomThings(room, obstacles).filter(({ does }) => does === 'sit')) {
        forgetRoom();
        const body: { current: MoverState } = { current: { ...from, facing: 0, speed: 0 } };
        await goTo(thing, { room, obstacles, line: null }, body);
        for (let i = 0; i < 2400 && useRoomKey.getState().busy; i += 1) {
          const push = roomWalk() ?? { x: 0, z: 0, run: false };
          body.current = stepMovement(body.current, push, 1 / 30, obstacles);
          stepRoomWalk(body.current, 1 / 30);
          await Promise.resolve();
        }
        const { rest } = useRoomKey.getState();
        expect(rest?.head.x, thing.id).toBeCloseTo(thing.at.x, 3);
        expect(rest?.head.z, thing.id).toBeCloseTo(thing.at.z, 3);
      }
      forgetRoom();
    },
  );
});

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
