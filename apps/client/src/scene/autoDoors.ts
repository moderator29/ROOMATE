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
  STREET_DOORS,
  type InteriorObjectDef,
  type WallDef,
  hostAtDoor,
  type CharacterId,
} from '@roomate/content';
import { enters, solidBox, type SolidBox } from './camera/clearance.ts';
import { hangsOnWall } from './props/wallMounts.ts';
import { wallRuns } from './wallRuns.ts';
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
  /** How far round each leaf goes, in radians, swung to the wall's own +z side and to the other. */
  readonly swings: readonly { readonly front: number; readonly back: number }[];
}

export function doorways(
  walls: readonly WallDef[],
  objects: readonly InteriorObjectDef[],
  cut: ReadonlySet<string> = new Set(),
): Doorway[] {
  const doors = objects.filter((o) => o.kind === 'door');
  const found: Doorway[] = [];
  const blocks = behindDoors(walls, objects);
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
      const door: Omit<Doorway, 'swings'> = {
        id: `${wall.id}@${opening.at.toFixed(2)}`,
        x,
        z,
        angle: Math.atan2(-(z2 - z1), x2 - x1),
        width: opening.width,
        leaves: opening.width > AUTO_DOOR.singleUpTo ? 2 : 1,
        cut: cut.has(wall.id),
      };
      const swings = Array.from({ length: door.leaves }, (_, index) => {
        const leaf = leafAt(door, index);
        /* The first leaf turns one way about its post and the second the other. */
        const front = index === 0 ? -1 : 1;
        return {
          front: foldOf(leaf, front, wall, blocks),
          back: foldOf(leaf, front === 1 ? -1 : 1, wall, blocks),
        };
      });
      found.push({ ...door, swings });
    }
  }
  return found;
}

interface Block {
  readonly wall: string | null;
  readonly box: SolidBox;
}

/** Higher than this off the floor a thing is over the door's head, in metres; lower than `FLAT` it lies on the floor. */
const OVER_HEAD = 2.1;
const FLAT = 0.06;
/** A leaf over a metre long opens into a corridor under one: on its way round its edge may pass this far into what it passes, in metres. Stopped straight out it would stand across the whole corridor. */
const GRAZE = 0.24;
/** A picture is thinner than this, and a leaf folds back over it, in metres. */
const THIN = 0.1;

/** What a leaf could swing into: the walls between their openings, and everything that stands or hangs. */
function behindDoors(
  walls: readonly WallDef[],
  objects: readonly InteriorObjectDef[],
): readonly Block[] {
  const heights = { full: 3, low: 1, doorHead: OVER_HEAD };
  return [
    ...walls.flatMap((wall) =>
      wallRuns(wall, false, [], heights)
        .filter((run) => run.band === undefined)
        .map(({ centre: [x, z], length, thickness, angle }) => ({
          wall: wall.id,
          box: solidBox(x, z, length / 2, thickness / 2, angle, 0, 3),
        })),
    ),
    ...objects
      .filter(
        (o) =>
          (o.elevation ?? 0) < OVER_HEAD &&
          o.height > FLAT &&
          o.kind !== 'door' &&
          !(hangsOnWall(o) && o.depth < THIN),
      )
      .map((o) => ({
        wall: null,
        box: solidBox(o.x, o.z, o.width / 2, o.depth / 2, (o.rotation * Math.PI) / 180, 0, 3),
      })),
  ];
}

/** How far round a leaf goes on one side: right back beside its opening, or straight out where it would hit something on the way. */
function foldOf(leaf: Leaf, side: 1 | -1, own: WallDef, blocks: readonly Block[]): number {
  const straight = (AUTO_DOOR.swing * Math.PI) / 180;
  const off = own.thickness / 2 + AUTO_DOOR.foldsOff;
  const folded = Math.PI - Math.asin(Math.min(1, off / leaf.length));
  for (let angle = straight; angle <= folded; angle += 0.1) {
    const heading = leaf.heading + side * angle;
    const [dx, dz] = [Math.sin(heading), Math.cos(heading)];
    /* From a little off the post, which stands in its own wall. */
    const [x, z] = [leaf.x + dx * 0.1, leaf.z + dz * 0.1];
    const hits = blocks.some(({ wall, box }) => {
      if (wall === own.id) return false;
      const at = enters(box, x, z, dx, dz);
      return at !== null && at < leaf.length - 0.1 - GRAZE;
    });
    if (hits) return straight;
  }
  return folded;
}

/** How far a doorway's leaf turns, wide open, swinging to `side` about its post. */
export function swingOf(door: Doorway, index: number, side: 1 | -1): number {
  const swings = door.swings[index];
  if (swings === undefined) return (AUTO_DOOR.swing * Math.PI) / 180;
  return (side === -1) === (index === 0) ? swings.front : swings.back;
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
  [...PORTALS, ...STREET_DOORS]
    .filter((portal) => portal.to !== null && OVERNIGHT_KEYED_DOORS[portal.id] === undefined)
    .map((portal) => portal.objectId),
);

/**
 * Whether a door object opens to whoever walks up. A neighbour's, a locked
 * store's and a hotel room's before the key card stay shut: they used to
 * swing wide for anybody on the landing and then say they were locked. So
 * does a friend's, unless `who` is playing the friend who lives there: he is
 * let in after the knock (`callOn`), or he is not.
 */
export function opensOnApproach(door: InteriorObjectDef, who: CharacterId | null): boolean {
  if (door.kind !== 'door' || !ENTERED.has(door.id)) return false;
  const host = hostAtDoor(door.id);
  return host === null || host.who === who;
}

/** A friend's front door: it opens when he has come to it (`doorAnswered`), away from whoever knocked. */
export const waitsForAnswer = (door: InteriorObjectDef, who: CharacterId | null): boolean =>
  door.kind === 'door' && hostAtDoor(door.id) !== null && !opensOnApproach(door, who);

/** When a door object starts to open and when it is done, as metres from its middle. */
export function inwardReach(door: InteriorObjectDef): {
  readonly reach: number;
  readonly openBy: number;
} {
  const openBy = Math.max(door.width, door.depth) + AUTO_DOOR.inward.clear;
  return { reach: openBy + AUTO_DOOR.inward.runUp, openBy };
}

/** Open this far, a door on its way round is a way through and no more a wall to the lens. Where it comes to rest it is one again. */
const WAY_THROUGH = 0.3;
export const solidToTheLens = ({ open }: Swing): boolean => open < WAY_THROUGH || open >= 1;

/** One of a doorway's leaves on the floor: the first hangs from the start jamb, the second mirrors it. */
export function leafAt(door: Omit<Doorway, 'swings'>, index: number): Leaf {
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

/**
 * Who holds a doorway for the lens: the lens itself, in it or before it, or,
 * at a door that is open, a stand-in on the sill for as long as the view of
 * him goes by within reach of the leaf. Null where nobody need.
 */
export function holdsForLens(
  door: Pick<Doorway, 'x' | 'z'>,
  swing: Swing,
  lens: FloorSpot,
  him: FloorSpot,
): FloorSpot | null {
  if (Math.hypot(lens.x - door.x, lens.z - door.z) < AUTO_DOOR.lensOpens) return lens;
  if (swing.open <= 0) return null;
  const [dx, dz] = [him.x - lens.x, him.z - lens.z];
  const along =
    ((door.x - lens.x) * dx + (door.z - lens.z) * dz) / Math.max(dx * dx + dz * dz, 1e-6);
  const at = Math.min(1, Math.max(0, along));
  const off = Math.hypot(lens.x + dx * at - door.x, lens.z + dz * at - door.z);
  return off < AUTO_DOOR.lensHolds ? door : null;
}

/** Moves one swing a frame on: who is in reach opens it, nobody closes it. */
export function advance(
  swing: Swing,
  x: number,
  z: number,
  people: readonly FloorSpot[],
  step: number,
  /** `openBy` null: by its clock alone, for a door he already stands at. */
  { reach, openBy }: { readonly reach: number; readonly openBy: number | null },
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
      openBy === null ? 0 : openAtLeast(best, reach, openBy),
      Math.min(1, swing.open + step / AUTO_DOOR.openSeconds),
    );
  } else if (swing.hold > 0) {
    swing.hold -= step;
  } else if (swing.open > 0) {
    swing.open = Math.max(0, swing.open - step / AUTO_DOOR.closeSeconds);
  }
  return nearest;
}
