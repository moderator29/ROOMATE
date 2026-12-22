/**
 * Loft 3B: the home, rebuilt (`docs/design/LOFT-3B-PLAN.md`).
 *
 * A converted warehouse floor, 26 by 18 metres under a 3.2 m ceiling, for
 * the player and four roommates: an open living room and kitchen on the
 * north side, a wide gallery through the middle, five bedrooms and the
 * bathroom on the south. North is z = 0. The camera rests to the south-east
 * of him looking north-west, so each room's best walls are its north and
 * west ones.
 *
 * Built so far: the shell of every room, and the living room's furniture.
 * The old flat (`FLAT_3B`) stays the home in play until this one is whole;
 * `HOME_FLAG` is the switch.
 *
 * Everything a body touches is cut to a raccoon (`LOFT_CUT`): heights and
 * depths, never lengths.
 */

import type {
  InteriorDef,
  InteriorObjectDef,
  InteriorRoomDef,
  WallDef,
} from '../apartment/types.js';
import type { HomeShell } from '../interior/shell.js';

/** Which home the front door opens on. `flat` until the loft is furnished and passed. */
export const HOME_FLAG = { query: 'home', loft: 'loft-3b', live: 'flat' } as const;

/**
 * The raccoon cut, in metres. The figures are lane bodies' (`REST.seat.cut`
 * and `REST.cutFor` on `d21-bodies`, measured on all twenty models); when
 * that branch lands this record is replaced by an import of it.
 */
export const LOFT_CUT = {
  seat: 0.3,
  seatDepth: 0.35,
  perSitter: 0.75,
  armrest: 0.44,
  sofaBack: 0.68,
  coffeeTable: 0.27,
  sideTable: 0.42,
  pouf: 0.28,
} as const;

const W = 26;
const D = 18;
/** Where the day rooms end and the gallery begins, and the gallery's far side: 2.6 m between. */
const DAY = 9;
const PRIVATE = 11.6;
const OUTER = 0.3;
const INNER = 0.16;

const ROOMS: readonly InteriorRoomDef[] = [
  {
    id: 'loft-living',
    name: 'Living room',
    x: [0, 10],
    z: [0, DAY],
    floor: 'board',
    walls: 'old-brick',
  },
  {
    id: 'loft-kitchen',
    name: 'Kitchen',
    x: [10, 19],
    z: [0, DAY],
    floor: 'tile',
    surface: 'terrazzo',
    warmth: 'cool',
  },
  {
    id: 'loft-study',
    name: 'Study',
    x: [19, 22.5],
    z: [0, 4.2],
    floor: 'board',
    surface: 'walnut',
  },
  {
    id: 'loft-utility',
    name: 'Utility',
    x: [19, 22.5],
    z: [4.2, DAY],
    floor: 'tile',
    warmth: 'cool',
  },
  { id: 'loft-terrace', name: 'Terrace', x: [22.5, W], z: [0, DAY], floor: 'board' },
  {
    id: 'loft-hall',
    name: 'Hall',
    x: [0, 4],
    z: [DAY, 13.5],
    floor: 'tile',
    walls: 'forest-paint',
  },
  { id: 'loft-store', name: 'Store', x: [0, 4], z: [13.5, D], floor: 'tile', surface: 'concrete' },
  { id: 'loft-gallery', name: 'Gallery', x: [4, W], z: [DAY, PRIVATE], floor: 'board' },
  {
    id: 'loft-boss',
    name: 'The Boss’s room',
    x: [4, 8.2],
    z: [PRIVATE, D],
    floor: 'board',
    surface: 'walnut',
  },
  {
    id: 'loft-billpayer',
    name: 'Bill-Payer’s room',
    x: [8.2, 11.8],
    z: [PRIVATE, D],
    floor: 'board',
  },
  {
    id: 'loft-bathroom',
    name: 'Bathroom',
    x: [11.8, 15.2],
    z: [PRIVATE, D],
    floor: 'tile',
    warmth: 'cool',
  },
  { id: 'loft-yours', name: 'Your room', x: [15.2, 19.2], z: [PRIVATE, D], floor: 'board' },
  {
    id: 'loft-freeloader',
    name: 'Freeloader’s room',
    x: [19.2, 22.4],
    z: [PRIVATE, D],
    floor: 'board',
  },
  { id: 'loft-bosslady', name: 'Boss Lady’s room', x: [22.4, W], z: [PRIVATE, D], floor: 'board' },
];

const outer = (
  id: string,
  from: readonly [number, number],
  to: readonly [number, number],
): WallDef => ({
  id: `loft-${id}`,
  from,
  to,
  kind: 'exterior',
  thickness: OUTER,
});

const inner = (
  id: string,
  from: readonly [number, number],
  to: readonly [number, number],
  openings: WallDef['openings'] = [],
): WallDef => ({ id: `loft-${id}`, from, to, kind: 'partition', thickness: INNER, openings });

/** A door leaf to a private room, and a wide way with none between day rooms. */
const door = (at: number) => ({ at, width: 1.1 });
const way = (at: number, width: number, head = 2.6) => ({ at, width, head, doorless: true });

const WALLS: readonly WallDef[] = [
  outer('north', [0, 0], [22.5, 0]),
  outer('west', [0, 0], [0, D]),
  outer('south', [0, D], [W, D]),
  outer('east', [W, PRIVATE], [W, D]),
  /* The terrace: a parapet, and the home's own wall behind it. */
  { id: 'loft-parapet-north', from: [22.5, 0], to: [W, 0], kind: 'low', thickness: 0.2 },
  { id: 'loft-parapet-east', from: [W, 0], to: [W, DAY], kind: 'low', thickness: 0.2 },
  outer('gallery-east', [W, DAY], [W, PRIVATE]),
  /* The line of a wall long gone: a stub each side and a beam over it. */
  inner('living-kitchen', [10, 0], [10, DAY], [way(4.5, 8.2, 2.85)]),
  inner('kitchen-east', [19, 0], [19, DAY], [door(2.4), door(6.6)]),
  inner('study-utility', [19, 4.2], [22.5, 4.2]),
  inner('terrace-west', [22.5, 0], [22.5, DAY], [door(2.2), door(7)]),
  inner('day-south', [0, DAY], [W, DAY], [way(2, 1.5), way(7, 2.4), way(14.5, 2)]),
  inner('hall-gallery', [4, DAY], [4, D], [way(1.3, 1.6)]),
  inner('hall-store', [0, 13.5], [4, 13.5], [door(2)]),
  inner(
    'private',
    [4, PRIVATE],
    [W, PRIVATE],
    [door(2.1), door(6), door(9.5), door(13.2), door(16.8), door(20.2)],
  ),
  ...[8.2, 11.8, 15.2, 19.2, 22.4].map((x) =>
    inner(`private-${x.toFixed(1)}`, [x, PRIVATE], [x, D]),
  ),
];

/** The tall steel window: a low sill, the head just under the beams. */
const WINDOW = { sill: 0.3, height: 2.55, depth: 0.16 } as const;

const northWindow = (id: string, room: string, x: number, width: number): InteriorObjectDef => ({
  id,
  kind: 'glazing',
  look: 'loft',
  room,
  x,
  z: 0,
  width,
  depth: WINDOW.depth,
  height: WINDOW.height,
  elevation: WINDOW.sill,
  rotation: 0,
  solid: false,
});

const southWindow = (id: string, room: string, x: number, width: number): InteriorObjectDef => ({
  ...northWindow(id, room, x, width),
  z: D,
  rotation: 180,
});

const LIVING = 'loft-living';

/** A piece of the living room on one line: what, where, how big, which way. */
const piece = (
  id: string,
  kind: InteriorObjectDef['kind'],
  at: readonly [number, number],
  size: readonly [number, number, number],
  rotation = 0,
  more: Partial<InteriorObjectDef> = {},
): InteriorObjectDef => ({
  id: `loft-${id}`,
  kind,
  room: LIVING,
  x: at[0],
  z: at[1],
  width: size[0],
  depth: size[1],
  height: size[2],
  rotation,
  solid: false,
  ...more,
});

const SOFA = { x: 1.72, z: 2.5, width: 2.75, depth: 0.86 } as const;
/** The middle of a seat, forward of the sofa's own middle: the back takes the rest. */
const SEAT_X = SOFA.x + 0.14;

/**
 * The living room: the big warm room everyone ends up in.
 *
 * A wall of books on the west, floor to ceiling, one bay each: the Boss's
 * trophies, Bill-Payer's box files, Boss Lady's ornaments, the Freeloader's
 * things in heaps. The sofa floats in front of it with its back to the
 * books, looking across the rug to the fire on the brick wall, and the
 * Boss's own portrait hangs over the fire because he hung it there.
 */
const LIVING_ROOM: readonly InteriorObjectDef[] = [
  northWindow('loft-window-a', LIVING, 1.5, 1.9),
  northWindow('loft-window-b', LIVING, 6, 2.4),
  northWindow('loft-window-c', LIVING, 8.7, 1.8),
  piece('library', 'bookcase', [0.33, 2.55], [4.6, 0.36, 2.86], 90, { look: 'loft', solid: true }),
  piece('curtain-a', 'curtains', [1.5, 0.27], [2.85, 0.14, 2.86], 0, { look: 'loft' }),
  piece('curtain-b', 'curtains', [6, 0.27], [3.35, 0.14, 2.86], 0, { look: 'loft' }),
  piece('fire', 'fireplace', [3.6, 0.36], [1.75, 0.42, 3.2], 0, { look: 'loft', solid: true }),
  piece('rug', 'rug', [4.25, 4.08], [6.25, 5, 0.02], 90, { look: 'loft' }),
  piece('sofa', 'sofa', [SOFA.x, SOFA.z], [SOFA.width, SOFA.depth, LOFT_CUT.sofaBack], 90, {
    look: 'loft',
    solid: true,
    verbs: ['use'],
    interactAt: { x: SOFA.x + 0.85, z: SOFA.z, facing: 270 },
    restAt: [
      { x: SEAT_X, z: SOFA.z + 0.78, surfaceY: LOFT_CUT.seat, facing: 90, pose: 'sit' },
      { x: SEAT_X, z: SOFA.z, surfaceY: LOFT_CUT.seat, facing: 90, pose: 'sit' },
      { x: SEAT_X, z: SOFA.z - 0.78, surfaceY: LOFT_CUT.seat, facing: 90, pose: 'sit' },
    ],
  }),
  piece('coffee-table', 'coffee-table', [3.1, 2.45], [0.72, 1.3, LOFT_CUT.coffeeTable], 0, {
    look: 'loft',
    solid: true,
  }),
  piece('side-table', 'side-table', [1.62, 4.2], [0.46, 0.46, LOFT_CUT.sideTable], 0, {
    look: 'loft',
    solid: true,
  }),
  piece('lamp', 'table-lamp', [1.62, 4.2], [0.36, 0.36, 0.52], 0, {
    look: 'loft',
    elevation: LOFT_CUT.sideTable,
  }),
  piece('chair', 'armchair', [4.62, 1.85], [0.8, 0.74, 0.76], 285, {
    kit: 'loft/lounge-chair',
    restAt: [{ x: 4.58, z: 1.86, surfaceY: LOFT_CUT.seat, facing: 285, pose: 'sit' }],
  }),
  piece('pouf', 'pouf', [5.45, 3.15], [0.6, 0.6, LOFT_CUT.pouf], 0, { look: 'loft', solid: true }),
  piece('log-basket', 'basket', [2.42, 0.52], [0.4, 0.34, 0.4], 0, { look: 'loft' }),
  piece('palm', 'plant', [4.78, 0.6], [0.8, 0.8, 1.5], 0, { kit: 'kit/living/plant-monstera' }),
  piece('floor-lamp', 'lamp', [0.98, 0.62], [0.42, 0.42, 1.52], 0),
  piece('pendant', 'pendant-lamp', [3.1, 2.45], [0.72, 0.72, 0.95], 0, {
    kit: 'kit/luxe/pendant-rattan-dome',
    elevation: 2.25,
  }),
  piece('records', 'basket', [4.35, 4.72], [0.62, 0.4, 0.3], 24, { kit: 'kit/living/vinyl-crate' }),
  piece('controllers', 'laptop', [3.12, 2.02], [0.3, 0.22, 0.05], 20, {
    kit: 'kit/living/console-controllers',
    elevation: LOFT_CUT.coffeeTable,
  }),
  piece('slippers', 'slippers', [2.62, 3.72], [0.26, 0.28, 0.09], 62, {
    kit: 'kit/living/slippers-pair',
  }),
  piece('snacks', 'bowl', [3.16, 2.72], [0.26, 0.26, 0.13], 0, {
    kit: 'kit/living/snack-bowl',
    elevation: LOFT_CUT.coffeeTable,
  }),
  piece('mug', 'mug', [2.92, 2.42], [0.1, 0.08, 0.1], 40, { elevation: LOFT_CUT.coffeeTable }),
  piece('mug-late', 'mug', [5.36, 3.2], [0.1, 0.08, 0.1], 140, { elevation: LOFT_CUT.pouf }),
  piece('ukulele', 'books', [2.95, 0.62], [0.2, 0.12, 0.62], 10, { kit: 'loft/ukulele' }),
  piece('ceiling-light', 'ceiling-light', [6.9, 5.7], [0.4, 0.4, 0.05], 0, { elevation: 3.15 }),
];

/** The rest of the home is a shell: its windows, and nothing on the floor yet. */
const SHELL_WINDOWS: readonly InteriorObjectDef[] = [
  northWindow('loft-window-kitchen-a', 'loft-kitchen', 12.4, 2.4),
  northWindow('loft-window-kitchen-b', 'loft-kitchen', 16.4, 2.4),
  northWindow('loft-window-study', 'loft-study', 20.75, 1.6),
  southWindow('loft-window-boss', 'loft-boss', 6.1, 2),
  southWindow('loft-window-billpayer', 'loft-billpayer', 10, 1.8),
  southWindow('loft-window-bathroom', 'loft-bathroom', 13.5, 1.2),
  southWindow('loft-window-yours', 'loft-yours', 17.2, 2),
  southWindow('loft-window-freeloader', 'loft-freeloader', 20.8, 1.4),
  southWindow('loft-window-bosslady', 'loft-bosslady', 24.2, 1.8),
];

const SHELL: HomeShell = {
  ceiling: 3.2,
  ceilingColour: '#f4ead8',
  beams: { pitch: 1.65, width: 0.17, depth: 0.22, colour: '#7a5638' },
  light: {
    day: {
      fill: 0.95,
      key: { colour: '#ffe2b8', intensity: 7, from: [2.6, 4.6, -8.4] },
    },
    evening: {
      fill: 0.1,
      key: { colour: '#7f9be0', intensity: 0.7, from: [2.6, 6.4, -8] },
    },
    lamps: [
      {
        id: 'fire',
        room: LIVING,
        at: [3.6, 0.5, 0.95],
        colour: '#ff9a4a',
        evening: 4.6,
        day: 1.2,
        reach: 5.5,
        flicker: 0.12,
      },
      {
        id: 'side',
        room: LIVING,
        at: [1.62, 1.02, 4.2],
        colour: '#ffca86',
        evening: 3.8,
        day: 0.5,
        reach: 5,
      },
      {
        id: 'floor',
        room: LIVING,
        at: [1.0, 1.45, 0.78],
        colour: '#ffcf90',
        evening: 3.4,
        day: 0.4,
        reach: 5,
      },
      {
        id: 'pendant',
        room: LIVING,
        at: [3.1, 2.15, 2.45],
        colour: '#ffd9a0',
        evening: 6.8,
        day: 0.6,
        reach: 6.5,
      },
      {
        id: 'ceiling',
        room: LIVING,
        at: [6.9, 2.95, 5.7],
        colour: '#ffdcae',
        evening: 2.6,
        day: 0,
        reach: 7,
      },
    ],
    glows: [
      /* The strip lights under the library's shelves. */
      ...[0.92, 1.38, 1.84, 2.3].map((y) => ({
        room: LIVING,
        at: [0.5, y - 0.05, 2.55] as const,
        size: [2.5, 0.2] as const,
        faces: 'east' as const,
        colour: '#ffb765',
        strength: 0.5,
      })),
      {
        room: LIVING,
        at: [3.6, 0.03, 1.2],
        size: [1.1, 0.75],
        faces: 'up',
        colour: '#ff8a3c',
        strength: 0.35,
      },
      /* Daylight thrown up off the boards onto the ceiling. */
      {
        room: LIVING,
        at: [4.6, 3.19, 3.6],
        size: [5.4, 4.4],
        faces: 'down',
        colour: '#ffe9c8',
        strength: 0.03,
        day: 0.3,
      },
      {
        room: LIVING,
        at: [3.1, 3.18, 2.45],
        size: [1.2, 1.2],
        faces: 'down',
        colour: '#ffcf96',
        strength: 0.2,
      },
    ],
  },
};

export const LOFT_3B: InteriorDef = {
  id: 'loft-3b',
  name: 'Loft 3B',
  style: 'modern-home',
  shell: SHELL,
  width: W,
  depth: D,
  cellSize: 0.25,
  rooms: ROOMS,
  walls: WALLS,
  objects: [...LIVING_ROOM, ...SHELL_WINDOWS],
  spawnPoints: [
    { x: 4.2, z: 3.8 },
    { x: 5.2, z: 4.6 },
    { x: 2.9, z: 3.9 },
    { x: 6.2, z: 3.4 },
  ],
};
