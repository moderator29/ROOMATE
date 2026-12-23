import { describe, expect, it } from 'vitest';
import { INTERIORS, MOVEMENT, ROOM_NOTICES, isPublicPlace } from '@roomate/content';
import { clearLine, isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import { routeBetween } from '../ai/navigate.js';
import { nearestThing, publicSeats, roomThings, seatFrameIn, seatsOf } from './roomThings.js';

/** Public places with nothing to do in them, and why. This list may only shrink. */
const NOTHING_TO_DO: Readonly<Record<string, string>> = {
  'fern-close-ground': 'a street, not a room',
};

const ROOMS = Object.entries(INTERIORS)
  .filter(([place]) => isPublicPlace(place))
  .map(([place, room]) => ({ place, room, obstacles: buildObstacles(room) }));

describe('the gold key in public rooms', () => {
  for (const { place, room, obstacles } of ROOMS) {
    if (room.id in NOTHING_TO_DO) continue;
    const things = roomThings(room, obstacles);

    it(`${room.id} has two things to do, one of them a seat where it has seats`, () => {
      expect(things.length).toBeGreaterThanOrEqual(2);
      const seats = room.objects.flatMap(seatsOf);
      if (seats.length > 0) expect(things.some(({ does }) => does === 'sit')).toBe(true);
    });

    it(`${room.id} offers every notice it has written`, () => {
      const written = (ROOM_NOTICES[room.id] ?? []).map(({ objectId }) => objectId);
      expect(things.filter(({ line }) => line !== null).map(({ id }) => id)).toEqual(written);
    });

    it(`${room.id} can be walked to from its door, every thing of it`, () => {
      const from = room.spawnPoints[0];
      if (from === undefined) throw new Error('nowhere to come in');
      for (const { id, object } of things) {
        const to = object.interactAt;
        expect(isWalkable(to.x, to.z, MOVEMENT.radius, obstacles), id).toBe(true);
        const route = routeBetween(room, from, to);
        const last = route[route.length - 1] ?? from;
        expect(clearLine(last, to, MOVEMENT.radius, obstacles), id).toBe(true);
      }
    });

    it(`${room.id} sits him where the server has him`, () => {
      for (const { does, object, seat, at } of things) {
        if (does !== 'sit') continue;
        const known = publicSeats(place, object.id);
        if (known === null || known === 'no-room') throw new Error(`no ${object.id}`);
        expect(known.seats[seat]).toMatchObject({ x: at.x, z: at.z });
        const frame = seatFrameIn(room, object.id, seat);
        expect(frame?.head.x).toBeCloseTo(at.x, 3);
        expect(frame?.head.z).toBeCloseTo(at.z, 3);
      }
    });
  }

  it('leaves out only the places it names', () => {
    const empty = ROOMS.filter(({ room, obstacles }) => roomThings(room, obstacles).length === 0);
    expect(empty.map(({ room }) => room.id)).toEqual(Object.keys(NOTHING_TO_DO));
  });

  it('says a short line, and never the same one twice', () => {
    const lines = Object.values(ROOM_NOTICES).flatMap((notices) => notices.map((n) => n.line));
    expect(new Set(lines).size).toBe(lines.length);
    for (const line of lines) expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
  });

  it('means the nearest seat, and passes over one that is taken', () => {
    const found = ROOMS.find(({ room }) => room.id === 'tern-house-lobby');
    if (found === undefined) throw new Error('no lobby');
    const things = roomThings(found.room, found.obstacles).filter(({ does }) => does === 'sit');
    const [first] = things;
    if (first === undefined) throw new Error('nowhere to sit');
    const here = first.object.interactAt;
    const near = nearestThing(things, here, () => false);
    expect(near).not.toBeNull();
    expect(nearestThing(things, here, ({ id }) => id === near?.id)?.id).not.toBe(near?.id);
    expect(nearestThing(things, { x: 99, z: 99 }, () => false)).toBeNull();
  });
});
