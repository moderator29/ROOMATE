/**
 * What has to go when the wall it is screwed to is cut away.
 *
 * The camera is fixed to the south-east and the walls between it and the room
 * are cut to a lip, which is how a cutaway box works and is not in question.
 * What was in question is everything hanging on those walls: a picture frame
 * stayed at 1.3 m with nothing behind it, a clock sat half off its own wall,
 * a curtain rail floated over the window it was never drawn beside. At
 * 1440x900 you can count four of them, and `docs/SUGGESTIONS.md` #26 counts
 * the same four.
 *
 * So a wall-mounted prop goes with its wall. Two rules, in order:
 *
 * 1. A thing that hangs on a wall is dropped when that wall is cut.
 * 2. A thing that was standing on a dropped shelf is dropped with it —
 *    otherwise the fix trades a floating shelf for a floating mug.
 *
 * Pure, and takes plain data rather than the scene, so the rule is testable
 * without a renderer.
 */

import type { InteriorObjectDef, ObjectKind, WallDef } from '@roomate/content';

/**
 * The kinds that are fixed to a wall rather than standing on the floor.
 *
 * `rail` is the balcony rail, which stands on the slab, and `postbox` is
 * screwed to the ground floor's north wall, which is never cut — both are
 * listed for the kind they are, not for where they happen to be today.
 */
export const WALL_MOUNTED: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'picture',
  'clock',
  'shelf',
  'pinboard',
  'bunting',
  'sign',
  'window',
  'glazing',
  'air-con',
  'curtains',
  'towel-rail',
  'door',
  'mirror',
  'postbox',
  'ac-split',
  'tv-wall',
  'curtains',
  'garage-door',
]);

/** Hung from the ceiling, which the low camera never takes away. */
const FROM_CEILING: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'ceiling-light',
  'ceiling-fan',
  'pendant-lamp',
]);

/** Higher off the floor than any table or counter: a sconce, a wall cupboard, a high shelf. */
const HUNG_ABOVE_M = 1.2;

/**
 * True for anything that goes when the wall near the low camera fades
 * (`camera/wallFade.ts`): the wall-mounted kinds, and whatever else is
 * fixed up a wall rather than standing on the floor or a surface.
 */
export function hangsOnWall(object: Pick<InteriorObjectDef, 'kind' | 'elevation'>): boolean {
  if (WALL_MOUNTED.has(object.kind)) return true;
  return (object.elevation ?? 0) >= HUNG_ABOVE_M && !FROM_CEILING.has(object.kind);
}

/** The small things that sit on a surface and would be left behind by one. */
const CARRIED_BY_SURFACE: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'mug',
  'books',
  'bowl',
  'bottle',
  'laptop',
  'plant',
  'cable',
  'charger',
  'towel',
  'throw',
]);

/**
 * How far from a wall's centre line a prop can be and still be on it, in
 * metres. A picture hangs within a few centimetres of its wall; half a metre
 * is generous enough for a deep shelf and tight enough that a sideboard
 * standing against the next wall along is never mistaken for a wall fixing.
 */
const ON_WALL = 0.5;

/** How far above a dropped shelf a thing can sit and still be on it. */
const ON_SHELF = 0.12;

/** Shortest distance from a point to a wall segment, in metres. */
function distanceToWall(x: number, z: number, wall: WallDef): number {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < 1e-9) return Math.hypot(x - x1, z - z1);
  const along = Math.min(1, Math.max(0, ((x - x1) * dx + (z - z1) * dz) / lengthSquared));
  return Math.hypot(x - (x1 + along * dx), z - (z1 + along * dz));
}

/** True when this prop is fixed to one of the walls that has been cut away. */
function onACutWall(object: InteriorObjectDef, cut: readonly WallDef[]): boolean {
  if (!WALL_MOUNTED.has(object.kind)) return false;
  return cut.some(
    (wall) => distanceToWall(object.x, object.z, wall) <= ON_WALL + wall.thickness / 2,
  );
}

/** True when this prop is standing on top of one of the dropped shelves. */
function standingOn(object: InteriorObjectDef, shelves: readonly InteriorObjectDef[]): boolean {
  if (!CARRIED_BY_SURFACE.has(object.kind)) return false;
  const base = object.elevation ?? 0;
  if (base <= 0) return false;
  return shelves.some((shelf) => {
    const top = (shelf.elevation ?? 0) + shelf.height;
    if (Math.abs(base - top) > ON_SHELF) return false;
    // The shelf's footprint, with a hand's width of slack at each end: a book
    // is set down near an edge as often as in the middle.
    const halfWidth = shelf.width / 2 + 0.1;
    const halfDepth = shelf.depth / 2 + 0.1;
    return Math.abs(object.x - shelf.x) <= halfWidth && Math.abs(object.z - shelf.z) <= halfDepth;
  });
}

/**
 * The ids of every object that must not be drawn, given the walls that were
 * cut down to a lip for this view.
 */
export function hiddenOnCutWalls(
  objects: readonly InteriorObjectDef[],
  cut: readonly WallDef[],
): ReadonlySet<string> {
  if (cut.length === 0) return new Set<string>();
  const dropped = objects.filter((object) => onACutWall(object, cut));
  if (dropped.length === 0) return new Set<string>();
  const shelves = dropped.filter((object) => object.kind === 'shelf');
  const orphans = objects.filter((object) => standingOn(object, shelves));
  return new Set([...dropped, ...orphans].map((object) => object.id));
}
