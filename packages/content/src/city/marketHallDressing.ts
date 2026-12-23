/**
 * What stands in the market hall: the stalls, their goods, the crates and
 * the people's things. The hall itself (walls, floor, door, counter) is
 * `marketHall.ts`; who works and shops in it is `marketHallPeople.ts`.
 *
 * Objects use the hall's metres: x 0 to 24 along the front, z 0 at the back
 * wall to 14 at the street door, room 'hall'.
 *
 * Four islands stand in the floor, two either side of the walk from the door
 * to the counter. An island is two stalls back to back with room between
 * them for the two who keep them, so there is a trader's face over every
 * heap of goods. Two people pass in every lane (`marketHall.test.ts`).
 */

import type { InteriorObjectDef, ObjectKind, RestAnchor } from '../apartment/types.js';

/** How deep a stall in an island is, and how much floor its keeper has behind it. */
export const STALL = { depth: 1, height: 2.5, keeperM: 0.8 } as const;

/** One stall: where, what it sells, and which way it faces its customers. */
export interface MarketStall {
  readonly id: string;
  readonly kind: ObjectKind;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** Degrees: 0 faces the street door, 180 the back wall. */
  readonly facing: 0 | 180;
}

/**
 * Where the four islands stand: their middle, and what is sold to the north
 * and to the south. Bread and cheese, whose shelves stand up behind them,
 * keep to the back wall: in an island they hid whoever stood behind.
 */
const ISLANDS = [
  { id: 'west-door', x: 7.4, z: 10.15, north: 'flower-stall', south: 'produce-stall' },
  { id: 'west-back', x: 7.4, z: 5.35, north: 'spice-stall', south: 'fish-stall' },
  { id: 'east-door', x: 16.6, z: 10.15, north: 'produce-stall', south: 'flower-stall' },
  { id: 'east-back', x: 16.6, z: 5.35, north: 'spice-stall', south: 'fish-stall' },
] as const;

const ISLAND_WIDTH = 5.6;
const OFF_MIDDLE = (STALL.depth + STALL.keeperM) / 2;

export const MARKET_STALLS: readonly MarketStall[] = [
  /* Along the back wall, either side of the hall's own counter. */
  { id: 'bread', kind: 'bread-stall', x: 5, z: 1.45, width: 5, depth: 1, facing: 0 },
  { id: 'cheese', kind: 'cheese-stall', x: 19, z: 1.45, width: 5, depth: 1, facing: 0 },
  ...ISLANDS.flatMap(({ id, x, z, north, south }): MarketStall[] => [
    {
      id: `${id}-north`,
      kind: north,
      x,
      z: z - OFF_MIDDLE,
      width: ISLAND_WIDTH,
      depth: STALL.depth,
      facing: 180,
    },
    {
      id: `${id}-south`,
      kind: south,
      x,
      z: z + OFF_MIDDLE,
      width: ISLAND_WIDTH,
      depth: STALL.depth,
      facing: 0,
    },
  ]),
];

const thing = (
  id: string,
  kind: ObjectKind,
  at: readonly [x: number, z: number],
  size: readonly [width: number, depth: number, height: number],
  more: Partial<Pick<InteriorObjectDef, 'rotation' | 'elevation' | 'solid'>> = {},
): InteriorObjectDef => ({
  id: `market-${id}`,
  kind,
  room: 'hall',
  x: at[0],
  z: at[1],
  width: size[0],
  depth: size[1],
  height: size[2],
  rotation: 0,
  solid: true,
  ...more,
});

/** The market's own café: a table for two, its chairs facing each other along the wall. */
function tableForTwo(name: string, x: number, z: number): readonly InteriorObjectDef[] {
  const chair = (side: 'a' | 'b', dz: number, facing: 0 | 180): InteriorObjectDef => {
    const seat: RestAnchor = { x, z: z + dz, surfaceY: 0.49, facing, pose: 'sit' };
    return {
      ...thing(`${name}-${side}`, 'chair', [x, z + dz], [0.45, 0.45, 0.9], {
        rotation: facing,
      }),
      restAt: [seat],
    };
  };
  return [
    thing(name, 'cafe-table', [x, z], [0.8, 0.8, 0.74]),
    chair('a', -0.7, 0),
    chair('b', 0.7, 180),
  ];
}

/** Bays of dry goods down the west wall, facing into the hall. */
const BAYS = (['kitchen', 'home', 'plants', 'tools'] as const).map((name, i) =>
  thing(`bay-${name}`, `goods-bay-${name}`, [0.45, 4.2 + i * 2.1], [1.8, 0.4, 1.54], {
    rotation: 90,
  }),
);

const CRATES = [
  ['1', 0.6, 0.4, 0.9],
  ['2', 1.25, 0.4, 0.6],
  ['3', 7.85, 0.8, 1.2],
  ['4', 16.15, 0.8, 0.9],
  ['5', 22.6, 1.0, 1.2],
  ['6', 21.9, 1.0, 0.6],
  ['7', 2.7, 6.2, 0.9],
  ['8', 2.7, 9.4, 0.6],
  ['9', 2.7, 9.85, 0.9],
] as const;

/** A gap traders keep: its middle, how long it is, and how deep. */
interface Behind {
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly long: number;
  readonly deep: number;
}

/** Behind every counter: between the two of an island, and between one and the back wall. */
export const BEHIND_COUNTERS: readonly Behind[] = [
  ...ISLANDS.map(({ id, x, z }) => ({
    name: id,
    x,
    z,
    long: ISLAND_WIDTH,
    deep: STALL.keeperM,
  })),
  ...MARKET_STALLS.filter(({ z }) => z < STALL.keeperM * 2).map(({ id, x, z, width, depth }) => ({
    name: id,
    x,
    z: (z - depth / 2) / 2,
    long: width,
    deep: z - depth / 2,
  })),
  /* And the hall's own, where Pell stands (`marketHall.ts`). */
  { name: 'counter', x: 12, z: 0.45, long: 4.4, deep: 0.9 },
];

const CRATE = { across: 0.6, deep: 0.42, height: 0.6 } as const;

/**
 * The traders' own floor. A mat lies all along it and it is nobody else's to
 * walk on; crates stand in both ends, low enough to see the trader over. A
 * player once ran along behind the counters, with a trader between him and
 * the lens the whole way.
 */
const TRADERS_FLOOR = BEHIND_COUNTERS.flatMap(({ name, x, z, long, deep }) => [
  thing(`mat-${name}`, 'rug', [x, z], [long, deep, 0.01]),
  ...[-1, 1].map((end) =>
    thing(
      `shut-${name}-${end < 0 ? 'west' : 'east'}`,
      'crate-stack',
      [x + end * (long / 2 - CRATE.deep / 2), z],
      [CRATE.across, CRATE.deep, CRATE.height],
      { rotation: 90 },
    ),
  ),
]);

export const marketHallDressing = (): readonly InteriorObjectDef[] => [
  ...MARKET_STALLS.map((stall) =>
    thing(
      `stall-${stall.id}`,
      stall.kind,
      [stall.x, stall.z],
      [stall.width, stall.depth, STALL.height],
      { rotation: stall.facing },
    ),
  ),
  ...TRADERS_FLOOR,
  ...BAYS,
  ...tableForTwo('cafe-1', 22.3, 5),
  ...tableForTwo('cafe-2', 22.3, 8.6),
  ...tableForTwo('cafe-3', 22.3, 12.2),
  ...CRATES.map(([id, x, z, height]) =>
    thing(`crates-${id}`, 'crate-stack', [x, z], [0.6, 0.42, height]),
  ),
  thing('bin-west', 'waste-bin', [1.1, 13.3], [0.5, 0.5, 0.9]),
  thing('bin-east', 'waste-bin', [20.4, 13.3], [0.5, 0.5, 0.9]),
  thing('baskets', 'basket', [9.6, 13.4], [0.5, 0.4, 0.5], { solid: false }),
];
