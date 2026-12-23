/**
 * What stands on the open ground of Glasswharf Plaza, as data: the coffee
 * kiosk and its tables, the busker's corner, the sculpture and its benches,
 * and the houses across the two streets the podium does not close.
 *
 * The plaza is crossed corner to corner, so everything here keeps off one
 * line: from the crossing at (24, 32) to the mall's doors at x 28.5, two and
 * a half metres clear either side of it (`plazaGround.test.ts`).
 */

import type { InteriorObjectDef, RestAnchor } from '../apartment/types.js';

const ROOM = 'glasswharf-plaza';

/* ---------------------------------------------------------------- kiosk */

/**
 * The kiosk: a counter to the east with a keeper behind it, a back wall, two
 * cheeks and a striped awning. `x, z` is the middle of its floor.
 */
export const PLAZA_KIOSK = {
  x: 15.2,
  z: 24.4,
  /** Across the counter (along z), and from the counter's face to the back. */
  width: 2.8,
  depth: 2.1,
  height: 2.55,
  /** How far the awning reaches past the counter. */
  awning: 0.85,
  counter: { depth: 0.55, height: 0.8 },
  wall: 0.12,
} as const;

const K = PLAZA_KIOSK;
const FRONT_X = K.x + K.depth / 2;
const BACK_X = K.x - K.depth / 2;

function solid(
  id: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
): InteriorObjectDef {
  return {
    id,
    kind: 'brand-fitting',
    room: ROOM,
    x,
    z,
    width,
    depth,
    height,
    rotation: 0,
    solid: true,
  };
}

const KIOSK: readonly InteriorObjectDef[] = [
  solid('gw-kiosk', BACK_X + K.wall / 2, K.z, K.wall, K.width, K.height),
  solid(
    'gw-kiosk-counter',
    FRONT_X - K.counter.depth / 2,
    K.z,
    K.counter.depth,
    K.width,
    K.counter.height,
  ),
  ...[-1, 1].map((side) =>
    solid(
      `gw-kiosk-cheek-${side < 0 ? 'north' : 'south'}`,
      K.x,
      K.z + side * (K.width / 2 - K.wall / 2),
      K.depth,
      K.wall,
      K.height,
    ),
  ),
  {
    id: 'gw-kiosk-machine',
    kind: 'coffee-machine',
    room: ROOM,
    x: FRONT_X - K.counter.depth / 2 - 0.02,
    z: K.z + 0.85,
    width: 0.6,
    depth: 0.42,
    height: 0.45,
    elevation: K.counter.height,
    rotation: 270,
    solid: false,
  },
];

/* --------------------------------------------------------------- tables */

/** Where each café set stands: a table and two chairs across it, along x. */
const SETS: readonly (readonly [number, number])[] = [
  [20.7, 23.7],
  [18.7, 27.3],
];

/** A chair from the middle of its table, metres. */
const CHAIR_OUT = 0.82;
/** The chair's own height and seat, before the room is cut to a raccoon (`cutToSize`). */
const CHAIR = { height: 0.85, seatY: 0.42 } as const;

function cafeSet([x, z]: readonly [number, number], n: number): InteriorObjectDef[] {
  const chair = (side: 1 | -1): InteriorObjectDef => {
    /* Each faces its table. */
    const facing = side < 0 ? 90 : 270;
    const at = { x: x + side * CHAIR_OUT, z };
    const rest: RestAnchor = { ...at, surfaceY: CHAIR.seatY, facing, pose: 'sit' };
    return {
      id: `gw-set-${n}-${side < 0 ? 'west' : 'east'}`,
      kind: 'park-chair',
      room: ROOM,
      ...at,
      width: 0.58,
      depth: 0.52,
      height: CHAIR.height,
      rotation: facing,
      solid: true,
      restAt: [rest],
    };
  };
  return [
    {
      id: `gw-set-${n}-table`,
      kind: 'cafe-table',
      room: ROOM,
      x,
      z,
      width: 0.7,
      depth: 0.7,
      height: 0.72,
      rotation: 0,
      solid: true,
    },
    chair(-1),
    chair(1),
  ];
}

/* ------------------------------------------------------ the east corner */

/** Four seats to a three-metre bench, as the planters' benches have them. */
const BENCH_SEATS = [-1.08, -0.36, 0.36, 1.08] as const;

function bench(id: string, x: number, z: number, facing: 0 | 180): InteriorObjectDef {
  return {
    id,
    kind: 'park-bench',
    room: ROOM,
    x,
    z,
    width: 3.0,
    depth: 0.55,
    height: 0.8,
    rotation: facing,
    solid: true,
    restAt: BENCH_SEATS.map((dx) => ({
      x: x + dx,
      z,
      surfaceY: 0.4,
      facing,
      pose: 'sit' as const,
    })),
  };
}

const SCULPTURE = { x: 41.4, z: 20.4 } as const;

const CORNER: readonly InteriorObjectDef[] = [
  {
    id: 'gw-sculpture',
    kind: 'sculpture',
    room: ROOM,
    ...SCULPTURE,
    width: 1.7,
    depth: 1.7,
    height: 2.5,
    rotation: 0,
    solid: true,
  },
  /* Either side of it, looking at it. */
  bench('gw-bench-north', SCULPTURE.x, SCULPTURE.z - 2.7, 0),
  bench('gw-bench-south', SCULPTURE.x, SCULPTURE.z + 2.7, 180),
  /* The busker's pitch, facing whoever crosses. */
  {
    id: 'gw-mic',
    kind: 'mic-stand',
    room: ROOM,
    x: 33.9,
    z: 20.4,
    width: 0.4,
    depth: 0.4,
    height: 1.05,
    rotation: 270,
    solid: true,
  },
  {
    id: 'gw-amp',
    kind: 'speaker',
    room: ROOM,
    x: 35.1,
    z: 19.2,
    width: 0.5,
    depth: 0.45,
    height: 0.7,
    rotation: 270,
    solid: true,
  },
];

export const PLAZA_GROUND: readonly InteriorObjectDef[] = [
  ...KIOSK,
  ...SETS.flatMap((at, i) => cafeSet(at, i + 1)),
  ...CORNER,
];

/* ----------------------------------------------------------- neighbours */

/** A kit building by its design's id, on a lot whose street edge is at (x, z). */
export interface PlazaNeighbour {
  readonly id: string;
  readonly design: string;
  readonly x: number;
  readonly z: number;
  /** Quarter turns: 0 looks down +z, 1 down +x, 2 and 3 back. */
  readonly facing: 0 | 1 | 2 | 3;
  /** Drawn plainer however near he is: past the corners, or behind the roofs. */
  readonly backdrop?: true;
}

/** The far pavement's edge across the boulevard, and across the lane to the east. */
const SOUTH_LOTS_Z = 46.2;
const EAST_LOTS_X = 53;

/** The sides the podium leaves open: across the boulevard, across the lane, and behind the west wing. */
export const PLAZA_NEIGHBOURS: readonly PlazaNeighbour[] = [
  { id: 'gw-s1', design: 'night-pale', x: -15, z: SOUTH_LOTS_Z, facing: 2, backdrop: true },
  { id: 'gw-s2', design: 'night-glass', x: 14, z: SOUTH_LOTS_Z, facing: 2 },
  { id: 'gw-s3', design: 'night-stone', x: 38, z: SOUTH_LOTS_Z, facing: 2 },
  { id: 'gw-s4', design: 'leafy-block', x: 66, z: SOUTH_LOTS_Z, facing: 2, backdrop: true },
  { id: 'gw-e1', design: 'block-six', x: EAST_LOTS_X, z: 2, facing: 3 },
  { id: 'gw-e2', design: 'night-pale', x: EAST_LOTS_X, z: 29, facing: 3 },
  /* Behind Aisle Nine, over its roof. */
  { id: 'gw-w1', design: 'night-stone', x: -0.2, z: 19, facing: 1 },
  /* Behind the roofs, so the street has a height to it. */
  { id: 'gw-far', design: 'tower-glass', x: 24, z: 84, facing: 2, backdrop: true },
];

/** Street trees on the far pavements, a trunk every so many metres. */
export const PLAZA_STREET_TREES: readonly { readonly x: number; readonly z: number }[] = [
  ...[-6, 4, 14, 24, 34, 44].map((x) => ({ x, z: 44.2 })),
  ...[8, 17, 26].map((z) => ({ x: 50.4, z })),
];

/* ---------------------------------------------------------------- floor */

/** A swept way across the plaza: from, to, and how wide it is laid. */
export interface PlazaWay {
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  readonly width: number;
}

/**
 * What the ground is laid with: large slabs in two tones, a darker belt along
 * the fronts and the kerb, two ways laid across them (to the mall's doors and
 * to the kiosk) that are kept swept in winter, a slot drain and three covers.
 */
export const PLAZA_FLOOR = {
  /**
   * Where slabs are laid: the plaza, clear of what is under the fronts and
   * on to the boulevard's kerb, and the far pavement across it.
   */
  fields: [
    { x: [6, 51.3], z: [4.8, 35.3], y: 0 },
    { x: [-22, 70], z: [42.9, 46.2], y: -0.02 },
  ],
  slab: { width: 1.6, depth: 0.8, joint: 0.014 },
  pale: '#c3b9a8',
  dark: '#93897b',
  /** Most a slab strays from its tone, and the share that were relaid in the other one. */
  stray: 0.07,
  relaid: 0.03,
  /** The belts, each from z to z. */
  belts: [
    [4.8, 8.8],
    [30.4, 35.3],
  ],
  ways: [
    { from: [24, 32], to: [28.5, 5.9], width: 2.4 },
    { from: [23.6, 30], to: [17.3, 24.4], width: 1.5 },
  ] satisfies readonly PlazaWay[],
  way: { colour: '#a89b88', edge: '#6f685e', edgeWidth: 0.16, slab: 0.62 },
  drain: { z: 9.35, width: 0.16, slot: 0.09, pitch: 0.16, colour: '#4a4d4e', dark: '#34383a' },
  /** The drain runs along the fronts from here to here. */
  drainFrom: 6,
  drainTo: 48,
  /** The crossing he comes over: bars of paint across the boulevard. */
  crossing: { x: 24, width: 4.4, from: 35.7, to: 42.5, bar: 0.5, colour: '#d9d6cc', y: -0.105 },
  covers: [
    { x: 14.6, z: 20.2 },
    { x: 30.9, z: 14.2 },
    { x: 40.2, z: 27.6 },
  ],
  cover: { radius: 0.38, colour: '#54585a', dark: '#2e3234' },
} as const;

/** Where a lamp or a lit front throws a pool on the ground after dark. */
export const PLAZA_LIGHT_POOLS: readonly {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly strength: number;
}[] = [
  ...[6, 18, 30, 42].map((x) => ({ x, z: 29.6, radius: 3.4, strength: 0.5 })),
  { x: FRONT_X + 0.9, z: K.z, radius: 2.7, strength: 0.6 },
  { x: 28.5, z: 6.6, radius: 3.4, strength: 0.55 },
  ...[12.5, 21.4, 35.1, 41.8].map((x) => ({ x, z: 6, radius: 2.4, strength: 0.34 })),
  ...[14, 19.5, 25].map((z) => ({ x: 7.1, z, radius: 2.4, strength: 0.34 })),
];
