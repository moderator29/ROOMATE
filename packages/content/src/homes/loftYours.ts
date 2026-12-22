/**
 * Your room (`docs/design/LOFT-3B-PLAN.md`): the player's own, on the outside
 * corner beside the front door, on the day he moves in.
 *
 * The bed is up, the wardrobe very nearly is, and the wall got as far as the
 * paint did. The boxes are the ones he packed in creation, saying what they
 * said there, and the bigger of them holds the door open with his name on
 * it. The lens looks north-west, so the window is in the west wall, over the
 * bed, with nothing of the building in the way of the evening.
 *
 * `x` is 0 to 5.6 and `z` 12.6 to 18; the door is in the north wall.
 */

import type { InteriorObjectDef } from '../apartment/types.js';
import type { GlowPatch, RoomLamp } from '../interior/shell.js';
import { STAGE_HOME } from '../stage.js';
import { LOFT_CUT, pieceIn } from './loftPiece.js';

const YOURS = 'loft-yours';
const piece = pieceIn(YOURS);

/** The faces of the two walls the lens sees. */
const WEST = 0.15;
const NORTH = 12.68;

/** The way in, along the wall it is in. The leaf stands folded back beside it. */
export const YOUR_DOOR = { x: 3.76, width: 1.1, head: 2.15 } as const;
/** The sign creation hung in the hall, on the door now: how high, how big, how far off the leaf. */
export const YOUR_NAME = { y: 1.36, size: [0.6, 0.281], out: 0.0265, unsigned: 'ME' } as const;
const LEAF = { width: 1.02, height: 2.08 } as const;

const BED = { x: 0.86, width: 1.36, depth: 2, top: 0.4 } as const;
const BED_Z = NORTH + 0.04 + BED.depth / 2;
const WINDOW = { z: 14.02, width: 2.7, height: 1.95, sill: 0.88 } as const;
const CRATE = { x: 1.83, height: LOFT_CUT.sideTable } as const;
const DESK = { z: 15.72, width: 1.3, depth: 0.56 } as const;

/** Creation's boxes, by what they are there: his own, the socks, and the one with the plant on. */
const [HIS, SOCKS, PLAIN] = STAGE_HOME.boxes;
const asBox = (
  id: string,
  from: typeof HIS | typeof SOCKS | typeof PLAIN,
  at: readonly [number, number],
  rotation: number,
  kit: string,
  elevation = 0,
): InteriorObjectDef =>
  piece(id, 'basket', at, [from.size[0], from.size[2], from.size[1]], rotation, {
    look: 'loft',
    kit,
    elevation,
    solid: elevation === 0,
  });

/** The case, open where he left it. */
const CASE = { x: 2.5, z: 15.72 } as const;
/** What holds the door: his own box, square to nothing. */
const HELD = { x: 2.84, z: NORTH + 0.36 } as const;

export const LOFT_YOURS: readonly InteriorObjectDef[] = [
  piece('yours-window', 'glazing', [0, WINDOW.z], [WINDOW.width, 0.16, WINDOW.height], 90, {
    look: 'loft',
    elevation: WINDOW.sill,
  }),
  piece('yours-paint', 'shelf', [1.3, NORTH], [2.5, 0.01, 2.3], 0, {
    look: 'loft',
    kit: 'loft/fresh-paint',
  }),
  piece('yours-bed', 'bed', [BED.x, BED_Z], [BED.width, BED.depth, BED.top], 0, {
    look: 'loft',
    solid: true,
    verbs: ['use'],
    interactAt: { x: BED.x + BED.width / 2 + 0.36, z: BED_Z + 0.1, facing: 270 },
    restAt: [
      { x: BED.x, z: BED_Z - 0.62, surfaceY: BED.top, facing: 0, pose: 'lie', pillowM: 0.12 },
    ],
  }),
  piece('yours-crate', 'side-table', [CRATE.x, NORTH + 0.22], [0.42, 0.34, CRATE.height], 4, {
    look: 'loft',
    kit: 'loft/crate',
    solid: true,
  }),
  piece('yours-lamp', 'table-lamp', [CRATE.x - 0.05, NORTH + 0.19], [0.19, 0.19, 0.34], 0, {
    look: 'loft',
    kit: 'loft/clip-lamp',
    elevation: CRATE.height,
  }),
  piece('yours-wardrobe', 'wardrobe', [5.02, NORTH + 0.27], [0.96, 0.5, 1.72], 0, {
    look: 'loft',
    solid: true,
    verbs: ['open', 'close'],
    interactAt: { x: 5.02, z: NORTH + 0.95, facing: 180 },
  }),
  piece(
    'yours-door',
    'door',
    [LEAF.width / 2 + 2.15, NORTH + 0.03],
    [LEAF.width, 0.045, LEAF.height],
    0,
    {
      look: 'loft',
      kit: 'loft/your-door',
    },
  ),
  asBox('yours-box', HIS, [HELD.x, HELD.z], -7, 'loft/moved-box'),
  asBox('yours-socks', SOCKS, [HELD.x + 0.01, HELD.z - 0.02], 9, 'loft/moved-box', HIS.size[1]),
  asBox('yours-plain', PLAIN, [2.3, NORTH + 0.3], 14, 'loft/moved-box'),
  piece('yours-plant', 'plant', [2.3, NORTH + 0.3], [0.26, 0.26, 0.4], 0, {
    look: 'loft',
    kit: 'loft/hall-plant',
    elevation: PLAIN.size[1],
  }),

  piece(
    'yours-desk',
    'desk',
    [WEST + DESK.depth / 2 + 0.02, DESK.z],
    [DESK.width, DESK.depth, LOFT_CUT.table],
    90,
    {
      look: 'loft',
      solid: true,
      verbs: ['use'],
      interactAt: { x: 1.12, z: DESK.z - 0.12, facing: 270 },
    },
  ),
  piece('yours-chair', 'chair', [1.02, DESK.z + 0.82], [0.4, 0.4, 0.62], 205, {
    look: 'loft',
    kit: 'loft/chair-school',
    solid: true,
  }),

  /* The near floor: what he was in the middle of. */
  piece('yours-mat', 'rug', [2.85, 14.75], [1.75, 1.2, 0.01], 94, {
    look: 'loft',
    kit: 'loft/mat',
  }),
  piece('yours-case', 'basket', [CASE.x, CASE.z], [0.78, 0.56, 0.5], 38, {
    look: 'loft',
    kit: 'loft/suitcase',
  }),
  piece('yours-open-box', 'basket', [3.75, 15.35], [0.5, 0.42, 0.36], -28, {
    look: 'loft',
    kit: 'loft/open-box',
  }),
  /* The other wardrobe door, which goes on somehow. */
  piece('yours-panel', 'basket', [4.55, 15.85], [0.48, 1.3, 0.03], -38, {
    look: 'loft',
    kit: 'loft/flat-pack',
  }),
  piece('yours-tins', 'basket', [2.0, 13.85], [0.6, 0.34, 0.2], 24, {
    look: 'loft',
    kit: 'loft/paint-tins',
  }),
  piece('yours-lights', 'bunting', [WEST + 0.02, WINDOW.z], [WINDOW.width, 0.05, 0.4], 90, {
    look: 'loft',
    kit: 'loft/string-lights',
    elevation: WINDOW.sill + WINDOW.height - 0.12,
  }),
  piece('yours-sheet', 'curtains', [WEST + 0.09, WINDOW.z - 0.98], [0.8, 0.1, 2.3], 90, {
    look: 'loft',
    kit: 'loft/pinned-sheet',
    elevation: 0.72,
  }),
  piece('yours-pendant', 'pendant-lamp', [2.2, 14.6], [0.46, 0.46, 1.1], 0, {
    look: 'loft',
    kit: 'loft/colander-lamp',
    elevation: 2.1,
  }),
];

/** On his clean things, before he had them out of the case. */
export const YOUR_CAT = { at: [CASE.x, 0.2, CASE.z], facing: 1.05 } as const;

/** The west light falls across the bed, so the key comes from there in here. */
export const YOUR_LIGHT = {
  at: [2.8, 15.3],
  across: 5,
  below: 4.6,
  above: 5.4,
  from: [-8.2, 5.4, -1.9],
} as const;

export const YOURS_LAMPS: readonly RoomLamp[] = [
  {
    id: 'colander',
    room: YOURS,
    at: [2.2, 2, 14.6],
    colour: '#ffcb88',
    evening: 6.2,
    day: 0.4,
    reach: 5,
  },
  {
    id: 'bedside',
    room: YOURS,
    at: [1.8, 0.78, 13.05],
    colour: '#ffb866',
    evening: 5,
    day: 0.2,
    reach: 2.8,
  },
  {
    id: 'string',
    room: YOURS,
    at: [0.55, 2.4, 14],
    colour: '#ffc27c',
    evening: 2.4,
    day: 0,
    reach: 3.2,
  },
  /* The daylight that has been round the room once. */
  {
    id: 'window',
    room: YOURS,
    at: [1, 1.8, 14.8],
    colour: '#ffe2bd',
    evening: 0,
    day: 2.4,
    reach: 4.6,
  },
  /* The gallery's light, through the door behind the lens. */
  {
    id: 'near',
    room: YOURS,
    at: [4.7, 2.3, 16.3],
    colour: '#ffe4bd',
    evening: 9,
    day: 2.6,
    reach: 5.4,
  },
];

export const YOURS_GLOWS: readonly GlowPatch[] = [
  {
    room: YOURS,
    at: [1.82, 0.95, NORTH],
    size: [0.62, 0.72],
    faces: 'south',
    colour: '#ffb866',
    strength: 0.4,
    day: 0.05,
  },
  ...[-1.1, -0.36, 0.38, 1.12].map((dz): GlowPatch => ({
    room: YOURS,
    at: [WEST, 2.86, WINDOW.z + dz],
    size: [0.4, 0.24],
    faces: 'east',
    colour: '#ffc074',
    strength: 0.26,
    day: 0.02,
  })),
  {
    room: YOURS,
    at: [2.2, 0.03, 14.6],
    size: [1.4, 1.2],
    faces: 'up',
    colour: '#ffca86',
    strength: 0.12,
    day: 0,
  },
  {
    room: YOURS,
    at: [2.2, 3.18, 14.6],
    size: [0.6, 0.6],
    faces: 'down',
    colour: '#ffca86',
    strength: 0.16,
    day: 0.02,
  },
];
