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
import * as park from './kinds/park.ts';
import * as venue from './kinds/venue.ts';
import * as games from './kinds/games.ts';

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

  /* The park and the square: sheet `batch-2D-park-and-square.png`. */
  'park-bench': park.parkBench,
  'picnic-table': park.picnicTable,
  fountain: park.fountain,
  'park-tree': park.parkTree,
  flowerbed: park.flowerbed,
  'park-bin': park.parkBin,
  'park-lamp': park.parkLamp,
  bandstand: park.bandstand,
  noticeboard: park.noticeboard,
  'climbing-frame': park.climbingFrame,
  'swing-set': park.swingSet,
  'drinking-fountain': park.drinkingFountain,
  'bike-rack': park.bikeRack,
  'park-railing': park.parkRailing,
  'park-arch': park.parkArch,
  sculpture: park.sculpture,

  /* The social venue: sheets `batch-2A-social-venue-kit.png` and
     `bonus-venue-entertainment.png`. */
  'bar-counter': venue.barCounter,
  'bar-stool': venue.barStool,
  banquette: venue.banquette,
  armchair: venue.armchair,
  'cafe-table': venue.cafeTable,
  'barrel-table': venue.barrelTable,
  'pendant-lamp': venue.pendantLamp,
  stage: venue.stage,
  speaker: venue.speaker,
  'dj-booth': venue.djBooth,
  'rope-barrier': venue.ropeBarrier,
  'coat-stand': venue.coatStand,
  'menu-board': venue.menuBoard,
  'bin-station': venue.binStation,
  'drinks-machine': venue.drinksMachine,
  'display-case': venue.displayCase,
  beanbag: venue.beanbag,
  fireplace: venue.fireplace,
  'folding-screen': venue.foldingScreen,

  /* The games room: sheet `bonus-games-room-and-living.png`. */
  'pool-table': games.poolTable,
  foosball: games.foosball,
  'dart-cabinet': games.dartCabinet,
  jukebox: games.jukebox,
  'popcorn-machine': games.popcornMachine,

  /** The fifteen mess and damage states; which one is in the object's id. */
  mess: mess.mess,
};
