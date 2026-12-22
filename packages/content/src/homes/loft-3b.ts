/**
 * Loft 3B: the home, rebuilt (`docs/design/LOFT-3B-PLAN.md`).
 *
 * A converted warehouse floor, 26 by 18 metres under a 3.2 m ceiling, for
 * the player and four roommates: an open living room and kitchen on the
 * north side, a wide gallery through the middle, four bedrooms, the store and
 * the bathroom on the south, and the player's own room on the outside corner
 * beside the front door. North is z = 0. The camera rests to the south-east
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
import { KITCHEN_GLOWS, KITCHEN_LAMPS, KITCHEN_SILL, LOFT_KITCHEN } from './loftKitchen.js';
import { LOFT_CUT, pieceIn } from './loftPiece.js';
import {
  LOFT_YOURS,
  YOUR_CAT,
  YOUR_DOOR,
  YOUR_LIGHT,
  YOURS_GLOWS,
  YOURS_LAMPS,
} from './loftYours.js';

export { LOFT_CUT } from './loftPiece.js';
export { YOUR_NAME } from './loftYours.js';

/**
 * Who the front door opens on the loft for:
 * - `flat`: nobody, the old flat stays the home for everyone;
 * - `alone`: players on their own. A shared flat keeps the old one, because
 *   the server cannot hold the loft yet and it must never open half working;
 * - `everyone`: once the server serves `loft-3b` too.
 */
export type HomeLive = 'flat' | 'alone' | 'everyone';

export const HOME_FLAG: {
  readonly query: string;
  readonly loft: string;
  readonly live: HomeLive;
} = { query: 'home', loft: 'loft-3b', live: 'flat' };

/** Whether this player's home is the loft: `shared` is a flat with other people in it. */
export const loftIsHome = (shared: boolean, live: HomeLive = HOME_FLAG.live): boolean =>
  live === 'everyone' || (live === 'alone' && !shared);

/**
 * What a frame of the home may cost, everything counted: every raccoon, the
 * cat, shadows and the picture's finish. `tools/world/shoot-home.ts` holds a
 * still to them. They are guesses until a real phone runs the room.
 */
export const HOME_BUDGET = {
  upright: { draws: 111, triangles: 150_000 },
  sideways: { draws: 130, triangles: 200_000 },
  /** Tablets, both ways, and desktops. */
  wide: { draws: 150, triangles: 300_000 },
} as const;

const W = 26;
const D = 18;
/** Where the day rooms end and the gallery begins, and the gallery's far side: 2.6 m between. */
const DAY = 9;
const PRIVATE = 11.6;
/** The hall and your room, along the outside wall: how far in they reach, and where one ends and the other begins. */
const WEST = 5.6;
const FRONT = 12.6;
/** The living room goes up through the floor above: the mill's own height, gallery and all. */
const LIVING_HEIGHT = 5.2;
const OUTER = 0.3;
const INNER = 0.16;

const ROOMS: readonly InteriorRoomDef[] = [
  {
    id: 'loft-living',
    name: 'Living room',
    x: [0, 10],
    z: [0, DAY],
    floor: 'board',
    surface: 'oak-wide',
    walls: 'old-brick',
    ceiling: LIVING_HEIGHT,
  },
  {
    id: 'loft-kitchen',
    name: 'Kitchen',
    x: [10, 19],
    z: [0, DAY],
    floor: 'tile',
    surface: 'checks',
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
  {
    id: 'loft-terrace',
    name: 'Terrace',
    x: [22.5, W],
    z: [0, DAY],
    floor: 'board',
    surface: 'oak-wide',
  },
  {
    id: 'loft-hall',
    name: 'Hall',
    x: [0, WEST],
    z: [DAY, FRONT],
    floor: 'tile',
    walls: 'forest-paint',
  },
  /* Just inside the front door, on the outside corner: the one private room the lens can show a window in. */
  {
    id: 'loft-yours',
    name: 'Your room',
    x: [0, WEST],
    z: [FRONT, D],
    floor: 'board',
    surface: 'walnut',
  },
  {
    id: 'loft-gallery',
    name: 'Gallery',
    x: [WEST, W],
    z: [DAY, PRIVATE],
    floor: 'board',
    surface: 'oak-wide',
  },
  {
    id: 'loft-store',
    name: 'Store',
    x: [WEST, 8.2],
    z: [PRIVATE, D],
    floor: 'tile',
    surface: 'concrete',
  },
  {
    id: 'loft-billpayer',
    name: 'Bill-Payer’s room',
    x: [8.2, 11.8],
    z: [PRIVATE, D],
    floor: 'board',
    surface: 'oak-wide',
  },
  {
    id: 'loft-bathroom',
    name: 'Bathroom',
    x: [11.8, 15.2],
    z: [PRIVATE, D],
    floor: 'tile',
    warmth: 'cool',
  },
  {
    id: 'loft-boss',
    name: 'The Boss’s room',
    x: [15.2, 19.2],
    z: [PRIVATE, D],
    floor: 'board',
    surface: 'walnut',
  },
  {
    id: 'loft-freeloader',
    name: 'Freeloader’s room',
    x: [19.2, 22.4],
    z: [PRIVATE, D],
    floor: 'board',
    surface: 'oak-wide',
  },
  {
    id: 'loft-bosslady',
    name: 'Boss Lady’s room',
    x: [22.4, W],
    z: [PRIVATE, D],
    floor: 'board',
    surface: 'oak-wide',
  },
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
  inner('hall-gallery', [WEST, DAY], [WEST, D], [way(1.3, 1.6)]),
  inner(
    'hall-yours',
    [0, FRONT],
    [WEST, FRONT],
    [way(YOUR_DOOR.x, YOUR_DOOR.width, YOUR_DOOR.head)],
  ),
  inner(
    'private',
    [WEST, PRIVATE],
    [W, PRIVATE],
    [6.9, 10, 13.5, 17.2, 20.8, 24.2].map((x) => door(x - WEST)),
  ),
  ...[8.2, 11.8, 15.2, 19.2, 22.4].map((x) =>
    inner(`private-${x.toFixed(1)}`, [x, PRIVATE], [x, D]),
  ),
];

/** The tall steel window: a low sill, the head just under the beams. */
const WINDOW = { sill: 0.3, height: 2.55, depth: 0.16 } as const;

const northWindow = (
  id: string,
  room: string,
  x: number,
  width: number,
  height: number = WINDOW.height,
): InteriorObjectDef => ({
  id,
  kind: 'glazing',
  look: 'loft',
  room,
  x,
  z: 0,
  width,
  depth: WINDOW.depth,
  height,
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

const piece = pieceIn(LIVING);

const SOFA = { x: 5.35, z: 2.75, width: 2.75, depth: 0.86 } as const;
/** The middle of a seat, forward of the sofa's own middle: the back takes the rest. */
const SEAT_Z = SOFA.z + 0.2;
/** The club chair in front, seen from behind on the way in. */
/* Off to one side of him as the camera sees it: on the line to the lens the game clears it away. */
const CLUB = { x: 6.78, z: 7.2 } as const;
/** The low table beside it, with last night's supper still out. */
const SUPPER = { x: 8.2, z: 6.22 } as const;
/** The long table under the right-hand windows, a puzzle on it since the weekend. */
const TABLE = { x: 8.25, z: 1.72, width: 2.3, depth: 0.82, height: LOFT_CUT.table } as const;
/** The games corner: everything on the west wall under the clock shares this middle. */
const GAMES = { z: 7.5, cabinet: 0.62 } as const;
/** How high the tall windows run: nearly to the beams. */
const TALL = 4.3;
/** The gallery over the library: its deck, and what stands on it. */
const GALLERY = { deck: 2.74, depth: 1.3, length: 5.9 } as const;

/**
 * The living room: the big warm room everyone ends up in, two storeys high.
 *
 * The far end is the show: books floor to ceiling on the west with a gallery
 * halfway up them, tall windows on the street to the north, and the fire
 * between, with the Boss's own portrait over it because he hung it there.
 * Three places in the one room: the sofa round that fire, with a reading
 * chair under the gallery; a long table by the right-hand windows with a
 * puzzle on it and no two chairs alike; and a games corner under the mill
 * clock, with the big screen, the records and two bean bags. Nearest the
 * door is the club chair, with supper beside it and what people have left
 * round it: a cushion with the controller on, a pizza box, the cat's bed.
 *
 * The rug keeps clear of the walls so the boards show all round.
 */
const LIVING_ROOM: readonly InteriorObjectDef[] = [
  northWindow('loft-window-a', LIVING, 1.45, 1.9, TALL),
  northWindow('loft-window-b', LIVING, 5.95, 2.5, TALL),
  northWindow('loft-window-c', LIVING, 8.65, 1.9, TALL),
  piece('library', 'bookcase', [0.33, 2.62], [4.8, 0.36, 2.52], 90, { look: 'loft', solid: true }),
  piece(
    'gallery',
    'rail',
    [0.15 + GALLERY.depth / 2, 0.15 + GALLERY.length / 2],
    [GALLERY.length, GALLERY.depth, 1],
    90,
    {
      look: 'loft',
      elevation: GALLERY.deck,
    },
  ),
  piece('library-upper', 'bookcase', [0.33, 2.62], [4.8, 0.36, 2.2], 90, {
    look: 'loft',
    elevation: GALLERY.deck,
  }),
  piece('curtain-a', 'curtains', [1.45, 0.27], [2.7, 0.14, 4.72], 0, { look: 'loft' }),
  piece('curtain-b', 'curtains', [5.95, 0.27], [3.3, 0.14, 4.72], 0, { look: 'loft' }),
  piece('fire', 'fireplace', [3.5, 0.38], [1.9, 0.46, LIVING_HEIGHT], 0, {
    look: 'loft',
    solid: true,
  }),
  piece('rug', 'rug', [5.4, 3.72], [4.2, 2.9, 0.02], 0, { look: 'loft' }),
  piece('mat', 'rug', [7.95, 6.78], [2.9, 2.2, 0.01], 0, { look: 'loft', kit: 'loft/mat' }),
  piece('sofa', 'sofa', [SOFA.x, SOFA.z], [SOFA.width, SOFA.depth, LOFT_CUT.sofaBack], 0, {
    look: 'loft',
    solid: true,
    verbs: ['use'],
    interactAt: { x: SOFA.x, z: SOFA.z + 0.78, facing: 180 },
    restAt: [
      { x: SOFA.x + 0.78, z: SEAT_Z, surfaceY: LOFT_CUT.seat, facing: 0, pose: 'sit' },
      { x: SOFA.x, z: SEAT_Z, surfaceY: LOFT_CUT.seat, facing: 0, pose: 'sit' },
      { x: SOFA.x - 0.78, z: SEAT_Z, surfaceY: LOFT_CUT.seat, facing: 0, pose: 'sit' },
    ],
  }),
  piece('coffee-table', 'coffee-table', [5.75, 4.22], [0.72, 1.3, LOFT_CUT.coffeeTable], 90, {
    look: 'loft',
    solid: true,
  }),
  piece('snacks', 'bowl', [6.05, 4.25], [0.26, 0.26, 0.13], 0, {
    kit: 'kit/living/snack-bowl',
    elevation: LOFT_CUT.coffeeTable,
  }),
  piece('mug', 'mug', [5.72, 4.08], [0.1, 0.08, 0.1], 40, { elevation: LOFT_CUT.coffeeTable }),
  piece('reading-chair', 'armchair', [2.15, 4.35], [0.8, 0.74, 0.76], 60, {
    kit: 'loft/lounge-chair',
    restAt: [{ x: 2.18, z: 4.37, surfaceY: LOFT_CUT.seat, facing: 60, pose: 'sit' }],
  }),
  piece('floor-lamp', 'lamp', [1.72, 3.42], [0.42, 0.42, 1.52], 0),
  piece('log-basket', 'basket', [4.78, 0.6], [0.44, 0.38, 0.44], 0, { look: 'loft' }),
  piece('palm', 'plant', [9.55, 0.62], [0.72, 0.72, 1.5], 0, { kit: 'kit/living/plant-monstera' }),
  piece('pendant', 'pendant-lamp', [5.4, 3.6], [1.05, 1.05, 1.9], 0, {
    kit: 'kit/luxe/pendant-rattan-dome',
    elevation: LIVING_HEIGHT - 1.9,
  }),
  piece('ukulele', 'books', [2.42, 0.66], [0.2, 0.12, 0.62], 10, { kit: 'loft/ukulele' }),
  /* The near seat, its back to the door, and supper beside it. */
  piece('club-chair', 'armchair', [CLUB.x, CLUB.z], [0.96, 0.86, 0.74], 180, {
    look: 'loft',
    solid: true,
    verbs: ['use'],
    interactAt: { x: CLUB.x, z: CLUB.z - 0.78, facing: 0 },
    restAt: [{ x: CLUB.x, z: CLUB.z - 0.17, surfaceY: LOFT_CUT.seat, facing: 180, pose: 'sit' }],
  }),
  piece('supper-table', 'side-table', [SUPPER.x, SUPPER.z], [0.6, 0.6, LOFT_CUT.sideTable], 0, {
    look: 'loft',
    solid: true,
  }),
  piece('noodles', 'food-noodle-pail', [SUPPER.x - 0.15, SUPPER.z + 0.05], [0.12, 0.12, 0.13], 20, {
    elevation: LOFT_CUT.sideTable,
  }),
  piece(
    'noodles-too',
    'food-noodle-pail',
    [SUPPER.x - 0.02, SUPPER.z - 0.16],
    [0.12, 0.12, 0.13],
    65,
    {
      elevation: LOFT_CUT.sideTable,
    },
  ),
  piece('fizz', 'food-fizz-can', [SUPPER.x - 0.19, SUPPER.z - 0.13], [0.066, 0.066, 0.12], 0, {
    elevation: LOFT_CUT.sideTable,
  }),
  piece('trailer', 'plant', [SUPPER.x + 0.13, SUPPER.z + 0.08], [0.3, 0.3, 0.3], 0, {
    look: 'loft',
    elevation: LOFT_CUT.sideTable,
  }),
  /* What people left, in twos and threes, off the way from the doors to the sofa. */
  piece('slippers', 'slippers', [8.0, 7.62], [0.26, 0.28, 0.09], 205, {
    kit: 'kit/living/slippers-pair',
  }),
  piece('floor-seat', 'ottoman', [8.16, 6.98], [0.56, 0.56, 0.15], 12, {
    look: 'loft',
    kit: 'loft/floor-seat',
  }),
  piece('pizza', 'food-cold-pizza', [8.62, 7.3], [0.36, 0.36, 0.05], 152, {
    look: 'loft',
    kit: 'loft/pizza-box',
  }),
  piece('cat-bed', 'basket', [7.42, 5.12], [0.56, 0.56, 0.17], 0, {
    look: 'loft',
    kit: 'loft/cat-bed',
  }),

  /* The long table by the windows. */
  piece('puzzle-table', 'table', [TABLE.x, TABLE.z], [TABLE.width, TABLE.depth, TABLE.height], 0, {
    look: 'loft',
    kit: 'loft/puzzle-table',
    solid: true,
  }),
  piece('table-lamp', 'table-lamp', [9.12, 1.56], [0.3, 0.3, 0.44], 0, {
    look: 'loft',
    elevation: TABLE.height,
  }),
  piece('chair-spindle', 'chair', [7.86, 2.44], [0.4, 0.4, 0.74], 172, {
    look: 'loft',
    kit: 'loft/chair-spindle',
    solid: true,
  }),
  piece('chair-school', 'chair', [8.84, 2.62], [0.38, 0.4, 0.68], 204, {
    look: 'loft',
    kit: 'loft/chair-school',
    solid: true,
  }),
  piece('chair-cafe', 'chair', [8.1, 0.98], [0.4, 0.4, 0.76], 0, {
    look: 'loft',
    kit: 'loft/chair-cafe',
    solid: true,
  }),
  piece('chair-stool', 'stool', [9.02, 0.98], [0.34, 0.34, 0.3], 0, {
    look: 'loft',
    kit: 'loft/chair-stool',
    solid: true,
  }),

  /* The games corner under the clock. */
  piece('games-mat', 'rug', [1.95, GAMES.z - 0.25], [2.3, 2.3, 0.01], 90, {
    look: 'loft',
    kit: 'loft/mat',
  }),
  piece('records', 'sideboard', [0.4, GAMES.z], [2.7, 0.42, GAMES.cabinet], 90, {
    look: 'loft',
    solid: true,
  }),
  piece('mill-clock', 'clock', [0.19, GAMES.z], [1.5, 0.07, 1.5], 90, {
    look: 'loft',
    elevation: 1.85,
  }),
  piece('big-screen', 'tv', [0.42, GAMES.z - 0.52], [1.62, 0.2, 0.98], 90, {
    look: 'loft',
    kit: 'loft/big-screen',
    elevation: GAMES.cabinet,
  }),
  piece('bean-bag-rust', 'beanbag', [2.02, 6.5], [0.82, 0.86, 0.6], 292, {
    look: 'loft',
    kit: 'loft/bean-bag-rust',
  }),
  piece('bean-bag-teal', 'beanbag', [1.72, 7.6], [0.86, 0.88, 0.58], 258, {
    look: 'loft',
    kit: 'loft/bean-bag-teal',
  }),
  piece('record-crate', 'basket', [1.02, 8.42], [0.36, 0.38, 0.32], 68, {
    look: 'loft',
    kit: 'loft/record-crate',
  }),
  /* Why nobody climbs up to the gallery, yet. */
  piece('ladder-note', 'sign', [0.79, 3.97], [0.26, 0.01, 0.325], 90, {
    look: 'loft',
    kit: 'loft/ladder-note',
    elevation: 1.1,
  }),
  piece('ceiling-light', 'ceiling-light', [9.5, 7.6], [0.4, 0.4, 0.05], 0, {
    elevation: LIVING_HEIGHT - 0.05,
  }),
];

/**
 * What is seen past the living room when the phone is held sideways: the
 * hall's green wall with everybody's coats, the mirror and a bicycle.
 */
const SEEN_BEYOND: readonly InteriorObjectDef[] = [
  piece('coats', 'coat-stand', [0.16, 9.72], [1.08, 0.24, 0.86], 90, {
    room: 'loft-hall',
    look: 'loft',
    kit: 'loft/coat-rail',
    elevation: 0.72,
  }),
  piece('hall-mirror', 'mirror', [0.165, 10.75], [0.62, 0.03, 0.78], 90, {
    room: 'loft-hall',
    look: 'loft',
    kit: 'loft/hall-mirror',
    elevation: 0.98,
  }),
  piece('hall-bike', 'bike-rack', [0.42, 10.95], [1.24, 0.3, 0.74], 90, {
    room: 'loft-hall',
    look: 'loft',
    kit: 'loft/hall-bike',
    solid: true,
  }),
  piece('gallery-runner', 'rug', [6.55, 10.3], [3.4, 1.04, 0.02], 0, {
    room: 'loft-gallery',
    look: 'loft',
    kit: 'loft/runner',
  }),
  piece('boots', 'slippers', [6.42, 9.42], [1.3, 0.3, 0.6], 180, {
    room: 'loft-gallery',
    look: 'loft',
    kit: 'loft/boot-row',
  }),
];

/** The rest of the home is a shell: its windows, and nothing on the floor yet. */
const SHELL_WINDOWS: readonly InteriorObjectDef[] = [
  { ...northWindow('loft-window-kitchen-a', 'loft-kitchen', 12.4, 2.4, 1.95), ...KITCHEN_SILL },
  { ...northWindow('loft-window-kitchen-b', 'loft-kitchen', 16.4, 2.4, 1.95), ...KITCHEN_SILL },
  northWindow('loft-window-study', 'loft-study', 20.75, 1.6),
  southWindow('loft-window-billpayer', 'loft-billpayer', 10, 1.8),
  southWindow('loft-window-bathroom', 'loft-bathroom', 13.5, 1.2),
  southWindow('loft-window-boss', 'loft-boss', 17.2, 2),
  southWindow('loft-window-freeloader', 'loft-freeloader', 20.8, 1.4),
  southWindow('loft-window-bosslady', 'loft-bosslady', 24.2, 1.8),
];

const SHELL: HomeShell = {
  ceiling: 3.2,
  ceilingColour: '#fbf3e4',
  stage: {
    colour: '#1d1815',
    rooms: ['loft-yours'],
    together: ['loft-living', 'loft-kitchen', 'loft-hall', 'loft-gallery'],
  },
  cat: { at: [7.4, 0, 5.7], facing: 0.4, naps: { 'loft-yours': YOUR_CAT } },
  beams: { pitch: 1.65, width: 0.17, depth: 0.22, colour: '#7a5638' },
  light: {
    /* From the kitchen the living room is in the picture too, so the key's shadow covers both. */
    covers: {
      'loft-kitchen': { at: [9.5, 4.5], across: 10.7, below: 4.9, above: 9.1 },
      'loft-yours': YOUR_LIGHT,
    },
    day: {
      fill: 1.15,
      reflection: 0.5,
      key: { colour: '#ffe3b6', intensity: 5.6, from: [-4, 5.5, -8] },
    },
    evening: {
      fill: 0.07,
      reflection: 0.1,
      key: { colour: '#7f9be0', intensity: 0.32, from: [-4, 6.4, -8] },
    },
    lamps: [
      {
        id: 'fire',
        room: LIVING,
        at: [3.5, 0.62, 1.05],
        colour: '#ff9440',
        evening: 7,
        day: 1.4,
        reach: 6,
        flicker: 0.14,
      },
      {
        id: 'pendant',
        room: LIVING,
        at: [5.4, 3.2, 3.6],
        colour: '#ffcf80',
        evening: 11,
        day: 0,
        reach: 6.2,
      },
      {
        id: 'reading',
        room: LIVING,
        at: [1.75, 1.42, 3.5],
        colour: '#ffca78',
        evening: 3.6,
        day: 0,
        reach: 4.6,
      },
      {
        id: 'gallery',
        room: LIVING,
        at: [1.5, 4.3, 2.4],
        colour: '#ffc56c',
        evening: 7,
        day: 0,
        reach: 5.5,
      },
      /* The kitchen's light, coming in through the wide way behind the lens. */
      {
        id: 'kitchen',
        room: LIVING,
        at: [8.9, 2.35, 5.6],
        colour: '#ffe4bd',
        evening: 13,
        day: 3.2,
        reach: 5.2,
      },
      ...KITCHEN_LAMPS,
      ...YOURS_LAMPS,
    ],
    glows: [
      ...KITCHEN_GLOWS,
      ...YOURS_GLOWS,
      /* The lamp on the puzzle table, on the table and on the boards under it. */
      {
        room: LIVING,
        at: [9.1, 0.56, 1.7],
        size: [0.9, 0.5],
        faces: 'up',
        colour: '#ffc67a',
        strength: 0.55,
        day: 0,
      },
      {
        room: LIVING,
        at: [8.7, 0.004, 2.1],
        size: [2, 1.5],
        faces: 'up',
        colour: '#ffbe70',
        strength: 0.2,
        day: 0,
      },
      /* The big screen, on the wall round it and the mat in front. */
      {
        room: LIVING,
        at: [0.17, 1.15, GAMES.z - 0.42],
        size: [1.5, 1],
        faces: 'east',
        colour: '#5f9fc0',
        strength: 0.4,
        day: 0.03,
      },
      {
        room: LIVING,
        at: [1.6, 0.014, GAMES.z - 0.35],
        size: [1.4, 1.3],
        faces: 'up',
        colour: '#5f9fc0',
        strength: 0.24,
        day: 0.02,
      },
      /* The hall's lamp on its green wall and its floor. */
      {
        room: 'loft-hall',
        at: [0.17, 1.5, 10.1],
        size: [1.8, 1.4],
        faces: 'east',
        colour: '#ffbf72',
        strength: 0.4,
        day: 0.1,
      },
      {
        room: 'loft-hall',
        at: [1.2, 0.004, 10.1],
        size: [1.6, 1.4],
        faces: 'up',
        colour: '#ffbf72',
        strength: 0.3,
        day: 0.05,
      },
      /* Strip lights under the library's shelves, below and above. */
      ...[1.0, 1.44, 1.88, 2.32, 3.4, 3.84, 4.28].map((y) => ({
        room: LIVING,
        at: [0.5, y - 0.06, 2.62] as const,
        size: [2.6, 0.11] as const,
        faces: 'east' as const,
        colour: '#ffb95e',
        strength: 0.07,
        day: 0,
      })),
      {
        room: LIVING,
        at: [5.4, 0.03, 3.9],
        size: [1.9, 1.7],
        faces: 'up',
        colour: '#ffcf8c',
        strength: 0.14,
        day: 0,
      },
      {
        room: LIVING,
        at: [1.9, 0.03, 3.7],
        size: [1.1, 1.1],
        faces: 'up',
        colour: '#ffc67a',
        strength: 0.22,
        day: 0,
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
  objects: [...LIVING_ROOM, ...LOFT_KITCHEN, ...LOFT_YOURS, ...SEEN_BEYOND, ...SHELL_WINDOWS],
  spawnPoints: [
    { x: 6.3, z: 5.7 },
    { x: 5.2, z: 5.9 },
    { x: 4.2, z: 5.8 },
    { x: 8.7, z: 4.4 },
    { x: 3.3, z: 5.9 },
  ],
};
