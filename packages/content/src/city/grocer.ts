/**
 * The Green Crate: one shop interior, built properly.
 *
 * What the art is matching, as CLAUDE.md §5 asks:
 * - **Apartment reference 04**, the target: green to a pale rail, pale board
 *   floor, chunky low-poly masses with a visible slab edge, flat matte
 *   colour and soft even daylight. A shop interior in another material
 *   language would read as another game the moment the door shut behind the
 *   player, which the world directive §10 forbids by name.
 * - **Reference 03's green kitchen** for the shelf run: a long wall of
 *   open shelving at eye height with the goods sitting on it, rather than
 *   closed cupboards, so what the shop sells is visible from the door.
 *
 * It costs no downloaded bytes. Every object here is a kind the flat's own
 * procedural kit already builds out of boxes, so the shop is merged by
 * material into the same handful of draw calls a room of the flat costs,
 * and the whole interior ships as a few hundred bytes of data.
 *
 * **The shelves hold the actual stock.** The goods on them are generated
 * from `venueStock(GROCER_VENUE)` — the same resolved shelves the counter
 * sells from — so a shop cannot display one thing and sell another. Only
 * the first `GOODS_ON_SHOW` lines get a prop: a shelf is a sample of the
 * range, not a render of the inventory, and the budget says so.
 */

import type { CatalogueItem } from '../catalogue/index.js';
import type { InteriorDef, InteriorObjectDef, WallDef } from '../apartment/types.js';
import { GOODS_BAY } from '../props/goods.js';
import type { GoodsBayName } from '../props/goodsBays.js';
import { venueById, venueStock } from './venues.js';

/** The plan, in metres. Matches the building's footprint in `places.ts`. */
const WIDTH = 12;
const DEPTH = 10;
/** Sill height, the flat's own: references 04 and 05. */
const SILL = 0.95;
/** Open shelving sits at working height, the way reference 03's kitchen does. */
const SHELF_LOW = 0.95;
const SHELF_HIGH = 1.55;
/** How many lines of the range get a prop on a shelf. Budget, not taste. */
const GOODS_ON_SHOW = 30;

/**
 * North and west are full height so the fixed south-east camera sees them
 * behind the shop; south and east are low and get cut to a lip, exactly as
 * the flat and the landings do.
 */
const WALLS: readonly WallDef[] = [
  { id: 'grocer-north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.2 },
  { id: 'grocer-west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.2 },
  {
    id: 'grocer-south',
    from: [0, DEPTH],
    to: [WIDTH, DEPTH],
    kind: 'low',
    thickness: 0.2,
    openings: [{ at: 5.2, width: 1.6 }],
  },
  { id: 'grocer-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'low', thickness: 0.2 },
];

const ROOMS = [
  {
    id: 'shop',
    name: 'Shop floor',
    x: [0, WIDTH],
    z: [0, DEPTH],
    floor: 'board',
    warmth: 'warm',
  } as const,
];

/**
 * Which prop stands in for a line of stock.
 *
 * Four categories, four silhouettes. A crate of fruit does not read as a
 * row of bottles from across the shop, and that difference is the whole
 * reason a shelf is worth drawing at all.
 */
function propFor(item: CatalogueItem): 'bowl' | 'basket' | 'bottle' | 'books' {
  if (item.category === 'produce') return 'bowl';
  if (item.category === 'drink') return 'bottle';
  if (item.category === 'readymade') return 'books';
  return 'basket';
}

/** Footprint of each stand-in, so a shelf does not look like one long box. */
const GOOD_SIZE: Readonly<Record<string, { w: number; d: number; h: number }>> = {
  bowl: { w: 0.34, d: 0.34, h: 0.16 },
  basket: { w: 0.4, d: 0.32, h: 0.26 },
  bottle: { w: 0.16, d: 0.16, h: 0.3 },
  books: { w: 0.28, d: 0.22, h: 0.2 },
};

/** A run of open shelving along a wall, with nothing on it yet. */
function shelfRun(
  id: string,
  x: number,
  z: number,
  width: number,
  elevation: number,
  rotation: number,
): InteriorObjectDef {
  return {
    id,
    kind: 'shelf',
    room: 'shop',
    x,
    z,
    width,
    depth: 0.34,
    height: 0.06,
    elevation,
    rotation,
    solid: false,
  };
}

/**
 * The stock, standing on the shelves.
 *
 * The runs are declared once and the goods are dealt along them in order, so
 * adding a shelf to the shop is one entry in `RUNS` and the range spreads
 * itself over it. Nothing is placed at random: the same shop is laid out the
 * same way on every device, with no seed and no clock involved.
 */
const RUNS: readonly {
  readonly from: number;
  readonly to: number;
  readonly z: number;
  readonly elevation: number;
  readonly axis: 'x' | 'z';
}[] = [
  { from: 1.1, to: 10.9, z: 0.42, elevation: SHELF_LOW, axis: 'x' },
  { from: 1.1, to: 10.9, z: 0.42, elevation: SHELF_HIGH, axis: 'x' },
  { from: 1.2, to: 7.4, z: 0.42, elevation: SHELF_LOW, axis: 'z' },
];

function goods(stock: readonly CatalogueItem[]): readonly InteriorObjectDef[] {
  const shown = stock.slice(0, GOODS_ON_SHOW);
  const out: InteriorObjectDef[] = [];
  const perRun = Math.ceil(shown.length / RUNS.length);

  shown.forEach((item, index) => {
    const run = RUNS[Math.floor(index / perRun)] ?? RUNS[0];
    if (run === undefined) return;
    const slot = index % perRun;
    const span = run.to - run.from;
    const along = run.from + (span * (slot + 0.5)) / perRun;
    const kind = propFor(item);
    const size = GOOD_SIZE[kind] ?? GOOD_SIZE.bowl;
    if (size === undefined) return;
    out.push({
      id: `stock-${item.id}`,
      kind,
      room: 'shop',
      x: run.axis === 'x' ? along : run.z,
      z: run.axis === 'x' ? run.z : along,
      width: size.w,
      depth: size.d,
      height: size.h,
      elevation: run.elevation,
      rotation: run.axis === 'x' ? 0 : 90,
      solid: false,
    });
  });
  return out;
}

function shelving(): readonly InteriorObjectDef[] {
  return [
    shelfRun('shelf-north-low', WIDTH / 2, 0.42, 9.8, SHELF_LOW, 0),
    shelfRun('shelf-north-high', WIDTH / 2, 0.42, 9.8, SHELF_HIGH, 0),
    shelfRun('shelf-west-low', 0.42, 4.3, 6.2, SHELF_LOW, 90),
  ];
}

/** The counter, the keeper's side of it, and what makes the room a shop. */
const FITTINGS: readonly InteriorObjectDef[] = [
  {
    id: 'grocer-counter',
    kind: 'counter',
    room: 'shop',
    x: 10.6,
    z: 2.6,
    width: 1.1,
    depth: 3.6,
    height: 0.92,
    rotation: 0,
    solid: true,
    // The raccoon's side of the counter: a pace off it, looking across.
    interactAt: { x: 5.2, z: 8.3, facing: 20 },
  },
  {
    id: 'grocer-till-bowl',
    kind: 'bowl',
    room: 'shop',
    x: 10.6,
    z: 1.4,
    width: 0.3,
    depth: 0.3,
    height: 0.14,
    elevation: 0.92,
    rotation: 0,
    solid: false,
  },
  {
    id: 'grocer-sign',
    kind: 'sign',
    room: 'shop',
    x: 10.5,
    z: 0.14,
    width: 1.8,
    depth: 0.06,
    height: 0.42,
    elevation: 1.95,
    rotation: 0,
    solid: false,
  },
  {
    id: 'grocer-window',
    kind: 'window',
    room: 'shop',
    x: 3.2,
    z: 0.1,
    width: 2.4,
    depth: 0.1,
    height: 1.3,
    elevation: SILL,
    rotation: 0,
    solid: false,
  },
  {
    id: 'grocer-lamp-back',
    kind: 'lamp',
    room: 'shop',
    x: 1.1,
    z: 8.6,
    width: 0.42,
    depth: 0.42,
    height: 1.5,
    rotation: 0,
    solid: false,
  },
  {
    id: 'grocer-plant',
    kind: 'plant',
    room: 'shop',
    x: 11.2,
    z: 8.2,
    width: 0.6,
    depth: 0.6,
    height: 1.1,
    rotation: 0,
    solid: false,
  },
  {
    id: 'grocer-rug',
    kind: 'rug',
    room: 'shop',
    x: 5.2,
    z: 8.6,
    width: 1.6,
    depth: 0.9,
    height: 0.01,
    rotation: 0,
    solid: false,
  },
  /* Crates by the door, which is where a grocer always stacks them. */
  {
    id: 'grocer-crate-door',
    kind: 'basket',
    room: 'shop',
    x: 3.3,
    z: 8.5,
    width: 0.7,
    depth: 0.56,
    height: 0.42,
    rotation: 0,
    solid: true,
  },
  {
    id: 'grocer-crate-stacked',
    kind: 'basket',
    room: 'shop',
    x: 3.3,
    z: 8.5,
    width: 0.62,
    depth: 0.5,
    height: 0.34,
    elevation: 0.42,
    rotation: 0,
    solid: false,
  },
  {
    id: 'grocer-basket-pile',
    kind: 'basket',
    room: 'shop',
    x: 7.1,
    z: 8.6,
    width: 0.5,
    depth: 0.4,
    height: 0.3,
    rotation: 0,
    solid: false,
  },
  /*
   * The way back out. A door on the low south wall, with somewhere to stand
   * to use it — the portal data hangs on this object by id, and
   * `building.test.ts` fails the build if it ever loses its interaction
   * point.
   */
  {
    id: 'grocer-door-street',
    kind: 'door',
    room: 'shop',
    x: 5.2,
    z: DEPTH - 0.16,
    width: 0.12,
    depth: 1.05,
    height: 2.1,
    rotation: 90,
    solid: false,
    interactAt: { x: 5.2, z: DEPTH - 1.3, facing: 0 },
  },
];

/** An island of stocked bays inside the door: two back to back, a third across their end. */
function bay(name: GoodsBayName, x: number, z: number, rotation: number): InteriorObjectDef {
  const { width, depth, height } = GOODS_BAY;
  return {
    id: `bay-${name}`,
    kind: `goods-bay-${name}`,
    room: 'shop',
    x,
    z,
    width,
    depth,
    height,
    rotation,
    solid: true,
  };
}

const ISLAND: readonly InteriorObjectDef[] = [
  bay('general', 3.6, 6.5, 0),
  bay('kitchen', 3.4, 5.4, 270),
  bay('bath', 3.8, 5.4, 90),
];

const VENUE = venueById('grocer');

/**
 * The shop, assembled.
 *
 * Exported as a value rather than a builder because an interior is data: the
 * scene is handed a place and draws whatever stands there, and a function
 * would mean the shop was rebuilt on every render.
 */
export const GREEN_CRATE: InteriorDef = {
  id: 'green-crate',
  name: 'The Green Crate',
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: ROOMS,
  walls: WALLS,
  objects: [
    ...shelving(),
    ...goods(VENUE === undefined ? [] : venueStock(VENUE)),
    ...ISLAND,
    ...FITTINGS,
  ],
  /* Just inside the door, looking into the shop. Arrival is the place's. */
  spawnPoints: [{ x: 5.2, z: 8.2 }],
};
