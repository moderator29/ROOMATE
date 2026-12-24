/**
 * The floor outside a street door.
 *
 * A room ends at its walls, and the edge of its plan holds him in even where
 * the wall has a doorway in it. Here the plan goes on for a stride past each
 * wall with a street door in it, and everything past that wall but the
 * doorway's own width is solid: he walks out through the door or not at all.
 */

import { STREET_DOOR, type DoorSide } from '@roomate/content';
import type { Bounds, Obstacles } from './collision.js';

export interface StreetDoorway {
  readonly side: DoorSide;
  /** The doorway's middle on the floor, and its clear width. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  /** False for one that is there and stays shut. */
  readonly opens: boolean;
}

/** How far out of the room a point is, through a door on that side: less than none inside. */
export function pastDoor(
  at: { readonly x: number; readonly z: number },
  { side }: Pick<StreetDoorway, 'side'>,
  { arena }: Obstacles,
): number {
  if (side === 'north') return arena.minZ - at.z;
  if (side === 'south') return at.z - arena.maxZ;
  if (side === 'west') return arena.minX - at.x;
  return at.x - arena.maxX;
}

export function withStreetDoors(room: Obstacles, doors: readonly StreetDoorway[]): Obstacles {
  if (doors.length === 0) return room;
  const { arena } = room;
  const out = STREET_DOOR.outside;
  const wider: { -readonly [side in keyof Bounds]: number } = { ...arena };
  const sealed: Bounds[] = [];
  for (const side of ['north', 'south', 'east', 'west'] as const) {
    const here = doors.filter((door) => door.side === side);
    if (here.length === 0) continue;
    const alongX = side === 'north' || side === 'south';
    const [from, to] = alongX ? [arena.minX, arena.maxX] : [arena.minZ, arena.maxZ];
    const strip = (a: number, b: number): Bounds => {
      if (side === 'north') return { minX: a, maxX: b, minZ: arena.minZ - out, maxZ: arena.minZ };
      if (side === 'south') return { minX: a, maxX: b, minZ: arena.maxZ, maxZ: arena.maxZ + out };
      if (side === 'west') return { minX: arena.minX - out, maxX: arena.minX, minZ: a, maxZ: b };
      return { minX: arena.maxX, maxX: arena.maxX + out, minZ: a, maxZ: b };
    };
    let cursor = from;
    const ways = here
      .filter((door) => door.opens)
      .map((door) => ({ at: alongX ? door.x : door.z, half: door.width / 2 }))
      .sort((a, b) => a.at - b.at);
    for (const { at, half } of ways) {
      if (at - half > cursor) sealed.push(strip(cursor, at - half));
      cursor = Math.max(cursor, at + half);
    }
    if (cursor < to) sealed.push(strip(cursor, to));
    if (side === 'north') wider.minZ -= out;
    else if (side === 'south') wider.maxZ += out;
    else if (side === 'west') wider.minX -= out;
    else wider.maxX += out;
  }
  return { ...room, boxes: [...room.boxes, ...sealed], arena: wider };
}
