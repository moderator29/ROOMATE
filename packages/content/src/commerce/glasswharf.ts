/**
 * Glasswharf Plaza: the open ground in front of the podium, as data.
 *
 * `docs/design/PLAZA-COMPLEX.md` §2, §3 and §11. The podium's L0 units face
 * the plaza along its north side, with the L1 boutiques' fascias above them
 * on the gallery, so the plaza is a wall of different fronts and lit signs:
 * each unit framed in its brand's own finish and carrying the sign face from
 * `signSvg`, by day and by night. Aisle Nine's east wing closes the west
 * side. The ground is pale slabs with planters, a flush water grid, a
 * Forkyard totem and lamp columns, and people cross it.
 *
 * ```
 *  z 0  +--[ L1: Mirror Test | Velvet Hour | Well Kept | Short Back ]--+
 *       |  [ L0: Fullbar | Laceway | doors | Copperhold | Grindshift ]  |
 *  z 9  |A                                                              |
 *       |i   planter      water grid       planter          totem       |
 *       |s                                                              |
 *       |l   planter                       planter                      |
 *  z 32 +--------------------------- kerb ------------------------------+
 *       x 0                                                        x 48
 * ```
 *
 * Lane 10 builds the podium's shell with the building kit and Lane 20 the
 * mall inside; until their slots reach this branch the fronts stand on the
 * seam in `slots.ts`, and the doors lead nowhere yet (the honest gap the
 * hand-back names).
 */

import type { InteriorDef, InteriorObjectDef, RestAnchor, WallDef } from '../apartment/types.js';
import type { CharacterId } from '../characters.js';
import type { RoundsDef } from '../city/hospital.js';
import type { PlaceCrowdDef, StanderDef, VisitorDef } from '../city/people.js';
import { frontPoint, type UnitSlot } from './slots.js';

const WIDTH = 48;
const DEPTH = 32;
const ROOM = 'glasswharf-plaza';
/** How deep the podium's L0 units stand, from the north wall to the glass. */
const UNIT_DEPTH = 5;
/** The L0 storey and the L1 gallery above it. */
const L0_HEIGHT = 4.5;
const L1_HEIGHT = 4.0;

/** Where each L0 front starts along the north side, and how wide it is. */
const L0_ROW = [
  { brandId: 'fullbar', from: 8, width: 9 },
  { brandId: 'laceway', from: 17.4, width: 8 },
  { brandId: 'copperhold', from: 31.6, width: 7 },
  { brandId: 'grindshift', from: 39, width: 5.6 },
] as const;

/** The L1 boutiques, over the L0 row, set back on the gallery. */
const L1_ROW = [
  { brandId: 'mirror-test', from: 8, width: 10 },
  { brandId: 'velvet-hour', from: 18.4, width: 7.8 },
  { brandId: 'well-kept', from: 31.6, width: 6.4 },
  { brandId: 'short-back', from: 38.4, width: 6.2 },
] as const;

/** The mall's own doors, between Laceway and Copperhold. */
export const GLASSWHARF_DOORS = { from: 25.8, width: 5.4 } as const;

export const GLASSWHARF_UNITS: readonly UnitSlot[] = [
  ...L0_ROW.map((unit): UnitSlot => ({
    id: `gw-${unit.brandId}`,
    brandId: unit.brandId,
    x: unit.from + unit.width / 2,
    z: UNIT_DEPTH / 2,
    width: unit.width - 0.3,
    depth: UNIT_DEPTH,
    height: L0_HEIGHT,
    facing: 0,
    sign: { bottom: 3.3, height: 0.95 },
  })),
  /* Aisle Nine's east wing: the big front down the west side. */
  {
    id: 'gw-aisle-nine',
    brandId: 'aisle-nine',
    x: 3,
    z: 19.5,
    width: 19,
    depth: 6,
    height: L0_HEIGHT,
    facing: 90,
    sign: { bottom: 3.2, height: 1.1 },
  },
];

/** The gallery fronts, a storey up. Drawn only: nobody walks the gallery from here. */
export const GLASSWHARF_GALLERY: readonly UnitSlot[] = L1_ROW.map((unit): UnitSlot => ({
  id: `gw-l1-${unit.brandId}`,
  brandId: unit.brandId,
  x: unit.from + unit.width / 2,
  z: 1.6,
  width: unit.width - 0.3,
  depth: 3.2,
  height: L0_HEIGHT + L1_HEIGHT,
  facing: 0,
  sign: { bottom: L0_HEIGHT + 2.7, height: 0.85 },
}));

/** The Forkyard totem at the plaza corner: eight marks, one per counter. */
export const FORKYARD_TOTEM = { x: 44.2, z: 12.6, height: 5.2, width: 1.4 } as const;

/** The flush water grid, five jets by four, walkable when it is off. */
export const WATER_GRID = { x: 24, z: 19, columns: 5, rows: 4, pitch: 1.4 } as const;

/**
 * A jet of the grid, in metres: a thin column of water, not a post. It
 * rests ankle-high and climbs to just over a raccoon's head (1.31 m), so
 * a raccoon beside one is standing in a fountain and can still be seen.
 */
export const WATER_JETS = {
  /** Radius at the nozzle and at the top of the column. */
  base: 0.034,
  tip: 0.012,
  /** How far the crown falls out from the column before it lands. */
  crown: 0.2,
  /** Height at rest, and how much the wave adds. */
  rest: 0.12,
  reach: 1.4,
  /** The wave down the grid: its speed, and how far each column lags the last. */
  waveSpeed: 1.4,
  columnLag: 0.7,
  /** The splash ring's radius on the slab, and how fast its ripples run out. */
  ring: 0.48,
  rippleSpeed: 0.55,
  water: '#bfe3ee',
  waterNight: '#7fdcff',
  core: '#ffffff',
  /** How much brighter than lit the water is after dark, lit from below. */
  nightGlow: 0.9,
} as const;

/* ---------------------------------------------------------------- walls */

const WALLS: readonly WallDef[] = [
  { id: 'gw-north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.3 },
  { id: 'gw-west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.3 },
  /* The kerb to the boulevard, low, with the crossing open. */
  {
    id: 'gw-kerb',
    from: [0, DEPTH],
    to: [WIDTH, DEPTH],
    kind: 'low',
    thickness: 0.2,
    openings: [{ at: 24, width: 6 }],
  },
  { id: 'gw-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'low', thickness: 0.2 },
];

/* ---------------------------------------------------------------- ground */

/** The seat of a park bench, as `KIND_POINTS['park-bench']` measures the prop. */
const BENCH_Y = 0.4;
/** Five to a three-metre bench: the park bench's own row, a body every 0.57 m. */
const BENCH_SEATS = [-1.136, -0.568, 0, 0.568, 1.136] as const;

/** A raised planter with a young tree, and a long stone bench built into its south side. */
function planter(x: number, z: number, n: number): InteriorObjectDef[] {
  const seats: RestAnchor[] = BENCH_SEATS.map((dx) => ({
    x: x + dx,
    z: z + 1.35,
    surfaceY: BENCH_Y,
    facing: 0,
    pose: 'sit' as const,
  }));
  return [
    {
      id: `gw-planter-${n}`,
      kind: 'flowerbed',
      room: ROOM,
      x,
      z,
      width: 3.6,
      depth: 2.2,
      height: 0.6,
      rotation: 0,
      solid: true,
    },
    {
      id: `gw-tree-${n}`,
      kind: 'park-tree',
      room: ROOM,
      x,
      z,
      width: 1.2,
      depth: 1.2,
      height: 4.6,
      elevation: 0.5,
      rotation: 0,
      solid: false,
    },
    {
      id: `gw-bench-${n}`,
      kind: 'park-bench',
      room: ROOM,
      x,
      z: z + 1.35,
      width: 3.0,
      depth: 0.55,
      height: 0.8,
      rotation: 0,
      solid: true,
      restAt: seats,
    },
  ];
}

const PLANTERS: readonly (readonly [number, number])[] = [
  [11, 15],
  [36, 15],
  [11, 25],
  [36, 25],
];

const FITTINGS: readonly InteriorObjectDef[] = [
  ...[...GLASSWHARF_UNITS].map((slot): InteriorObjectDef => ({
    id: slot.id,
    kind: 'brand-fitting',
    room: ROOM,
    x: slot.x,
    z: slot.z,
    width: slot.width,
    depth: slot.depth,
    height: slot.height,
    rotation: slot.facing,
    solid: true,
  })),
  /* The mall doors' frame, solid either side of the opening. */
  {
    id: 'gw-doors',
    kind: 'brand-fitting',
    room: ROOM,
    x: GLASSWHARF_DOORS.from + GLASSWHARF_DOORS.width / 2,
    z: UNIT_DEPTH / 2,
    width: GLASSWHARF_DOORS.width,
    depth: UNIT_DEPTH,
    height: L0_HEIGHT,
    rotation: 0,
    solid: true,
    interactAt: {
      x: GLASSWHARF_DOORS.from + GLASSWHARF_DOORS.width / 2,
      z: UNIT_DEPTH + 0.8,
      facing: 180,
    },
  },
  {
    id: 'gw-totem',
    kind: 'brand-fitting',
    room: ROOM,
    x: FORKYARD_TOTEM.x,
    z: FORKYARD_TOTEM.z,
    width: FORKYARD_TOTEM.width,
    depth: 0.5,
    height: FORKYARD_TOTEM.height,
    rotation: 0,
    solid: true,
  },
  ...PLANTERS.flatMap(([x, z], i) => planter(x, z, i + 1)),
  /* Lamp columns on the walking line. */
  ...[6, 18, 30, 42].map((x, i): InteriorObjectDef => ({
    id: `gw-lamp-${i + 1}`,
    kind: 'park-lamp',
    room: ROOM,
    x,
    z: 29.6,
    width: 0.4,
    depth: 0.4,
    height: 4.2,
    rotation: 0,
    solid: true,
  })),
  /* Wayfinding pillars either side of the mall doors. */
  ...[24.4, 32.6].map((x, i): InteriorObjectDef => ({
    id: `gw-pillar-${i + 1}`,
    kind: 'wayfinding-sign',
    room: ROOM,
    x,
    z: 7.4,
    width: 0.7,
    depth: 0.4,
    height: 2.4,
    rotation: 0,
    solid: true,
  })),
  /* Three-way bins and a bike rack by the kerb. */
  ...[16, 32].map((x, i): InteriorObjectDef => ({
    id: `gw-bin-${i + 1}`,
    kind: 'park-bin',
    room: ROOM,
    x,
    z: 29.8,
    width: 0.5,
    depth: 0.5,
    height: 1.0,
    rotation: 0,
    solid: true,
  })),
  {
    id: 'gw-bikes',
    kind: 'bike-rack',
    room: ROOM,
    x: 44,
    z: 28.6,
    width: 2.6,
    depth: 0.6,
    height: 0.8,
    rotation: 0,
    solid: true,
  },
];

/**
 * A tag hangs at head height in front of a tall thing (a two-storey front,
 * a tree, a lamp column), never at its top: every interior keeps tags under
 * 4 m (`building.test.ts`), and the plaza is held to the same rule.
 */
const TAG_HEIGHT = 2.6;
const TAGGED: readonly InteriorObjectDef[] = FITTINGS.map((object) =>
  (object.elevation ?? 0) + object.height > TAG_HEIGHT
    ? { ...object, tagAt: { x: object.x, y: TAG_HEIGHT, z: object.z } }
    : object,
);

export const GLASSWHARF_PLAZA: InteriorDef = {
  id: 'glasswharf-plaza',
  name: 'Glasswharf Plaza',
  finish: {
    lower: '#cfc8bb',
    upper: '#e9e4da',
    trim: '#6f6a62',
    dado: 0.6,
    grooves: false,
  },
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: [{ id: ROOM, name: 'Glasswharf Plaza', x: [0, WIDTH], z: [0, DEPTH], floor: 'stone' }],
  walls: WALLS,
  objects: TAGGED,
  /* Off the crossing, looking up at the fronts. */
  spawnPoints: [{ x: 24, z: DEPTH - 1.6 }],
};

export const GLASSWHARF_ARRIVAL = { x: 24, z: DEPTH - 1.6, facing: 180 } as const;

/* ---------------------------------------------------------------- people */

/**
 * A few people, placed, not a crowd: two window shoppers, a guard at the
 * doors, three on the benches and two crossing. The founder's ruling of
 * 14 December night ("neat street, not crowded", `docs/LANES.md`).
 */
const WINDOW_MODELS: readonly CharacterId[] = [
  'influencer',
  'student',
  'banker',
  'musician',
  'nightowl',
  'gymbro',
];

export const GLASSWHARF_STANDERS: readonly StanderDef[] = [
  ...[GLASSWHARF_UNITS[0], GLASSWHARF_UNITS[2]]
    .filter((slot) => slot !== undefined)
    .map((slot, i): StanderDef => {
      const at = frontPoint(slot, i % 2 === 0 ? -1.2 : 1.4, 1.1);
      return {
        id: `gw-window-${i + 1}`,
        model: WINDOW_MODELS[i] ?? 'student',
        x: at.x,
        z: at.z,
        facing: 180,
        busy: false,
      };
    }),
  {
    id: 'gw-guard',
    model: 'meterreader',
    x: GLASSWHARF_DOORS.from - 0.6,
    z: UNIT_DEPTH + 1.0,
    facing: 0,
    busy: false,
  },
];

const BENCH_IDS = PLANTERS.map((_, i) => `gw-bench-${i + 1}`);

export const GLASSWHARF_VISITORS: readonly VisitorDef[] = (
  ['billpayer', 'shopkeeper', 'caretaker'] as const
).map((model, i) => ({
  id: `gw-sitter-${i + 1}`,
  model,
  seats: [...BENCH_IDS.slice(i % BENCH_IDS.length), ...BENCH_IDS.slice(0, i % BENCH_IDS.length)],
  busy: i % 2 === 1,
}));

/** People crossing: one from the kerb to the doors and back, one along the fronts. */
export const GLASSWHARF_WALKERS: readonly RoundsDef[] = [
  {
    id: 'gw-shopper',
    name: 'Shopper',
    role: 'In for one thing',
    model: 'freeloader',
    pace: 1.1,
    stops: [
      { x: 24, z: 30.2, facing: 180, pause: 1, busy: false },
      { x: 24, z: 20.8, facing: 180, pause: 0, busy: false },
      { x: 28.5, z: 7.2, facing: 180, pause: 4, busy: false },
      { x: 26.4, z: 20.8, facing: 0, pause: 0, busy: false },
    ],
  },
  {
    id: 'gw-browser',
    name: 'Browser',
    role: 'Looking, not buying',
    model: 'boss',
    pace: 0.9,
    stops: [
      { x: 10, z: 8.4, facing: 180, pause: 5, busy: false },
      { x: 21, z: 8.4, facing: 180, pause: 4, busy: false },
      { x: 36, z: 8.4, facing: 180, pause: 5, busy: false },
      { x: 42, z: 8.2, facing: 90, pause: 0, busy: false },
      { x: 42, z: 21, facing: 270, pause: 0, busy: false },
      { x: 16, z: 21, facing: 270, pause: 0, busy: false },
      { x: 16, z: 9.0, facing: 0, pause: 0, busy: false },
    ],
  },
];

export const GLASSWHARF_CROWD: PlaceCrowdDef = {
  interior: GLASSWHARF_PLAZA,
  posted: GLASSWHARF_STANDERS,
  walkers: GLASSWHARF_WALKERS,
  visitors: GLASSWHARF_VISITORS,
};
