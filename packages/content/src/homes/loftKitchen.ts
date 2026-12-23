/**
 * Loft 3B's kitchen (`docs/design/LOFT-3B-PLAN.md`, the kitchen rule).
 *
 * The run stands along the north wall with the range in the middle of it, on
 * the brick between the two windows. The camera looks at it from the
 * south-east, so the floor from the range out that way is kept clear and the
 * island stands west of the line, never across it. Every top is at 0.60 m
 * and everything a paw touches is within 0.08 m of a front edge.
 */

import type { InteriorObjectDef } from '../apartment/types.js';
import type { GlowPatch, RoomLamp } from '../interior/shell.js';
import { LOFT_CUT, pieceIn } from './loftPiece.js';

const KITCHEN = 'loft-kitchen';
const piece = pieceIn(KITCHEN);

/** The windows stand on the tiles here, over the worktop. */
export const KITCHEN_SILL = { elevation: 1 } as const;

const TOP = LOFT_CUT.worktop;
const DEEP = 0.6;
/** The run's middle line: its back a finger off the north wall's face. */
const LINE = 0.15 + DEEP / 2;
/** Where he stands to use a thing in the run. */
const REACH = LINE + DEEP / 2 + 0.38;

const RANGE = { x: 14.4, width: 0.96 } as const;
const SINK = { x: 12.4, width: 0.96 } as const;
const ISLAND = { x: 12.7, z: 2.65, width: 2.4, depth: 0.9 } as const;
/** The step stool's own bay, beside the range. The stool itself is the everyday lane's. */
export const STOOL_BAY = { x: 15.16, width: 0.56 } as const;

const run = (id: string, from: number, to: number): InteriorObjectDef =>
  piece(id, 'counter', [(from + to) / 2, LINE], [to - from, DEEP, TOP], 0, {
    look: 'loft',
    kit: 'loft/kitchen-run',
    solid: true,
  });

const tiled = (id: string, from: number, to: number, low: number, high: number) =>
  piece(id, 'shelf', [(from + to) / 2, 0.15], [to - from, 0.02, high - low], 0, {
    look: 'loft',
    kit: 'loft/tiles',
    elevation: low,
  });

/** On the worktop, `back` metres from the front edge. */
const onTop = (
  id: string,
  kind: InteriorObjectDef['kind'],
  x: number,
  back: number,
  size: readonly [number, number, number],
  kit: string,
  rotation = 0,
): InteriorObjectDef =>
  piece(id, kind, [x, LINE + DEEP / 2 - back], size, rotation, { kit, elevation: TOP });

export const LOFT_KITCHEN: readonly InteriorObjectDef[] = [
  run('run-west', 10.12, SINK.x - SINK.width / 2),
  piece('sink', 'sink', [SINK.x, LINE], [SINK.width, DEEP, TOP], 0, {
    look: 'loft',
    solid: true,
    verbs: ['use'],
    interactAt: { x: SINK.x, z: REACH, facing: 180 },
  }),
  run('run-middle', SINK.x + SINK.width / 2, RANGE.x - RANGE.width / 2),
  piece('cooker', 'cooker', [RANGE.x, LINE], [RANGE.width, DEEP, TOP], 0, {
    look: 'loft',
    solid: true,
    verbs: ['use'],
    interactAt: { x: RANGE.x, z: REACH, facing: 180 },
  }),
  piece('stool-bay', 'counter', [STOOL_BAY.x, LINE], [STOOL_BAY.width, DEEP, TOP], 0, {
    look: 'loft',
    kit: 'loft/stool-bay',
    solid: true,
  }),
  run('run-east', STOOL_BAY.x + STOOL_BAY.width / 2, 17),

  piece('hood', 'shelf', [RANGE.x, 0.15 + 0.25], [1.06, 0.5, 1.7], 0, {
    look: 'loft',
    kit: 'loft/hood',
    elevation: 1.5,
  }),
  tiled('tiles-low', 10.1, 17, TOP, 0.97),
  tiled('tiles-pier', 13.66, 15.14, 0.97, 1.98),
  piece('jar-shelf', 'wall-shelf', [10.62, 0.26], [0.98, 0.22, 0.5], 0, {
    look: 'loft',
    kit: 'loft/jar-shelf',
    elevation: 1.36,
  }),
  piece('tail-clock', 'clock', [10.66, 0.18], [0.3, 0.08, 0.5], 0, {
    look: 'loft',
    kit: 'loft/tail-clock',
    elevation: 2.12,
  }),
  piece('sill-herbs', 'plant', [12.72, 0.28], [0.9, 0.14, 0.24], 0, {
    look: 'loft',
    kit: 'loft/sill-herbs',
    elevation: 0.995,
  }),

  /* Washing-up, and what the worktop collects. Whatever he picks up is at the front. */
  piece('dirty-stack', 'bowl', [11.74, LINE + DEEP / 2 - 0.17], [0.21, 0.21, 0.2], 20, {
    look: 'loft',
    kit: 'loft/dirty-stack',
    elevation: TOP,
  }),
  onTop('dish-rack', 'bowl', 11.3, 0.27, [0.42, 0.32, 0.24], 'kit/kitchen/dish-rack', 90),
  onTop('coffee', 'coffee-machine', 10.62, 0.235, [0.26, 0.32, 0.34], 'kit/kitchen/coffee-machine'),
  onTop('spoons', 'bowl', 13.72, 0.42, [0.15, 0.15, 0.31], 'kit/kitchen/utensil-crock'),
  onTop('oils', 'bottle', 13.52, 0.44, [0.15, 0.09, 0.24], 'kit/kitchen/oil-bottles'),
  onTop('kettle', 'kettle', 13.46, 0.165, [0.22, 0.18, 0.23], 'kit/kitchen/kettle-steel', 30),
  onTop('knives', 'bowl', 15.62, 0.42, [0.12, 0.16, 0.24], 'kit/kitchen/knife-block', -20),
  piece('flour', 'basket', [15.72, LINE], [0.7, DEEP, TOP], 0, {
    look: 'loft',
    kit: 'loft/flour-spill',
  }),
  /* Off towards the living room, as if nothing had happened. */
  piece('flour-prints', 'basket', [12.85, 1.44], [5.3, 0.3, 0.01], 184, {
    look: 'loft',
    kit: 'loft/flour-prints',
  }),

  piece('island', 'counter', [ISLAND.x, ISLAND.z], [ISLAND.width, ISLAND.depth, TOP], 0, {
    look: 'loft',
    kit: 'loft/island',
    solid: true,
  }),
  ...[-0.78, 0.02, 0.8].map((dx, i) =>
    piece(
      `island-stool-${String(i + 1)}`,
      'bar-stool',
      [ISLAND.x + dx, ISLAND.z + 0.62 + (i === 1 ? 0.12 : 0)],
      [0.34, 0.34, LOFT_CUT.islandStool],
      0,
      { look: 'loft', kit: 'loft/island-stool', solid: true },
    ),
  ),
  piece('fruit', 'bowl', [ISLAND.x - 0.55, ISLAND.z - 0.05], [0.3, 0.32, 0.15], 0, {
    kit: 'kit/kitchen/fruit-bowl-real',
    elevation: TOP,
  }),
  piece('domes', 'pendant-lamp', [ISLAND.x, ISLAND.z], [2, 0.35, 1.45], 0, {
    look: 'loft',
    kit: 'loft/dome-row',
    elevation: 1.75,
  }),
  piece('bin', 'bowl', [14.14, 3.0], [0.3, 0.32, 0.46], 90, { kit: 'kit/kitchen/bin-pedal' }),
  piece('cat-bowls', 'bowl', [14.22, 2.36], [0.38, 0.2, 0.05], 80, {
    look: 'loft',
    kit: 'loft/cat-bowls',
  }),
  /* The near floor: a runner that never lies straight, the shopping on it, and a board to fall over. */
  piece('kitchen-runner', 'rug', [15.75, 3.42], [2.3, 0.72, 0.01], 9, {
    look: 'loft',
    kit: 'loft/flatweave',
  }),
  piece('board', 'basket', [15.0, 3.6], [0.62, 0.17, 0.09], 62, {
    look: 'loft',
    kit: 'loft/skateboard',
  }),
  piece('groceries', 'basket', [15.8, 3.2], [0.8, 0.5, 0.2], 236, {
    look: 'loft',
    kit: 'loft/groceries',
  }),
  piece('fridge', 'fridge', [18.35, 0.47], [0.72, 0.62, 1.46], 0, {
    look: 'loft',
    solid: true,
    verbs: ['open', 'close'],
    interactAt: { x: 18.35, z: 1.16, facing: 180 },
  }),
];

/** The kitchen's own four, and the living room's, seen through the wide way. */
export const KITCHEN_LAMPS: readonly RoomLamp[] = [
  {
    id: 'domes',
    room: KITCHEN,
    at: [12.9, 1.72, 2.6],
    colour: '#ffcf82',
    evening: 7,
    day: 0.4,
    reach: 5,
  },
  {
    id: 'hood',
    room: KITCHEN,
    at: [RANGE.x, 1.36, 0.72],
    colour: '#ffcb80',
    evening: 3.4,
    day: 0.7,
    reach: 2.6,
  },
  {
    id: 'ceiling',
    room: KITCHEN,
    at: [16.7, 2.45, 3.4],
    colour: '#ffe4bd',
    evening: 12.5,
    day: 3.2,
    reach: 5.6,
  },
  {
    id: 'sink',
    room: KITCHEN,
    at: [12.1, 1.7, 0.75],
    colour: '#ffcf8c',
    evening: 2.4,
    day: 0,
    reach: 2.8,
  },
  {
    id: 'beyond',
    room: KITCHEN,
    at: [5.4, 2.9, 3.6],
    colour: '#ffc87a',
    evening: 11,
    day: 0,
    reach: 7,
  },
];

export const KITCHEN_GLOWS: readonly GlowPatch[] = [
  {
    room: KITCHEN,
    at: [ISLAND.x, TOP, ISLAND.z],
    size: [1.3, 0.5],
    faces: 'up',
    colour: '#ffd08a',
    strength: 0.3,
    day: 0,
  },
  {
    room: KITCHEN,
    at: [RANGE.x, 1.2, 0.165],
    size: [0.8, 0.7],
    faces: 'south',
    colour: '#ffc070',
    strength: 0.28,
    day: 0.05,
  },
  /* The oven door, on the floor in front of it. */
  {
    room: KITCHEN,
    at: [RANGE.x - 0.13, 0.004, 1.15],
    size: [0.55, 0.45],
    faces: 'up',
    colour: '#ff9a48',
    strength: 0.3,
    day: 0.05,
  },
];
