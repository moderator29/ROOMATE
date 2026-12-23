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
 * **The shelves hold the actual stock.** The goods on them are dealt from
 * `venueStock(GROCER_VENUE)`, the same resolved shelves the counter sells
 * from, so a shop cannot display one thing and sell another.
 */

import { frontWindows } from '../interior/frontWindows.js';
import type { CatalogueItem } from '../catalogue/index.js';
import type { InteriorDef, InteriorObjectDef, RestAnchor, WallDef } from '../apartment/types.js';
import { cutToSize } from '../furniture/cutToSize.js';
import { FOOD_PROPS } from '../props/food.js';
import { venueById, venueStock } from './venues.js';

/** The plan, in metres. Matches the building's footprint in `places.ts`. */
const WIDTH = 12;
const DEPTH = 10;
/** Sill height, the flat's own: references 04 and 05. */
const SILL = 0.95;
/** Open shelving sits at working height, the way reference 03's kitchen does. */
const SHELF_LOW = 0.95;
const SHELF_HIGH = 1.55;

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
    kind: 'exterior',
    thickness: 0.2,
    openings: [{ at: 5.2, width: 1.6 }],
  },
  { id: 'grocer-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.2 },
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

/** Metres between the middles of two things side by side on a shelf. */
const FACING_GAP = 0.05;
/** How many of a kind stand side by side: a shop stocks more than one tin. */
const FACINGS = 3;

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

/** The shelves, and the goods dealt along them in order: nothing is placed at random. */
const RUNS: readonly {
  readonly from: number;
  readonly to: number;
  readonly z: number;
  readonly elevation: number;
  readonly axis: 'x' | 'z';
}[] = [
  { from: 0.5, to: 10.9, z: 0.42, elevation: SHELF_LOW, axis: 'x' },
  { from: 0.5, to: 10.9, z: 0.42, elevation: SHELF_HIGH, axis: 'x' },
  { from: 1.2, to: 7.8, z: 0.36, elevation: SHELF_HIGH, axis: 'z' },
];

/**
 * The stock itself, each thing by its own model (`props/food.ts`): three of a
 * kind side by side, one line after the next, until the shelf is full. What
 * the shop sells and has no model of yet is not on show.
 */
function goods(stock: readonly CatalogueItem[]): readonly InteriorObjectDef[] {
  const shown = stock.flatMap(({ id }) => {
    const prop = FOOD_PROPS[id];
    return prop === undefined ? [] : [{ id, prop }];
  });
  if (shown.length === 0) return [];
  const out: InteriorObjectDef[] = [];
  let next = 0;
  RUNS.forEach((run, shelf) => {
    let at = run.from;
    for (;;) {
      const line = shown[next % shown.length];
      if (line === undefined) return;
      const { kind, width, depth, height } = line.prop;
      const row = (width + FACING_GAP) * FACINGS;
      if (at + row > run.to) return;
      for (let i = 0; i < FACINGS; i += 1) {
        const along = at + (width + FACING_GAP) * (i + 0.5);
        out.push({
          id: `stock-${line.id}-${shelf}-${next}-${i}`,
          kind,
          room: 'shop',
          x: run.axis === 'x' ? along : run.z,
          z: run.axis === 'x' ? run.z : along,
          width,
          depth,
          height,
          elevation: run.elevation + 0.03,
          rotation: run.axis === 'x' ? 0 : 90,
          solid: false,
        });
      }
      at += row + FACING_GAP;
      next += 1;
    }
  });
  return out;
}

function shelving(): readonly InteriorObjectDef[] {
  return RUNS.map(({ from, to, z, elevation, axis }, i) =>
    axis === 'x'
      ? shelfRun(`shelf-north-${i}`, (from + to) / 2, z, to - from + 0.1, elevation, 0)
      : shelfRun(`shelf-west-${i}`, z, (from + to) / 2, to - from + 0.1, elevation, 90),
  );
}

const thing = (
  id: string,
  kind: InteriorObjectDef['kind'],
  at: readonly [x: number, z: number],
  size: readonly [width: number, depth: number, height: number],
  more: Partial<InteriorObjectDef> = {},
): InteriorObjectDef => ({
  id: `grocer-${id}`,
  kind,
  room: 'shop',
  x: at[0],
  z: at[1],
  width: size[0],
  depth: size[1],
  height: size[2],
  rotation: 0,
  solid: true,
  ...more,
});

/** Lower than a stall in the market: no awning over it. */
const DISPLAY = 1.2;

/**
 * The counter, two aisles and what makes the room a shop.
 *
 * Orla's counter is across the far end on the left, where whoever comes in
 * looks. Fruit and veg run down the west wall and stand in the island before
 * it; past them, to the east, the dry goods make the second aisle.
 */
const FITTINGS: readonly InteriorObjectDef[] = [
  /* The raccoon's side of the counter is a pace off it, looking across. */
  thing('counter', 'counter', [2.6, 2.05], [3, 0.8, 0.92], {
    interactAt: { x: 2.6, z: 3.2, facing: 180 },
  }),
  thing('till-bowl', 'bowl', [1.5, 2.05], [0.3, 0.3, 0.14], { elevation: 0.92, solid: false }),
  thing('sign', 'sign', [2.6, 0.14], [1.8, 0.06, 0.42], { elevation: 2.3, solid: false }),
  thing('window', 'window', [8.6, 0.1], [2.4, 0.1, 1.3], { elevation: SILL, solid: false }),
  thing('stall-west', 'produce-stall', [0.75, 6], [3.4, 1, DISPLAY], { rotation: 90 }),
  thing('island-front', 'produce-stall', [4, 5.45], [2, 0.9, DISPLAY]),
  thing('island-back', 'produce-stall', [4, 4.55], [2, 0.9, DISPLAY], { rotation: 180 }),
  thing('bay-kitchen', 'goods-bay-kitchen', [7.6, 5.22], [1.8, 0.4, 1.54]),
  thing('bay-plants', 'goods-bay-plants', [7.6, 4.78], [1.8, 0.4, 1.54], { rotation: 180 }),
  thing('bay-home', 'goods-bay-home', [9.5, 5.22], [1.8, 0.4, 1.54]),
  thing('bay-tools', 'goods-bay-tools', [9.5, 4.78], [1.8, 0.4, 1.54], { rotation: 180 }),
  thing('crates-door', 'crate-stack', [3.2, 8.9], [0.7, 0.5, 0.9]),
  thing('crates-corner', 'crate-stack', [0.6, 8.9], [0.7, 0.5, 1.2]),
  thing('crates-right', 'crate-stack', [7.5, 9.2], [0.7, 0.5, 0.6]),
  /* Something to read by the way in, and somewhere to wait for whoever is shopping. */
  thing('prices', 'menu-board', [8.6, 9.3], [0.7, 0.5, 1.2], { rotation: 200 }),
  ...cutToSize([
    thing('bench', 'park-bench', [11.3, 7.4], [1.6, 0.6, 0.85], {
      rotation: 270,
      restAt: [-0.41, 0.41].map((dz): RestAnchor => ({
        x: 11.3,
        z: 7.4 + dz,
        surfaceY: 0.4,
        facing: 270,
        pose: 'sit',
      })),
    }),
  ]),
  thing('plant', 'plant', [11.3, 9.2], [0.6, 0.6, 1.1], { solid: false }),
  thing('rug', 'rug', [5.2, 8.6], [1.6, 0.9, 0.01], { solid: false }),
  /*
   * The way back out. A door on the low south wall, with somewhere to stand
   * to use it — the portal data hangs on this object by id, and
   * `building.test.ts` fails the build if it ever loses its interaction
   * point.
   */
  thing('door-street', 'door', [5.2, DEPTH - 0.16], [0.12, 1.55, 2.1], {
    rotation: 90,
    solid: false,
    interactAt: { x: 5.2, z: DEPTH - 1.3, facing: 0 },
  }),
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
  style: 'grocer',
  ceiling: 3.4,
  paint: { wall: '#7d9a68', ceiling: '#d9c4a0' },
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: ROOMS,
  walls: WALLS,
  objects: [
    ...shelving(),
    ...goods(VENUE === undefined ? [] : venueStock(VENUE)),
    ...FITTINGS,
    ...frontWindows('grocer', 'shop', { z: DEPTH }, [2, 9.4]),
    ...frontWindows('grocer', 'shop', { x: WIDTH }, [3]),
  ],
  /* Just inside the door, looking into the shop. Arrival is the place's. */
  spawnPoints: [{ x: 5.2, z: 8.2 }],
};
