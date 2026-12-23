/**
 * Forkyard: the food court on Glasswharf's top floor, as data.
 *
 * `docs/design/PLAZA-COMPLEX.md` §2 and §4: eight counters, each a brand
 * with its own menu, staff and queue, round a hall of tables. Ordering goes
 * through the counter rule (`orderAtCounter`), which the server runs in a
 * live flat; nothing here holds a price, which is the brand's menu.
 *
 * The plan, in metres, north at the top (z 0), the escalator at the bottom:
 *
 * ```
 *  z 0  +--Crumbcoat--Bunline--Doughwheel--Long Pull--Pearlwell--+
 *       | Pulp |                                                  |
 *       | Mill |   tables     aisle     tables                     |
 *       | Drip |                                                  |
 *       | Grind|   bins  tray return   directory                  |
 *  z 28 +------------------ escalator ---------------------------+
 *       x 0                                                   x 40
 * ```
 *
 * North and west are full height, the way the fixed south-east camera wants
 * them; the counters stand against them so every sign faces the camera.
 * Lane 20 owns the hall itself (R-31 and the late-night split); this is the
 * fit-out of Lane 11's tenants, on the slot seam in `slots.ts`.
 */

import { frontWindows } from '../interior/frontWindows.js';
import type { InteriorDef, InteriorObjectDef, RestAnchor, WallDef } from '../apartment/types.js';
import type { CharacterId } from '../characters.js';
import type { PlaceCrowdDef, QueueDef, StanderDef, VisitorDef } from '../city/people.js';
import type { RoundsDef } from '../city/hospital.js';
import { frontPoint, type UnitSlot } from './slots.js';
import { cutToSize } from '../furniture/cutToSize.js';

const WIDTH = 40;
const DEPTH = 28;
const ROOM = 'forkyard-hall';
/** Where the escalator lands, the middle of the south edge. */
const ESCALATOR_AT = 20;

/** The eight tenants, in the order their counters run: north wall west to east, then down the west wall. */
export const FORKYARD_TENANTS = [
  'crumbcoat',
  'bunline',
  'doughwheel',
  'long-pull',
  'pearlwell',
  'pulp-mill',
  'drip-theory',
  'grindshift',
] as const;

/** Counter height and how deep a unit is, counter to back wall. */
const COUNTER = { depth: 4.4, height: 3.6, sign: { bottom: 2.55, height: 0.8 } } as const;

/** Five along the north wall, seven metres each with a gap between. */
const NORTH_X = [4.5, 12.25, 20, 27.75, 35.5] as const;
/** Three down the west wall, a little narrower so they clear the escalator corner. */
const WEST_Z = [11.2, 17.8, 24.4] as const;

export const FORKYARD_COUNTERS: readonly UnitSlot[] = FORKYARD_TENANTS.map(
  (brandId, i): UnitSlot => {
    const north = NORTH_X[i];
    if (north !== undefined) {
      return {
        id: `fy-${brandId}`,
        brandId,
        x: north,
        z: COUNTER.depth / 2,
        width: 7,
        depth: COUNTER.depth,
        height: COUNTER.height,
        facing: 0,
        sign: COUNTER.sign,
      };
    }
    const west = WEST_Z[i - NORTH_X.length] ?? 0;
    return {
      id: `fy-${brandId}`,
      brandId,
      x: COUNTER.depth / 2,
      z: west,
      width: 6.2,
      depth: COUNTER.depth,
      height: COUNTER.height,
      facing: 90,
      sign: COUNTER.sign,
    };
  },
);

/** Where the player's till sits along a counter, as a share of its width (left of the middle). */
export const TILL_ALONG = -0.25;

/** Where the queue's front customer stands to order, and which way they face. */
export function orderSpot(slot: UnitSlot): { x: number; z: number; facing: number } {
  const at = frontPoint(slot, 0, 0.75);
  return { ...at, facing: (slot.facing + 180) % 360 };
}

/**
 * Where the player orders: the second till, beside the queue's, so a raccoon
 * walking up is served without standing inside the line of people waiting.
 */
export function playerOrderSpot(slot: UnitSlot): { x: number; z: number; facing: number } {
  const at = frontPoint(slot, TILL_ALONG * slot.width, 0.75);
  return { ...at, facing: (slot.facing + 180) % 360 };
}

/** The directory blade by the escalator: every counter's mark and name, read on arrival. */
export const FORKYARD_DIRECTORY = { x: 17.2, z: 22.5, height: 3.6, width: 0.9 } as const;

/* ------------------------------------------------------------ the hall */

const WALLS: readonly WallDef[] = [
  { id: 'fy-north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.25 },
  { id: 'fy-west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.25 },
  {
    id: 'fy-south',
    from: [0, DEPTH],
    to: [WIDTH, DEPTH],
    kind: 'exterior',
    thickness: 0.2,
    openings: [{ at: ESCALATOR_AT, width: 4 }],
  },
  { id: 'fy-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.2 },
];

const SEAT_Y = 0.49;

/** A table for four: two chairs either side, each a seat a visitor can take. */
function tableFor(x: number, z: number, n: number): InteriorObjectDef[] {
  const table: InteriorObjectDef = {
    id: `fy-table-${n}`,
    kind: 'cafe-table',
    room: ROOM,
    x,
    z,
    width: 1.2,
    depth: 0.8,
    height: 0.74,
    rotation: 0,
    solid: true,
  };
  const chairs = (
    [
      [-0.35, -0.7, 0],
      [0.35, -0.7, 0],
      [-0.35, 0.7, 180],
      [0.35, 0.7, 180],
    ] as const
  ).map(([dx, dz, facing], c): InteriorObjectDef => {
    const seat: RestAnchor = { x: x + dx, z: z + dz, surfaceY: SEAT_Y, facing, pose: 'sit' };
    return {
      id: `fy-chair-${n}-${c + 1}`,
      kind: 'chair',
      room: ROOM,
      x: x + dx,
      z: z + dz,
      width: 0.45,
      depth: 0.45,
      height: 0.9,
      /* Turned to the table: a chair's back is behind the way it faces. */
      rotation: facing,
      solid: false,
      restAt: [seat],
    };
  });
  return [table, ...chairs];
}

/** Tables either side of the aisle that runs from the escalator to the north counters. */
const TABLE_COLUMNS = [9.6, 13.4, 26.6, 30.4, 34.2] as const;
const TABLE_ROWS = [12.6, 17.0, 21.4] as const;

const TABLES: readonly InteriorObjectDef[] = TABLE_ROWS.flatMap((z, row) =>
  TABLE_COLUMNS.flatMap((x, col) => tableFor(x, z, row * TABLE_COLUMNS.length + col + 1)),
);

const FITTINGS: readonly InteriorObjectDef[] = [
  ...FORKYARD_COUNTERS.map((slot): InteriorObjectDef => ({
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
    interactAt: { ...orderSpot(slot) },
  })),
  /* The escalator head, down to the plaza. */
  {
    id: 'fy-escalator',
    kind: 'brand-fitting',
    room: ROOM,
    x: ESCALATOR_AT,
    z: DEPTH - 0.5,
    width: 3.2,
    depth: 1.0,
    height: 1.1,
    rotation: 0,
    solid: false,
    interactAt: { x: ESCALATOR_AT, z: DEPTH - 1.6, facing: 0 },
  },
  {
    id: 'fy-directory',
    kind: 'brand-fitting',
    room: ROOM,
    x: FORKYARD_DIRECTORY.x,
    z: FORKYARD_DIRECTORY.z,
    width: FORKYARD_DIRECTORY.width,
    depth: 0.4,
    height: FORKYARD_DIRECTORY.height,
    rotation: 0,
    solid: true,
  },
  /* The tray return and the three-way bins, by the escalator, where people leave. */
  {
    id: 'fy-tray-return',
    kind: 'display-case',
    room: ROOM,
    x: 15.2,
    z: 25.6,
    width: 2.4,
    depth: 0.7,
    height: 1.1,
    rotation: 0,
    solid: true,
  },
  {
    id: 'fy-bins',
    kind: 'bin-station',
    room: ROOM,
    x: 24.8,
    z: 25.6,
    width: 1.8,
    depth: 0.6,
    height: 1.1,
    rotation: 0,
    solid: true,
  },
  /* A drinks fridge for whoever only wants water. */
  {
    id: 'fy-drinks',
    kind: 'drinks-machine',
    room: ROOM,
    x: 38.9,
    z: 9.0,
    width: 1,
    depth: 0.8,
    height: 1.9,
    rotation: 270,
    solid: true,
  },
  /* Planters along the aisle, a tree at each end. */
  ...([7.0, 11.6] as const).map((z, i): InteriorObjectDef => ({
    id: `fy-tree-${i + 1}`,
    kind: 'potted-tree',
    room: ROOM,
    x: 17.2,
    z: z + 4,
    width: 0.8,
    depth: 0.8,
    height: 2.1,
    rotation: 0,
    solid: true,
  })),
  ...([7.0, 11.6] as const).map((z, i): InteriorObjectDef => ({
    id: `fy-tree-${i + 3}`,
    kind: 'potted-tree',
    room: ROOM,
    x: 22.8,
    z: z + 4,
    width: 0.8,
    depth: 0.8,
    height: 2.1,
    rotation: 0,
    solid: true,
  })),
  {
    id: 'fy-plant-east',
    kind: 'plant',
    room: ROOM,
    x: 38.8,
    z: 25.8,
    width: 0.7,
    depth: 0.7,
    height: 1.2,
    rotation: 0,
    solid: true,
  },
  /* Pendants over the tables, a warm pool each. */
  ...TABLE_ROWS.flatMap((z, row) =>
    ([11.5, 28.5, 34.2] as const).map((x, col): InteriorObjectDef => ({
      id: `fy-pendant-${row * 3 + col + 1}`,
      kind: 'pendant-lamp',
      room: ROOM,
      x,
      z,
      width: 0.5,
      depth: 0.5,
      height: 0.6,
      elevation: 2.4,
      rotation: 0,
      solid: false,
    })),
  ),
];

export const FORKYARD: InteriorDef = {
  id: 'forkyard',
  name: 'Forkyard',
  style: 'hall',
  ceiling: 4.6,
  paint: { wall: '#d8a878', ceiling: '#56646b' },
  finish: {
    lower: '#d8cbb4',
    upper: '#f2ece1',
    trim: '#8a6b4c',
    dado: 1.0,
    grooves: false,
  },
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: [
    {
      id: ROOM,
      name: 'Forkyard',
      x: [0, WIDTH],
      z: [0, DEPTH],
      floor: 'stone',
      surface: 'terracotta',
    },
  ],
  walls: WALLS,
  objects: cutToSize([
    ...FITTINGS,
    ...TABLES,
    ...frontWindows('fy', ROOM, { z: DEPTH }, [5, 11, 29, 35], {
      width: 4,
      height: 2.8,
      sill: 0.6,
    }),
  ]),
  /* Off the escalator, looking up the aisle at the counters. */
  spawnPoints: [{ x: ESCALATOR_AT, z: DEPTH - 2.2 }],
};

/** Where a raccoon arriving by the escalator stands. */
export const FORKYARD_ARRIVAL = { x: ESCALATOR_AT, z: DEPTH - 2.2, facing: 180 } as const;

/* -------------------------------------------------------------- people */

/** Who works each counter: two behind the pass at the busy ones, one at the quiet. */
const STAFF_MODELS: readonly CharacterId[] = ['cook', 'server', 'student', 'shopkeeper'];

function staffFor(slot: UnitSlot, i: number): StanderDef[] {
  const busy = i < 5;
  const along = busy ? [-1.3, 1.3] : [0];
  return along.map((offset, n) => {
    const at = frontPoint(slot, offset, -0.9);
    return {
      id: `${slot.id}-staff-${n + 1}`,
      model: STAFF_MODELS[(i + n) % STAFF_MODELS.length] ?? 'cook',
      x: at.x,
      z: at.z,
      facing: slot.facing,
      busy: n === 0,
    };
  });
}

export const FORKYARD_STANDERS: readonly StanderDef[] = FORKYARD_COUNTERS.flatMap(staffFor);

const QUEUE_MODELS: readonly CharacterId[] = [
  'student',
  'banker',
  'musician',
  'nightowl',
  'gymbro',
  'techbro',
  'influencer',
  'rider',
  'freeloader',
  'billpayer',
  'cryptodegen',
  'meterreader',
  'caretaker',
];

/**
 * A line at every counter. The front customer orders while the rest wait on
 * the floor marks; served, they walk off to the side and come round to the
 * back. The two quietest counters have one waiting; the busy ones have two.
 */
export const FORKYARD_QUEUES: readonly QueueDef[] = FORKYARD_COUNTERS.map((slot, i): QueueDef => {
  const served = orderSpot(slot);
  const waiting = i === 4 || i === 7 ? 1 : 2;
  return {
    id: `${slot.id}-line`,
    served,
    line: Array.from({ length: waiting }, (_, n) => frontPoint(slot, 0, 1.75 + n * 1.0)),
    leave: [frontPoint(slot, 2.2, 1.2), frontPoint(slot, 2.2, 1.75 + waiting * 1.0)],
    people: Array.from({ length: waiting + 1 }, (_, n) => ({
      id: `${slot.id}-q-${n}`,
      model: QUEUE_MODELS[(i * 3 + n) % QUEUE_MODELS.length] ?? 'student',
    })),
    serveSeconds: 10 + (i % 3) * 3,
    pace: 0.95,
  };
});

const SEATED_MODELS: readonly CharacterId[] = [
  'boss',
  'cook',
  'banker',
  'student',
  'influencer',
  'nightowl',
  'gymbro',
  'billpayer',
  'musician',
  'techbro',
  'rider',
  'shopkeeper',
  'caretaker',
  'cryptodegen',
  'freeloader',
];

/** Seats, a chair at a time, spread over the hall rather than filling one table. */
const CHAIR_IDS = TABLES.filter((o) => o.kind === 'chair').map((o) => o.id);

export const FORKYARD_VISITORS: readonly VisitorDef[] = SEATED_MODELS.map((model, i) => ({
  id: `fy-eater-${i + 1}`,
  model,
  seats: [
    ...CHAIR_IDS.slice((i * 7) % CHAIR_IDS.length),
    ...CHAIR_IDS.slice(0, (i * 7) % CHAIR_IDS.length),
  ],
  busy: i % 2 === 0,
}));

/** A cleaner on the tables, and someone walking a tray to the return. */
export const FORKYARD_WALKERS: readonly RoundsDef[] = [
  {
    id: 'fy-cleaner',
    name: 'Cleaner',
    role: 'Wipes tables, never sits',
    model: 'caretaker',
    pace: 0.8,
    stops: [
      { x: 11.5, z: 14.8, facing: 90, pause: 4, busy: true },
      { x: 20, z: 19.2, facing: 90, pause: 0, busy: false },
      { x: 28.5, z: 19.2, facing: 90, pause: 4, busy: true },
      { x: 36.3, z: 19.2, facing: 90, pause: 0, busy: false },
      { x: 36.3, z: 23.6, facing: 0, pause: 0, busy: false },
      { x: 20, z: 24.2, facing: 270, pause: 0, busy: false },
      { x: 15.2, z: 24.5, facing: 180, pause: 3, busy: true },
      { x: 16, z: 19.2, facing: 180, pause: 0, busy: false },
      { x: 16, z: 14.8, facing: 270, pause: 0, busy: false },
    ],
  },
  {
    id: 'fy-tray',
    name: 'Diner',
    role: 'Taking the tray back',
    model: 'musician',
    pace: 1.0,
    stops: [
      { x: 20, z: 10.0, facing: 0, pause: 1, busy: false },
      { x: 20, z: 23.6, facing: 0, pause: 0, busy: false },
      { x: 15.2, z: 24.5, facing: 180, pause: 3, busy: true },
      { x: 24.8, z: 24.5, facing: 180, pause: 2, busy: true },
      { x: 20, z: 16.0, facing: 180, pause: 0, busy: false },
    ],
  },
];

/** Everyone in the food court, for `world/people/`. */
export const FORKYARD_CROWD: PlaceCrowdDef = {
  interior: FORKYARD,
  posted: FORKYARD_STANDERS,
  walkers: FORKYARD_WALKERS,
  visitors: FORKYARD_VISITORS,
  queues: FORKYARD_QUEUES,
};
