/**
 * Which bought things can stand in the flat, and how much room each takes.
 *
 * The founder asked whether anything bought can be shown. A lamp on a list is
 * not shown; a lamp standing in the corner is. For that, two packages have to
 * agree on one thing: the lamp's footprint. The flat's own furniture already
 * declares its footprint in `apartment/flat-3b.ts`, so a bought lamp declares
 * the same numbers here and becomes an ordinary `ObjectDef` — one more box in
 * the flat's merged geometry, with the same collision and the same shadow as
 * the lamp that came with the place.
 *
 * Rules this file keeps:
 * - These are tuning numbers, which is why they are in `packages/content`.
 *   `packages/sim/src/items/placement.ts` holds the rules that read them and
 *   has no measurements of its own.
 * - `kind` must be an `ObjectKind` the scene already builds. A bought thing
 *   never needs new art to be placeable; if nothing in the flat looks like it,
 *   it is not on this list and the bag says so plainly.
 * - Footprints are metres and match the flat's existing props, so a bought
 *   sofa is the same size as the sofa in the living room.
 * - A grid snap, not free placement: two things lined up on a quarter metre
 *   read as a furnished room, and a tap on a phone is not precise enough to
 *   earn anything finer.
 */

import type { ObjectKind } from './apartment/types.js';

/**
 * The numbers placement works to.
 *
 * `grid` matches the flat's own navigation cell, so a placed thing lines up
 * with the walls rather than with nothing. `doorway` is how far in front of
 * an opening stays clear: a wardrobe parked in a doorway is a flat nobody can
 * walk through, and the collision data cannot tell you that on its own
 * because a doorway is a gap, not a box.
 */
export const PLACEMENT = {
  /** Metres between the positions a thing can stand on. */
  grid: 0.25,
  /** Metres kept clear in front of and behind every door and arch. */
  doorway: 0.5,
  /** Metres of air left between a placed thing and anything already there. */
  gap: 0.02,
  /** The turns a placed thing can take. Collision only knows right angles. */
  turns: [0, 90, 180, 270],
} as const;

/** Furniture on legs or open underneath: a rug may lie under it, as in any home. */
export const OVER_A_RUG: readonly ObjectKind[] = [
  'table',
  'coffee-table',
  'chair',
  'armchair',
  'stool',
  'bar-stool',
  'sofa',
  'bed',
  'desk',
];

export interface PlaceableDef {
  /** The catalogue or shop id. Placeables are not a second catalogue. */
  readonly itemId: string;
  /** The prop the scene already knows how to build. */
  readonly kind: ObjectKind;
  /** Footprint and height in metres, before rotation. */
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Whether a raccoon is stopped by it. A rug is not. */
  readonly solid: boolean;
  /**
   * True when the object it is drawn as is another sort of thing: a bean bag
   * stood in for by a stool, a cactus by the one leafy pot plant. It can be
   * placed and it works, but its picture would not be a picture of it, so it
   * has no art of its own (`hasArt`) until it is given a model.
   */
  readonly standIn: boolean;
  /**
   * True when the object is the right thing but too plain to sell: a lamp
   * that is a faceted cone, a rug that is a flat slab. It stands in the flat
   * as it always has, and comes off this list, and onto the shelf, when its
   * model is raised. Looked at in the shop's own pictures, 22 December.
   */
  readonly rough: boolean;
}

/** One line, terse enough that thirty of them can be checked by eye. */
function placeable(
  itemId: string,
  kind: ObjectKind,
  width: number,
  depth: number,
  height: number,
  solid = true,
  mark?: 'stand-in' | 'rough',
): PlaceableDef {
  return {
    itemId,
    kind,
    width,
    depth,
    height,
    solid,
    standIn: mark === 'stand-in',
    rough: mark === 'rough',
  };
}

/**
 * Everything that can be put down in the flat.
 *
 * The corner shop's three home items come first, because they are what a
 * player on day one can actually afford; the showroom's furniture follows.
 */
export const PLACEABLES: readonly PlaceableDef[] = [
  // The corner shop.
  placeable('desk-lamp', 'lamp', 0.3, 0.3, 0.5, true, 'rough'),
  placeable('house-plant', 'plant', 0.6, 0.6, 1.2),
  placeable('hall-rug', 'rug', 1.6, 1.1, 0.01, false, 'rough'),
  placeable('floor-cushion', 'stool', 0.5, 0.5, 0.2, true, 'stand-in'),
  placeable('fast-kettle', 'kettle', 0.2, 0.2, 0.26, false),

  // Seating.
  placeable('two-seat-sofa', 'sofa', 1.7, 0.9, 0.8),
  placeable('three-seat-sofa', 'sofa', 2.2, 0.9, 0.8),
  placeable('corner-sofa', 'sofa', 2.6, 1.6, 0.8),
  placeable('armchair-soft', 'sofa', 0.95, 0.9, 0.85),
  placeable('bean-bag', 'stool', 0.8, 0.8, 0.5, true, 'stand-in'),
  placeable('floor-cushion-big', 'stool', 0.7, 0.7, 0.2, true, 'stand-in'),
  placeable('footstool', 'stool', 0.44, 0.44, 0.4),
  placeable('dining-chair', 'chair', 0.45, 0.45, 0.9),
  placeable('desk-chair', 'chair', 0.5, 0.5, 0.95, true, 'stand-in'),
  placeable('bar-stool', 'stool', 0.4, 0.4, 0.7),

  // Tables and surfaces.
  placeable('coffee-table', 'coffee-table', 1.1, 0.6, 0.4),
  placeable('side-table', 'coffee-table', 0.45, 0.45, 0.5),
  placeable('dining-table', 'table', 1.4, 0.9, 0.75),
  placeable('folding-table', 'table', 1, 0.7, 0.72),
  placeable('desk-small', 'desk', 1.2, 0.55, 0.75),
  placeable('tv-stand-low', 'tv-stand', 1.5, 0.45, 0.5),

  // Storage and sleeping.
  placeable('wardrobe-tall', 'wardrobe', 1, 0.6, 2),
  placeable('chest-drawers', 'sideboard', 0.9, 0.5, 0.8),
  placeable('bookshelf-tall', 'wardrobe', 0.8, 0.35, 1.9, true, 'stand-in'),
  placeable('shelf-unit', 'sideboard', 0.8, 0.35, 1.1, true, 'stand-in'),
  placeable('storage-trunk', 'sideboard', 0.9, 0.45, 0.45, true, 'stand-in'),
  placeable('single-bed', 'bed', 1.2, 2, 0.6),
  placeable('double-bed', 'bed', 1.6, 2, 0.6),
  placeable('laundry-basket', 'basket', 0.5, 0.35, 0.32),

  // Lamps, rugs and greenery.
  placeable('desk-lamp-warm', 'lamp', 0.24, 0.24, 0.4, true, 'rough'),
  placeable('floor-lamp', 'lamp', 0.42, 0.42, 1.5, true, 'stand-in'),
  placeable('bedside-lamp', 'lamp', 0.24, 0.24, 0.4, true, 'rough'),
  placeable('hall-rug-small', 'rug', 1.6, 1.1, 0.01, false, 'rough'),
  placeable('big-rug', 'rug', 3, 2, 0.01, false, 'rough'),
  placeable('door-mat', 'rug', 1, 0.7, 0.01, false, 'rough'),
  placeable('small-succulent', 'plant', 0.25, 0.25, 0.35, false, 'stand-in'),
  placeable('desk-cactus', 'plant', 0.25, 0.25, 0.35, false, 'stand-in'),
  placeable('leafy-houseplant', 'plant', 0.5, 0.5, 0.95),
  placeable('tall-palm', 'plant', 0.7, 0.7, 1.6, true, 'stand-in'),
  placeable('flowering-plant', 'plant', 0.4, 0.4, 0.7, false, 'stand-in'),
  placeable('bonsai-tree', 'plant', 0.3, 0.3, 0.45, false, 'stand-in'),
  placeable('herb-pots', 'plant', 0.36, 0.36, 0.3, false, 'stand-in'),
];

const BY_ID = new Map(PLACEABLES.map((entry) => [entry.itemId, entry]));

/** What this thing looks like standing in a room, or undefined. */
export function placeableFor(itemId: string): PlaceableDef | undefined {
  return BY_ID.get(itemId);
}

/** Whether the object it stands as in a room is truly that thing. */
export function hasOwnObject(itemId: string): boolean {
  const def = BY_ID.get(itemId);
  return def !== undefined && !def.standIn;
}

/**
 * Whether its object is good enough to charge for: truly that thing, and not
 * marked rough. The shelf and the till ask this; a picture of a thing already
 * owned asks only `hasOwnObject`.
 */
export function fitToSell(itemId: string): boolean {
  const def = BY_ID.get(itemId);
  return def !== undefined && !def.standIn && !def.rough;
}

/** Whether a bought thing can be put down at all. */
export function isPlaceable(itemId: string): boolean {
  return BY_ID.has(itemId);
}
