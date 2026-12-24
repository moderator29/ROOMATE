/**
 * Where a bought thing may stand in the flat.
 *
 * Owning a sofa and having a sofa in the living room are two different
 * things, and this is the second one. A player picks a thing they own, picks
 * a spot, and this says yes or says why not — in a sentence, because "cannot
 * go there" with no reason is the part that makes placement feel broken.
 *
 * Deliberately a grid, not free placement. A quarter-metre snap is the flat's
 * own navigation cell, so a placed lamp lines up with the walls and with the
 * furniture that came with the place; and a thumb on a phone cannot honestly
 * ask for anything finer. Four turns, because collision rounds a rotation to
 * a right angle and a sofa at 37 degrees would collide as though it were
 * straight.
 *
 * Five ways a spot can be wrong, and all five are checked:
 *
 * 1. It is not inside one room. A table half in the kitchen and half in the
 *    corridor is a table in a wall.
 * 2. It overlaps the flat's own walls or furniture — the same `Obstacles`
 *    the walking code uses, so the two can never disagree.
 * 3. It stands in a doorway. A doorway is a gap in the collision data rather
 *    than a box, so it has to be worked out from the wall's openings: this is
 *    the one check the obstacle set cannot make on its own.
 * 4. It overlaps something already put down.
 * 5. It would seal the raccoon out of the flat — covered by 1 to 3 in
 *    practice, which is why the doorway margin is generous.
 *
 * Pure and deterministic: no clock, no randomness. Footprints and the grid
 * are tuning and live in `packages/content` as `PLACEABLES` and `PLACEMENT`.
 */

import {
  OVER_A_RUG,
  PLACEMENT,
  cutHome,
  placeableFor,
  type ApartmentDef,
  type ObjectDef,
  type RoomId,
  type WallDef,
} from '@roomate/content';
import { boxBounds, type Bounds, type Obstacles } from '../world/collision.js';

/** One thing the player has put down, as the save file keeps it. */
export interface Placement {
  /** The inventory line this is. One line, one spot. */
  readonly lineId: number;
  readonly itemId: string;
  /** Snapped to the grid, in metres. */
  readonly x: number;
  readonly z: number;
  /** One of `PLACEMENT.turns`. */
  readonly rotation: number;
}

/** Why a spot will not do, in words a player can read. */
export const PLACE_REFUSAL = {
  notPlaceable: 'That one does not stand on a floor.',
  outsideRoom: 'That is half in a wall. Pull it into the room.',
  intoSomething: 'Something is already there.',
  inDoorway: 'That blocks the way through.',
  onTopOfYours: 'One of your own things is standing there.',
  notOwned: 'You do not own that.',
} as const;

export type PlaceCheck = { readonly ok: true } | { readonly ok: false; readonly reason: string };

/** The nearest grid position to a loose number. */
export function snap(value: number): number {
  return Math.round(value / PLACEMENT.grid) * PLACEMENT.grid;
}

/** A turn rounded to one collision understands. */
export function snapTurn(degrees: number): number {
  const wrapped = (((Math.round(degrees / 90) * 90) % 360) + 360) % 360;
  return wrapped;
}

/** The footprint a placement occupies, as an axis-aligned rectangle. */
export function placementBounds(placement: Placement): Bounds | null {
  const def = placeableFor(placement.itemId);
  if (def === undefined) return null;
  return boxBounds({
    x: placement.x,
    z: placement.z,
    width: def.width + PLACEMENT.gap * 2,
    depth: def.depth + PLACEMENT.gap * 2,
    rotation: placement.rotation,
  });
}

function overlaps(a: Bounds, b: Bounds): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function inside(outer: Bounds, inner: Bounds): boolean {
  return (
    inner.minX >= outer.minX - 1e-6 &&
    inner.maxX <= outer.maxX + 1e-6 &&
    inner.minZ >= outer.minZ - 1e-6 &&
    inner.maxZ <= outer.maxZ + 1e-6
  );
}

/**
 * The patch of floor in front of and behind one doorway.
 *
 * Measured along the wall from its `from` end, the way the apartment data
 * writes openings, and widened by `PLACEMENT.doorway` on the walking side so
 * a wardrobe cannot be parked where a raccoon has to turn.
 */
function doorwayBounds(wall: WallDef): Bounds[] {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const length = Math.hypot(x2 - x1, z2 - z1);
  if (length < 1e-6) return [];
  const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  const clear = PLACEMENT.doorway + wall.thickness / 2;
  const start = horizontal ? Math.min(x1, x2) : Math.min(z1, z2);
  const fixed = horizontal ? z1 : x1;

  return (wall.openings ?? []).map((opening) => {
    const from = start + opening.at - opening.width / 2;
    const to = start + opening.at + opening.width / 2;
    return horizontal
      ? { minX: from, maxX: to, minZ: fixed - clear, maxZ: fixed + clear }
      : { minX: fixed - clear, maxX: fixed + clear, minZ: from, maxZ: to };
  });
}

/** Every doorway in the flat, as patches of floor that stay clear. */
export function doorways(apartment: ApartmentDef): readonly Bounds[] {
  return apartment.walls.flatMap(doorwayBounds);
}

/** The room a footprint sits wholly inside, or null when it straddles two. */
export function roomHolding(apartment: ApartmentDef, footprint: Bounds): RoomId | null {
  for (const room of apartment.rooms) {
    const rect: Bounds = {
      minX: room.x[0],
      maxX: room.x[1],
      minZ: room.z[0],
      maxZ: room.z[1],
    };
    if (inside(rect, footprint)) return room.id;
  }
  return null;
}

export interface PlaceContext {
  readonly apartment: ApartmentDef;
  /** The walls and furniture the walking code already knows about. */
  readonly obstacles: Obstacles;
  /** What the player has already put down. */
  readonly placed: readonly Placement[];
}

const isRug = ({ itemId }: Placement): boolean => placeableFor(itemId)?.kind === 'rug';

const NEAR_M = 1e-6;
const same = (a: Bounds, b: Bounds): boolean =>
  Math.abs(a.minX - b.minX) < NEAR_M &&
  Math.abs(a.maxX - b.maxX) < NEAR_M &&
  Math.abs(a.minZ - b.minZ) < NEAR_M &&
  Math.abs(a.maxZ - b.maxZ) < NEAR_M;

/** The furniture a rug may lie under, as the walking code has it. */
function overRugs({ objects }: ApartmentDef): readonly Bounds[] {
  return objects.filter(({ kind }) => OVER_A_RUG.includes(kind)).map(boxBounds);
}

/**
 * Whether this thing can stand here.
 *
 * The caller passes a placement that has already been snapped; `snapPlacement`
 * does that in one step for a screen that only has a tap position.
 */
export function canPlace(context: PlaceContext, placement: Placement): PlaceCheck {
  const footprint = placementBounds(placement);
  if (footprint === null) return { ok: false, reason: PLACE_REFUSAL.notPlaceable };

  /*
   * The walls and the furniture first, then the room. A thing laid over a
   * wall is almost always over a room edge too, because every wall in the
   * flat runs along one; naming the wall is the more useful of the two
   * answers, so it is asked first.
   */
  const under = isRug(placement) ? overRugs(context.apartment) : [];
  for (const box of context.obstacles.solid ?? context.obstacles.boxes) {
    if (!overlaps(footprint, box) || under.some((piece) => same(piece, box))) continue;
    return { ok: false, reason: PLACE_REFUSAL.intoSomething };
  }
  if (roomHolding(context.apartment, footprint) === null) {
    return { ok: false, reason: PLACE_REFUSAL.outsideRoom };
  }
  for (const door of doorways(context.apartment)) {
    if (overlaps(footprint, door)) return { ok: false, reason: PLACE_REFUSAL.inDoorway };
  }
  for (const other of context.placed) {
    if (other.lineId === placement.lineId) continue;
    const taken = placementBounds(other);
    if (taken !== null && overlaps(footprint, taken)) {
      return { ok: false, reason: PLACE_REFUSAL.onTopOfYours };
    }
  }
  return { ok: true };
}

/** A loose tap turned into a placement on the grid. */
export function snapPlacement(
  lineId: number,
  itemId: string,
  x: number,
  z: number,
  rotation = 0,
): Placement {
  return { lineId, itemId, x: snap(x), z: snap(z), rotation: snapTurn(rotation) };
}

/**
 * Put it down, or say why not.
 *
 * Replaces the thing's old spot rather than adding a second one: one
 * inventory line is one object in the room, however many times it is moved.
 */
export function place(
  context: PlaceContext,
  placement: Placement,
):
  | { readonly ok: true; readonly placed: readonly Placement[] }
  | { readonly ok: false; readonly reason: string } {
  const check = canPlace(context, placement);
  if (!check.ok) return check;
  const without = context.placed.filter((entry) => entry.lineId !== placement.lineId);
  return { ok: true, placed: [...without, placement] };
}

/** Pick it back up. Taking up something that is not down is not an error. */
export function liftPlacement(placed: readonly Placement[], lineId: number): readonly Placement[] {
  return placed.filter((entry) => entry.lineId !== lineId);
}

/**
 * A placement as the scene and the collision read it: an ordinary flat
 * object, no different from the furniture the place came with.
 *
 * This is the whole point of the footprint living in `packages/content`. A
 * bought lamp becomes an `ObjectDef`, so it goes through the same merged
 * geometry, gets the same contact shadow, and stops a raccoon the same way —
 * without one line of new scene code per thing the shop sells.
 */
export function placementObject(placement: Placement, room: RoomId): ObjectDef | null {
  const def = placeableFor(placement.itemId);
  if (def === undefined) return null;
  return {
    id: `placed-${String(placement.lineId)}`,
    kind: def.kind,
    room,
    x: placement.x,
    z: placement.z,
    width: def.width,
    depth: def.depth,
    height: def.height,
    rotation: placement.rotation,
    solid: def.solid,
  };
}

/** Everything the player has put down, as flat objects the scene can build, cut to the raccoons as the flat is. */
export function placedObjects(
  apartment: ApartmentDef,
  placed: readonly Placement[],
): readonly ObjectDef[] {
  const out: ObjectDef[] = [];
  for (const placement of placed) {
    const footprint = placementBounds(placement);
    if (footprint === null) continue;
    const room = roomHolding(apartment, footprint);
    if (room === null) continue;
    const object = placementObject(placement, room);
    if (object !== null) out.push(object);
  }
  return cutHome(out);
}

/**
 * Every spot on the grid a thing could stand in, for a placement screen that
 * wants to show the legal floor rather than let a player hunt for it.
 *
 * Walks the room's own rectangle, so the cost is the room and not the flat.
 */
export function legalSpots(
  context: PlaceContext,
  lineId: number,
  itemId: string,
  room: RoomId,
  rotation = 0,
): readonly Placement[] {
  const def = context.apartment.rooms.find((entry) => entry.id === room);
  if (def === undefined) return [];
  const out: Placement[] = [];
  for (let x = snap(def.x[0]); x <= def.x[1]; x += PLACEMENT.grid) {
    for (let z = snap(def.z[0]); z <= def.z[1]; z += PLACEMENT.grid) {
      const candidate = snapPlacement(lineId, itemId, x, z, rotation);
      if (canPlace(context, candidate).ok) out.push(candidate);
    }
  }
  return out;
}
