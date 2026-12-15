/**
 * Where the self-opening doors hang, and which way one swings.
 *
 * Pure: the walls a view builds in, the leaves out. `AutoDoors.tsx` draws and
 * moves them. A doorway is an opening in a full-height wall that is wide
 * enough for a person and narrow enough to be a door rather than an arch,
 * and that no door object in the data already fills.
 */

import { AUTO_DOOR, type InteriorObjectDef, type WallDef } from '@roomate/content';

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
