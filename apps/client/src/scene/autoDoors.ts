/**
 * Where the self-opening doors hang, and which way one swings.
 *
 * Pure: the walls a view builds in, the leaves out. `AutoDoors.tsx` draws and
 * moves them. A doorway is an opening in a full-height wall that is wide
 * enough for a person and narrow enough to be a door rather than an arch,
 * and that no door object in the data already fills.
 */

import {
  AUTO_DOOR,
  OVERNIGHT_KEYED_DOORS,
  PORTALS,
  type InteriorObjectDef,
  type WallDef,
} from '@roomate/content';
import { openAtLeast, type FloorSpot, type Leaf } from './leafClear.ts';

export interface Doorway {
  readonly id: string;
  /** The doorway's centre on the floor. */
  readonly x: number;
  readonly z: number;
  /** The wall's turn about Y, as the walls are built (`Apartment.tsx`). */
  readonly angle: number;
  /** The clear width between the linings. */
  readonly width: number;
  /** One leaf or a pair. */
  readonly leaves: 1 | 2;
  /** In a wall the cutaway has lowered: the leaf is drawn lowered with it. */
  readonly cut: boolean;
}

export function doorways(
  walls: readonly WallDef[],
  objects: readonly InteriorObjectDef[],
  cut: ReadonlySet<string> = new Set(),
): Doorway[] {
  const doors = objects.filter((o) => o.kind === 'door');
  const found: Doorway[] = [];
  for (const wall of walls) {
    if (wall.kind === 'low') continue;
    const [x1, z1] = wall.from;
    const [x2, z2] = wall.to;
    const length = Math.hypot(x2 - x1, z2 - z1);
    if (length < 0.05) continue;
    for (const opening of wall.openings ?? []) {
      if (opening.doorless === true) continue;
      if (opening.width < AUTO_DOOR.minWidth || opening.width > AUTO_DOOR.doubleUpTo) continue;
      if (
        opening.at - opening.width / 2 < -0.01 ||
        opening.at + opening.width / 2 > length + 0.01
      ) {
        continue;
      }
      const x = x1 + ((x2 - x1) / length) * opening.at;
      const z = z1 + ((z2 - z1) / length) * opening.at;
      const owned = doors.some(
        (door) => Math.hypot(door.x - x, door.z - z) < AUTO_DOOR.ownDoorWithin,
      );
      if (owned) continue;
      found.push({
        id: `${wall.id}@${opening.at.toFixed(2)}`,
        x,
        z,
        angle: Math.atan2(-(z2 - z1), x2 - x1),
        width: opening.width,
        leaves: opening.width > AUTO_DOOR.singleUpTo ? 2 : 1,
        cut: cut.has(wall.id),
      });
    }
  }
  return found;
}

/**
 * Which side of the wall a point is on: +1 or -1 along the wall's own z.
 * A door swings to the side away from the person who opened it.
 */
export function sideOf(doorway: Doorway, x: number, z: number): 1 | -1 {
  const across =
    (x - doorway.x) * Math.sin(doorway.angle) + (z - doorway.z) * Math.cos(doorway.angle);
  return across >= 0 ? 1 : -1;
}

/**
 * Which way a hinged door object swings: +1 or -1 about its hinge, so that
 * it opens into the room it is opened from.
 *
 * The founder's ruling, 15 December: doors open inward, into the room,
 * everywhere. A door object's `interactAt` is where somebody stands to open
 * it, which is the room side; the leaf hangs along the object's local z, so
 * the sign is which side of local x that spot is on. Prop groups turn by
 * `rotation` degrees about Y (`Prop.tsx`), and this undoes that turn.
 * A door with no spot to open it from keeps the swing it always had.
 */
export function inwardSide(door: InteriorObjectDef): 1 | -1 {
  if (door.interactAt === undefined) return -1;
  const turn = (door.rotation * Math.PI) / 180;
  const dx = door.interactAt.x - door.x;
  const dz = door.interactAt.z - door.z;
  const across = dx * Math.cos(turn) - dz * Math.sin(turn);
  return across >= 0 ? 1 : -1;
}

/** How far a door object's leaf turns when it is wide open, in radians. */
export const DOOR_OBJECT_SWING = Math.PI / 2.2;

/**
 * The one angle a door object's leaf stands at, `open` of the way open.
 * Walking up to it (`AutoDoors`) and using it by its verb (`PropAnimator`)
 * both turn the leaf with this, so the two can never swing it different
 * ways or along different curves.
 */
export function doorObjectAngle(door: InteriorObjectDef, open: number): number {
  return easeSwing(open) * DOOR_OBJECT_SWING * inwardSide(door);
}

/** Eased swing: soft at both ends, so it never pops. */
export function easeSwing(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/** A body this near a doorway's middle is in it, and the door is open whoever is knocking. */
const IN_DOORWAY_M = 0.35;

/** True while somebody is rapping on this door and nobody is stood in it: it waits for him to finish. */
export function knockedAt(
  door: { readonly x: number; readonly z: number },
  bodies: readonly (FloorSpot & { readonly knocking: boolean })[],
): boolean {
  const off = (body: FloorSpot): number => Math.hypot(body.x - door.x, body.z - door.z);
  return (
    bodies.some((body) => body.knocking && off(body) < AUTO_DOOR.reach) &&
    !bodies.some((body) => off(body) < IN_DOORWAY_M)
  );
}

/** The door objects somebody may walk up to and go through, by id. */
const ENTERED = new Set(
  PORTALS.filter(
    (portal) => portal.to !== null && OVERNIGHT_KEYED_DOORS[portal.id] === undefined,
  ).map((portal) => portal.objectId),
);

/**
 * Whether a door object opens to whoever walks up. A neighbour's, a locked
 * store's and a hotel room's before the key card stay shut: they used to
 * swing wide for anybody on the landing and then say they were locked.
 */
export function opensOnApproach(door: InteriorObjectDef): boolean {
  return door.kind === 'door' && ENTERED.has(door.id);
}

/** When a door object starts to open and when it is done, as metres from its middle. */
export function inwardReach(door: InteriorObjectDef): {
  readonly reach: number;
  readonly openBy: number;
} {
  const openBy = Math.max(door.width, door.depth) + AUTO_DOOR.inward.clear;
  return { reach: openBy + AUTO_DOOR.inward.runUp, openBy };
}

/** One of a doorway's leaves on the floor: the first hangs from the start jamb, the second mirrors it. */
export function leafAt(door: Doorway, index: number): Leaf {
  const end = index === 0 ? -1 : 1;
  const out = end * (door.width / 2 - AUTO_DOOR.gap);
  const cos = Math.cos(door.angle);
  const sin = Math.sin(door.angle);
  return {
    x: door.x + out * cos,
    z: door.z - out * sin,
    heading: Math.atan2(-end * cos, end * sin),
    length: door.width / door.leaves - AUTO_DOOR.gap,
  };
}

/** A door object's leaf on the floor, from where its hinge sits in the object. */
export function objectLeaf(
  door: InteriorObjectDef,
  hinge: { readonly x: number; readonly z: number },
): Leaf {
  const turn = (door.rotation * Math.PI) / 180;
  const x = hinge.x * Math.cos(turn) + hinge.z * Math.sin(turn);
  const z = -hinge.x * Math.sin(turn) + hinge.z * Math.cos(turn);
  return {
    x: door.x + x,
    z: door.z + z,
    heading: Math.atan2(-x, -z),
    length: Math.hypot(x, z) * 2,
  };
}

export interface Swing {
  /** Linear progress, 0 shut to 1 open; the leaf shows it eased. */
  open: number;
  /** Seconds it still stands open after the last person left. */
  hold: number;
  /** The side it swings to, fixed from the moment it starts to open. */
  side: 1 | -1;
}

/** Moves one swing a frame on: who is in reach opens it, nobody closes it. */
export function advance(
  swing: Swing,
  x: number,
  z: number,
  people: readonly FloorSpot[],
  step: number,
  { reach, openBy }: { readonly reach: number; readonly openBy: number },
): FloorSpot | null {
  let nearest: FloorSpot | null = null;
  let best = reach;
  for (const person of people) {
    const d = Math.hypot(person.x - x, person.z - z);
    if (d < best) {
      best = d;
      nearest = person;
    }
  }
  if (nearest !== null) {
    swing.hold = AUTO_DOOR.holdSeconds;
    swing.open = Math.max(
      openAtLeast(best, reach, openBy),
      Math.min(1, swing.open + step / AUTO_DOOR.openSeconds),
    );
  } else if (swing.hold > 0) {
    swing.hold -= step;
  } else if (swing.open > 0) {
    swing.open = Math.max(0, swing.open - step / AUTO_DOOR.closeSeconds);
  }
  return nearest;
}
