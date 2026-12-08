/**
 * One builder per object kind in the apartment data.
 *
 * A builder returns the parts a prop is made of, in the object's own space:
 * X and Z from the middle of its footprint, Y up from its underside. The
 * scene applies the object's position, rotation and elevation, so moving a
 * thing in `packages/content` moves the art and the collision together.
 */

import type { InteriorObjectDef, ObjectKind } from '@roomate/content';
import type { Part } from './shapes.tsx';
import * as kitchen from './kinds/kitchen.ts';
import * as living from './kinds/living.ts';
import * as rooms from './kinds/rooms.ts';
import * as walls from './kinds/walls.ts';
import * as clutter from './kinds/clutter.ts';
import * as building from './kinds/building.ts';
import * as mess from './kinds/mess.ts';

export type PropBuilder = (object: InteriorObjectDef) => Part[];

export const BUILDERS: Record<ObjectKind, PropBuilder> = {
  fridge: kitchen.fridge,
  cooker: kitchen.cooker,
  sink: kitchen.sink,
  counter: kitchen.counter,
  cupboard: kitchen.cupboard,
  kettle: kitchen.kettle,
  washer: kitchen.washer,
  'drying-rack': kitchen.dryingRack,
  'bin-bag': kitchen.binBag,

  table: living.table,
  chair: living.chair,
  stool: living.stool,
  sofa: living.sofa,
  tv: living.tv,
  'tv-stand': living.tvStand,
  'coffee-table': living.coffeeTable,
  rug: living.rug,
  plant: living.plant,
  lamp: living.lamp,
  sideboard: living.sideboard,

  bed: rooms.bed,
  wardrobe: rooms.wardrobe,
  desk: rooms.desk,
  toilet: rooms.toilet,
  shower: rooms.shower,
  basin: rooms.basin,
  mirror: rooms.mirror,

  picture: walls.picture,
  clock: walls.clock,
  shelf: walls.shelf,
  pinboard: walls.pinboard,
  bunting: walls.bunting,
  sign: walls.sign,
  window: walls.window,
  door: walls.door,
  rail: walls.rail,

  stair: building.stair,
  lift: building.lift,
  postbox: building.postbox,

  mug: clutter.mug,
  books: clutter.books,
  bowl: clutter.bowl,
  bottle: clutter.bottle,
  laptop: clutter.laptop,
  slippers: clutter.slippers,
  basket: clutter.basket,

  /** The fifteen mess and damage states; which one is in the object's id. */
  mess: mess.mess,
};
