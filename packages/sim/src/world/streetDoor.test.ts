import { describe, expect, it } from 'vitest';
import { INTERIORS, MOVEMENT, STREET_DOOR, STREET_DOORS } from '@roomate/content';
import { moveWithCollision, type Position } from './collision.js';
import { buildObstacles } from './obstacles.js';
import { pastDoor, withStreetDoors, type StreetDoorway } from './streetDoor.js';

const PLACES = [...new Set(STREET_DOORS.map(({ from }) => from))];
const OUT = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] } as const;

function doorsOf(place: string): readonly (StreetDoorway & { readonly id: string })[] {
  return STREET_DOORS.filter(({ from }) => from === place).map(({ id, objectId, side, to }) => {
    const object = INTERIORS[place]?.objects.find((o) => o.id === objectId);
    if (object === undefined) throw new Error(`${id} hangs on nothing`);
    return {
      id,
      side,
      x: object.x,
      z: object.z,
      width: Math.max(object.width, object.depth),
      opens: to !== null,
    };
  });
}

describe.each(PLACES)('the street doors of %s', (place) => {
  const interior = INTERIORS[place];
  if (interior === undefined) throw new Error(`${place} has no inside`);
  const room = buildObstacles(interior);
  const doors = doorsOf(place);
  const open = withStreetDoors(room, doors);

  /** Held straight out of the room from here for four seconds. */
  const walk = (from: Position, side: StreetDoorway['side']): Position => {
    const [dx, dz] = OUT[side];
    let him = from;
    for (let step = 0; step < 120; step += 1) {
      const pace = MOVEMENT.walkSpeed / 30;
      him = moveWithCollision(him, dx * pace, dz * pace, MOVEMENT.radius, open);
    }
    return him;
  };

  it.each(doors.map((door) => [door.id, door] as const))(
    '%s: through it when it opens, and not when it is shut',
    (_, door) => {
      const [dx, dz] = OUT[door.side];
      for (const off of [-0.5, 0, 0.5]) {
        const from = { x: door.x - dx * 1.6 + dz * off, z: door.z - dz * 1.6 + dx * off };
        const past = pastDoor(walk(from, door.side), door, room);
        if (door.opens) expect(past).toBeGreaterThan(STREET_DOOR.throughAt);
        else expect(past).toBeLessThan(0);
      }
    },
  );

  it('lets nobody out anywhere else along those walls', () => {
    for (const { side } of doors) {
      const alongX = side === 'north' || side === 'south';
      const long = alongX ? interior.width : interior.depth;
      for (let at = 0.5; at < long; at += 0.5) {
        const near = doors.some(
          (door) => door.side === side && Math.abs((alongX ? door.x : door.z) - at) < door.width,
        );
        if (near) continue;
        const inset = 1.2;
        const from = {
          x: alongX ? at : side === 'west' ? inset : interior.width - inset,
          z: alongX ? (side === 'north' ? inset : interior.depth - inset) : at,
        };
        expect(pastDoor(walk(from, side), { side }, room), String(at)).toBeLessThanOrEqual(0.001);
      }
    }
  });
});
