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
  'garage-door',
]);

/** Hung from the ceiling, which the low camera never takes away. */
const FROM_CEILING: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'ceiling-light',
  'ceiling-fan',
  'pendant-lamp',
]);

/**
 * What fills a hole in a wall or runs its length: it is the wall, and ends
 * where the wall ends. Everything else on a wall is a thing of its own, and
 * goes whole.
 */
const PART_OF_WALL: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'window',
  'glazing',
  'curtains',
  'door',
  'garage-door',
]);

/** True for what is cut where its wall is cut, rather than cleared whole. */
export function cutWithItsWall(object: Pick<InteriorObjectDef, 'kind' | 'elevation'>): boolean {
  return hangsOnWall(object) && PART_OF_WALL.has(object.kind);
}

/** Higher off the floor than any table or counter: a sconce, a wall cupboard, a high shelf. */
const HUNG_ABOVE_M = 1.2;

/**
 * True for anything that hangs on a wall: the wall-mounted kinds, and
 * whatever else is fixed up a wall rather than standing on the floor.
 */
export function hangsOnWall(
  object: Pick<InteriorObjectDef, 'kind' | 'elevation'> & Partial<Pick<InteriorObjectDef, 'kit'>>,
): boolean {
  if (WALL_MOUNTED.has(object.kind)) return true;
  /* A cove light runs along the top of a wall: without the wall it is a beam in mid-air. */
  if (object.kit?.includes('/cove-') === true) return true;
  /* A panel is the wall's own face, floor to ceiling. */
  if (object.kit?.includes('/fluted-panel') === true) return true;
  return (object.elevation ?? 0) >= HUNG_ABOVE_M && !FROM_CEILING.has(object.kind);
}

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
  if (!hangsOnWall(object)) return false;
  return cut.some(
    (wall) => distanceToWall(object.x, object.z, wall) <= ON_WALL + wall.thickness / 2,
  );
}

/** The parts of an object this file reads. */
type Placed = Pick<
  InteriorObjectDef,
  'id' | 'kind' | 'x' | 'z' | 'width' | 'depth' | 'height' | 'rotation' | 'elevation'
>;

/**
 * Which of `under` this thing stands on, if any. The one answer to that
 * question: a cut wall's shelf takes its books with it by it, and a counter
 * still to come holds back its kettle (`waitsForItsTable.ts`).
 *
 * It goes by where the thing is, not by a list of kinds: the list had left
 * out the bread bin. What is itself fixed to a wall or hung from the ceiling
 * stands on nothing, whatever is under it.
 */
export function standingOn<T extends Placed>(object: Placed, under: readonly T[]): T | undefined {
  const base = object.elevation ?? 0;
  if (base <= 0 || WALL_MOUNTED.has(object.kind) || FROM_CEILING.has(object.kind)) return undefined;
  let best: T | undefined;
  let nearest = ON_SHELF;
  for (const surface of under) {
    if (surface.id === object.id) continue;
    const gap = Math.abs(base - ((surface.elevation ?? 0) + surface.height));
    if (gap > nearest) continue;
    /*
     * The surface's footprint, turned as it is turned, with a hand's width of
     * slack at each edge: a book is set down near an edge as often as in the
     * middle.
     */
    const turn = (surface.rotation * Math.PI) / 180;
    const dx = object.x - surface.x;
    const dz = object.z - surface.z;
    const along = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn));
    const across = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn));
    if (along > surface.width / 2 + 0.1 || across > surface.depth / 2 + 0.1) continue;
    nearest = gap;
    best = surface;
  }
  return best;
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
  const orphans = objects.filter((object) => standingOn(object, shelves) !== undefined);
  return new Set([...dropped, ...orphans].map((object) => object.id));
}

/**
 * What each raised thing in the home comes to rest on, by id, down to the
 * piece at the bottom: a book on a tray on a table is on the table. A thing
 * with nothing under it is not in the list.
 */
export function carriedBy(
  objects: readonly (Placed & { readonly id: string })[],
): ReadonlyMap<string, string> {
  const under = new Map<string, string>();
  for (const thing of objects) {
    const surface = standingOn(thing, objects);
    if (surface !== undefined) under.set(thing.id, surface.id);
  }
  const bottom = new Map<string, string>();
  for (const id of under.keys()) {
    let at = under.get(id) ?? id;
    /* Data cannot stack a thing on itself; the count only keeps a mistake from hanging the page. */
    for (let steps = 0; steps < 8; steps += 1) {
      const next = under.get(at);
      if (next === undefined || next === id) break;
      at = next;
    }
    bottom.set(id, at);
  }
  return bottom;
}
