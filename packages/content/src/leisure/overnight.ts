/**
 * The Overnight, the city hotel, as data: the lobby, the ninth floor, room
 * 904 and the roof with its pool (`docs/design/LEISURE.md` §3).
 *
 * Laid out the way every interior in the game is: north and west walls full
 * height so the fixed south-east camera sees them behind the room, south and
 * east low so they cut to a lip. Every piece of furniture that stands on the
 * floor is solid (`apartment/footprint.ts`), every seat and lounger carries
 * the rest anchors the cast settles onto, and every door a player can use has
 * a place to stand.
 *
 * What the art is matching (CLAUDE.md §5):
 * - **`ref-tower-lobby-rooftop-pool.jpg`** for the lobby — cream stone, a
 *   long desk with brass, a sculpture on a plinth, tall windows — and for the
 *   roof as a park round a pool, not a pool on a roof.
 * - **`ref-rooftop-pool-amphitheatre.jpg`** for the roof's plan: loungers in
 *   rows by the water, a stepped timber deck people sit on facing it,
 *   planted beds along every edge, a pergola over the bar.
 * - **`ref-lake-resort-pool.jpg`** for the loungers, parasols and the towel
 *   cart at the water's edge.
 * Proportion and arrangement only; every object is ours, in the game's own
 * chunky low-poly kit.
 */

import { DOORWAY_M } from '../interior/ways.js';
import { frontWindows } from '../interior/frontWindows.js';
import type {
  InteriorDef,
  InteriorObjectDef,
  InteriorRoomDef,
  ObjectKind,
  RestAnchor,
  WallDef,
} from '../apartment/types.js';
import { cutToSize } from '../furniture/cutToSize.js';
import { OVERNIGHT_ROOF_FINISH, OVERNIGHT_WALL_FINISH } from './colours.js';

/** One object, with the fields every entry repeats filled in. */
interface Piece {
  readonly id: string;
  readonly kind: ObjectKind;
  readonly room: string;
  readonly x: number;
  readonly z: number;
  /** Width, depth and height in metres, before rotation. */
  readonly size: readonly [number, number, number];
  readonly rotation?: number;
  readonly elevation?: number;
  readonly solid?: boolean;
  readonly interactAt?: InteriorObjectDef['interactAt'];
  readonly restAt?: readonly RestAnchor[];
}

function piece(p: Piece): InteriorObjectDef {
  return {
    id: p.id,
    kind: p.kind,
    room: p.room,
    x: p.x,
    z: p.z,
    width: p.size[0],
    depth: p.size[1],
    height: p.size[2],
    rotation: p.rotation ?? 0,
    ...(p.elevation === undefined ? {} : { elevation: p.elevation }),
    solid: p.solid ?? false,
    ...(p.interactAt === undefined ? {} : { interactAt: p.interactAt }),
    ...(p.restAt === undefined ? {} : { restAt: p.restAt }),
  };
}

/** A room with its floor and warmth, from its two corners. */
function room(
  id: string,
  name: string,
  x: readonly [number, number],
  z: readonly [number, number],
  floor: 'board' | 'tile',
  warmth: 'warm' | 'cool' = 'warm',
): InteriorRoomDef {
  return { id, name, x, z, floor, warmth };
}

/* ---------------------------------------------------------------- shared */

/** A lift's footprint on its wall, the same car as Number 14's. */
const LIFT_SIZE = [1.7, 0.34, 2.3] as const;

/** Sill and window size for the hotel's tall windows. */
const SILL = 0.6;

/**
 * A lounger, and where a guest settles on it.
 *
 * The anchor is a seat at the middle of the cushion, facing the foot, not
 * a lie: the shared lie-down puts a raccoon upright on the mattress until
 * Lane 3's fix lands (it does so on the Mend's beds too), and the rule is
 * that nobody ever stands on furniture. When the lie-down is fixed, this is
 * the one line to change: `pose: 'lie'` at the head end.
 */
/** The cushion's top, as `KIND_POINTS.lounger` has it. */
const LOUNGER_SEAT_Y = 0.3;

function lounger(id: string, roomId: string, x: number, z: number, rotation: number): Piece {
  return {
    id,
    kind: 'lounger',
    room: roomId,
    x,
    z,
    size: [0.62, 1.6, 0.42],
    rotation,
    solid: true,
    restAt: [{ x, z, surfaceY: LOUNGER_SEAT_Y, facing: rotation, pose: 'sit' }],
  };
}

/**
 * A seat with one sitting anchor on top of it, facing the way it faces. The
 * piece is turned the same way, so the prop and the sitter agree.
 */
function seat(
  p: Omit<Piece, 'restAt' | 'rotation'> & { readonly seatY: number; readonly facing: number },
): Piece {
  return {
    ...p,
    rotation: p.facing,
    restAt: [{ x: p.x, z: p.z, surfaceY: p.seatY, facing: p.facing, pose: 'sit' }],
  };
}

/* ================================================================= LOBBY */

const LOBBY_W = 18;
const LOBBY_D = 13;
/** The lift lobby's stub wall, off the north wall. */
const LIFT_HALL_X = 12;
/** The street doors, centre of the opening in the south wall. */
export const OVERNIGHT_DOOR_AT = 7.2;

const LOBBY_WALLS: readonly WallDef[] = [
  { id: 'lobby-north', from: [0, 0], to: [LOBBY_W, 0], kind: 'exterior', thickness: 0.22 },
  { id: 'lobby-west', from: [0, 0], to: [0, LOBBY_D], kind: 'exterior', thickness: 0.22 },
  {
    id: 'lobby-south',
    from: [0, LOBBY_D],
    to: [LOBBY_W, LOBBY_D],
    kind: 'exterior',
    thickness: 0.22,
    openings: [{ at: OVERNIGHT_DOOR_AT, width: 2.6 }],
  },
  {
    id: 'lobby-east',
    from: [LOBBY_W, 0],
    to: [LOBBY_W, LOBBY_D],
    kind: 'exterior',
    thickness: 0.22,
  },
  {
    id: 'lobby-lift-stub',
    from: [LIFT_HALL_X, 0],
    to: [LIFT_HALL_X, 3.6],
    kind: 'exterior',
    thickness: 0.2,
  },
];

const LOBBY_ROOMS: readonly InteriorRoomDef[] = [
  { ...room('lobby-hall', 'Lobby', [0, LIFT_HALL_X], [0, LOBBY_D], 'tile'), surface: 'hotel-tile' },
  {
    ...room('lobby-lifts', 'Lifts', [LIFT_HALL_X, LOBBY_W], [0, 5.5], 'tile', 'cool'),
    surface: 'hotel-tile',
  },
  room('lobby-lounge', 'Lounge', [LIFT_HALL_X, LOBBY_W], [5.5, LOBBY_D], 'board'),
];

/** The object ids the rest of the game reaches for. */
export const OVERNIGHT_IDS = {
  desk: 'overnight-desk',
  streetDoor: 'overnight-door-street',
  luggageDoor: 'overnight-door-luggage',
  liftLobbyA: 'lift-overnight-g-a',
  liftLobbyB: 'lift-overnight-g-b',
  liftFloorA: 'lift-overnight-9-a',
  liftFloorB: 'lift-overnight-9-b',
  liftRoofA: 'lift-overnight-r-a',
  liftRoofB: 'lift-overnight-r-b',
  door904: 'overnight-door-904',
  roomDoor: 'overnight-904-door',
  bed: 'overnight-904-bed',
  bar: 'overnight-roof-bar',
  floorStair: 'overnight-door-fire-9',
  roofStair: 'overnight-door-fire-roof',
} as const;

const LOBBY_PIECES: readonly Piece[] = [
  /* --- Reception: the long desk, the mark behind it, the staff zone. --- */
  {
    id: OVERNIGHT_IDS.desk,
    kind: 'hotel-desk',
    room: 'lobby-hall',
    x: 3.6,
    z: 1.5,
    size: [6.6, 0.95, 1.05],
    solid: true,
    interactAt: { x: 4.6, z: 2.9, facing: 180 },
  },
  {
    id: 'overnight-emblem',
    kind: 'hotel-emblem',
    room: 'lobby-hall',
    x: 3.6,
    z: 0.13,
    size: [1.5, 0.06, 0.95],
    elevation: 1.35,
  },
  {
    id: 'overnight-encoder',
    kind: 'card-encoder',
    room: 'lobby-hall',
    x: 5.2,
    z: 1.38,
    size: [0.24, 0.2, 0.12],
    elevation: 1.05,
  },
  {
    id: 'overnight-desk-plant',
    kind: 'plant',
    room: 'lobby-hall',
    x: 6.5,
    z: 1.5,
    size: [0.32, 0.32, 0.42],
    elevation: 1.05,
  },
  /* The east end of the staff zone, closed by the brochure case. */
  {
    id: 'overnight-brochures',
    kind: 'display-case',
    room: 'lobby-hall',
    x: 7.35,
    z: 0.8,
    size: [0.7, 0.9, 1.2],
    solid: true,
  },
  {
    id: 'overnight-queue',
    kind: 'queue-belt',
    room: 'lobby-hall',
    x: 7.7,
    z: 3.1,
    size: [0.3, 2.0, 0.95],
    solid: true,
  },
  /* --- Concierge, by the lifts. --- */
  {
    id: 'overnight-concierge',
    kind: 'desk',
    room: 'lobby-hall',
    x: 9.6,
    z: 1.0,
    size: [1.6, 0.7, 0.85],
    solid: true,
  },
  {
    id: 'overnight-concierge-lamp',
    kind: 'table-lamp',
    room: 'lobby-hall',
    x: 10.1,
    z: 0.95,
    size: [0.26, 0.26, 0.45],
    elevation: 0.85,
  },
  {
    id: OVERNIGHT_IDS.luggageDoor,
    kind: 'door',
    room: 'lobby-hall',
    x: 11.1,
    z: 0.16,
    size: [0.12, 1.0, 2.1],
    rotation: 90,
    solid: true,
    interactAt: { x: 11.1, z: 1.3, facing: 180 },
  },
  /* --- The middle: a sculpture under the chandelier, a rug, an entrance mat. --- */
  {
    id: 'overnight-sculpture',
    kind: 'sculpture',
    room: 'lobby-hall',
    x: 6.4,
    z: 6.6,
    size: [1.0, 1.0, 1.6],
    solid: true,
  },
  {
    id: 'overnight-chandelier',
    kind: 'chandelier',
    room: 'lobby-hall',
    x: 6.4,
    z: 6.6,
    size: [1.3, 1.3, 0.55],
    elevation: 3.0,
  },
  {
    id: 'overnight-mat',
    kind: 'carpet',
    room: 'lobby-hall',
    x: OVERNIGHT_DOOR_AT,
    z: 12.1,
    size: [2.8, 1.4, 0.01],
  },
  {
    id: OVERNIGHT_IDS.streetDoor,
    kind: 'door',
    room: 'lobby-hall',
    x: OVERNIGHT_DOOR_AT,
    z: LOBBY_D - 0.16,
    size: [0.12, 2.55, 2.1],
    rotation: 90,
    interactAt: { x: OVERNIGHT_DOOR_AT, z: LOBBY_D - 1.3, facing: 0 },
  },
  {
    id: 'overnight-trolley',
    kind: 'luggage-trolley',
    room: 'lobby-hall',
    x: 10.2,
    z: 11.2,
    size: [0.8, 1.2, 1.5],
    solid: true,
  },
  {
    id: 'overnight-case-lobby',
    kind: 'suitcase',
    room: 'lobby-hall',
    x: 9.2,
    z: 3.3,
    size: [0.42, 0.24, 0.6],
  },
  /* --- The seating group on the west side, under the windows. --- */
  {
    id: 'overnight-rug',
    kind: 'carpet',
    room: 'lobby-hall',
    x: 2.6,
    z: 7.2,
    size: [3.6, 3.4, 0.01],
  },
  {
    id: 'overnight-sofa',
    kind: 'sofa',
    room: 'lobby-hall',
    x: 0.75,
    z: 7.2,
    size: [2.2, 0.9, 0.8],
    rotation: 90,
    solid: true,
    restAt: [
      /* The sofa's two cushions, where `KIND_POINTS.sofa` puts them on the prop. */
      { x: 0.81, z: 6.72, surfaceY: 0.43, facing: 90, pose: 'sit' },
      { x: 0.81, z: 7.68, surfaceY: 0.43, facing: 90, pose: 'sit' },
    ],
  },
  {
    id: 'overnight-coffee-table',
    kind: 'coffee-table',
    room: 'lobby-hall',
    /* Its long side to the sofa, with room to get between the two. */
    x: 2.45,
    z: 7.2,
    size: [1.0, 1.4, 0.4],
    solid: true,
  },
  seat({
    id: 'overnight-armchair-a',
    kind: 'armchair',
    room: 'lobby-hall',
    x: 3.9,
    z: 6.4,
    size: [0.9, 0.85, 0.85],
    solid: true,
    seatY: 0.47,
    facing: -90,
  }),
  seat({
    id: 'overnight-armchair-b',
    kind: 'armchair',
    room: 'lobby-hall',
    x: 3.9,
    z: 8.0,
    size: [0.9, 0.85, 0.85],
    solid: true,
    seatY: 0.47,
    facing: -90,
  }),
  {
    id: 'overnight-side-table',
    kind: 'side-table',
    room: 'lobby-hall',
    x: 0.55,
    z: 5.3,
    size: [0.5, 0.5, 0.55],
    solid: true,
  },
  {
    id: 'overnight-side-lamp',
    kind: 'table-lamp',
    room: 'lobby-hall',
    x: 0.55,
    z: 5.3,
    size: [0.28, 0.28, 0.5],
    elevation: 0.55,
  },
  {
    id: 'overnight-window-west-a',
    kind: 'window',
    room: 'lobby-hall',
    x: 0.1,
    z: 3.6,
    size: [1.7, 0.1, 1.7],
    rotation: 90,
    elevation: SILL,
  },
  {
    id: 'overnight-window-west-b',
    kind: 'window',
    room: 'lobby-hall',
    x: 0.1,
    z: 10.4,
    size: [1.7, 0.1, 1.7],
    rotation: 90,
    elevation: SILL,
  },
  {
    id: 'overnight-picture-north',
    kind: 'picture',
    room: 'lobby-hall',
    x: 8.6,
    z: 0.13,
    size: [0.9, 0.05, 0.7],
    elevation: 1.3,
  },
  {
    id: 'overnight-tree-sw',
    kind: 'potted-tree',
    room: 'lobby-hall',
    x: 0.7,
    z: 12.2,
    size: [0.9, 0.9, 2.0],
    solid: true,
  },
  {
    id: 'overnight-tree-se',
    kind: 'potted-tree',
    room: 'lobby-hall',
    x: 11.3,
    z: 12.2,
    size: [0.9, 0.9, 2.0],
    solid: true,
  },
  {
    id: 'overnight-bin-lobby',
    kind: 'pedal-bin',
    room: 'lobby-hall',
    x: 0.45,
    z: 9.3,
    size: [0.32, 0.32, 0.5],
    solid: true,
  },
  {
    id: 'overnight-sign-lifts',
    kind: 'wayfinding-sign',
    room: 'lobby-hall',
    x: 11.4,
    z: 5.2,
    size: [0.5, 0.3, 1.6],
    solid: true,
  },
  /* --- The lift lobby. --- */
  {
    id: OVERNIGHT_IDS.liftLobbyA,
    kind: 'lift',
    room: 'lobby-lifts',
    x: 13.6,
    z: 0.2,
    size: LIFT_SIZE,
    solid: true,
    interactAt: { x: 13.6, z: 1.4, facing: 180 },
  },
  {
    id: OVERNIGHT_IDS.liftLobbyB,
    kind: 'lift',
    room: 'lobby-lifts',
    x: 16.3,
    z: 0.2,
    size: LIFT_SIZE,
    solid: true,
    interactAt: { x: 16.3, z: 1.4, facing: 180 },
  },
  {
    /* In the far corner: beside the way in, its leaves filled the picture as he turned for the lift. */
    id: 'overnight-lift-tree',
    kind: 'potted-tree',
    room: 'lobby-lifts',
    x: 17.4,
    z: 4.3,
    size: [0.8, 0.8, 1.8],
    solid: true,
  },
  {
    id: 'overnight-lift-bin',
    kind: 'pedal-bin',
    room: 'lobby-lifts',
    x: 17.6,
    z: 0.5,
    size: [0.32, 0.32, 0.5],
    solid: true,
  },
  seat({
    id: 'overnight-lift-ottoman',
    kind: 'ottoman',
    room: 'lobby-lifts',
    x: 15.0,
    z: 3.6,
    size: [1.2, 0.6, 0.42],
    solid: true,
    seatY: 0.42,
    facing: 0,
  }),
  /* --- The lounge, where guests wait for a taxi or read. --- */
  {
    id: 'overnight-lounge-rug',
    kind: 'carpet',
    room: 'lobby-lounge',
    x: 15.0,
    z: 9.3,
    size: [5.0, 6.0, 0.01],
  },
  {
    id: 'overnight-cafe-table-a',
    kind: 'cafe-table',
    room: 'lobby-lounge',
    x: 14.0,
    z: 7.6,
    size: [0.7, 0.7, 0.72],
    solid: true,
  },
  seat({
    id: 'overnight-cafe-chair-a1',
    kind: 'chair',
    room: 'lobby-lounge',
    x: 13.25,
    z: 7.6,
    size: [0.48, 0.48, 0.85],
    solid: true,
    seatY: 0.48,
    facing: 90,
  }),
  seat({
    id: 'overnight-cafe-chair-a2',
    kind: 'chair',
    room: 'lobby-lounge',
    x: 14.75,
    z: 7.6,
    size: [0.48, 0.48, 0.85],
    solid: true,
    seatY: 0.48,
    facing: -90,
  }),
  {
    id: 'overnight-cafe-table-b',
    kind: 'cafe-table',
    room: 'lobby-lounge',
    x: 16.6,
    z: 10.8,
    size: [0.7, 0.7, 0.72],
    solid: true,
  },
  seat({
    id: 'overnight-cafe-chair-b1',
    kind: 'chair',
    room: 'lobby-lounge',
    x: 15.85,
    z: 10.8,
    size: [0.48, 0.48, 0.85],
    solid: true,
    seatY: 0.48,
    facing: 90,
  }),
  seat({
    id: 'overnight-lounge-armchair',
    kind: 'armchair',
    room: 'lobby-lounge',
    x: 16.8,
    z: 7.4,
    size: [0.9, 0.85, 0.85],
    solid: true,
    seatY: 0.47,
    facing: -90,
  }),
  {
    id: 'overnight-lounge-lamp',
    kind: 'lamp',
    room: 'lobby-lounge',
    x: 17.5,
    z: 6.2,
    size: [0.4, 0.4, 1.5],
    solid: true,
  },
  {
    id: 'overnight-lounge-tree',
    kind: 'potted-tree',
    room: 'lobby-lounge',
    x: 17.3,
    z: 12.3,
    size: [0.9, 0.9, 2.0],
    solid: true,
  },
];

/** The ground floor: street doors, the desk, the lifts and the lounge. */
const LOBBY_PANE = { width: 2.4, height: 1.9, sill: 0.6 } as const;

export const OVERNIGHT_LOBBY_INTERIOR: InteriorDef = {
  id: 'overnight-lobby',
  name: 'The Overnight lobby',
  style: 'hotel',
  ceiling: 3.8,
  paint: { wall: '#4f6a68', ceiling: '#e3d3b4' },
  finish: OVERNIGHT_WALL_FINISH,
  width: LOBBY_W,
  depth: LOBBY_D,
  cellSize: 0.25,
  rooms: LOBBY_ROOMS,
  walls: LOBBY_WALLS,
  objects: cutToSize([
    ...LOBBY_PIECES.map(piece),
    ...frontWindows('overnight', 'lobby-hall', { z: LOBBY_D }, [2.4, 10.4], LOBBY_PANE),
    ...frontWindows('overnight', 'lobby-lounge', { z: LOBBY_D }, [15], LOBBY_PANE),
  ]),
  spawnPoints: [{ x: OVERNIGHT_DOOR_AT, z: LOBBY_D - 1.6 }],
};

/* ============================================================ NINTH FLOOR */

const FLOOR_W = 18;
const FLOOR_D = 4.4;
const CORE_X = 4.6;

const FLOOR_WALLS: readonly WallDef[] = [
  { id: 'f9-north', from: [0, 0], to: [FLOOR_W, 0], kind: 'exterior', thickness: 0.2 },
  { id: 'f9-west', from: [0, 0], to: [0, FLOOR_D], kind: 'exterior', thickness: 0.2 },
  { id: 'f9-south', from: [0, FLOOR_D], to: [FLOOR_W, FLOOR_D], kind: 'exterior', thickness: 0.2 },
  { id: 'f9-east', from: [FLOOR_W, 0], to: [FLOOR_W, FLOOR_D], kind: 'exterior', thickness: 0.2 },
  { id: 'f9-core', from: [CORE_X, 0], to: [CORE_X, 1.2], kind: 'low', thickness: 0.15 },
];

const FLOOR_ROOMS: readonly InteriorRoomDef[] = [
  room('f9-lifts', 'Lift lobby', [0, CORE_X], [0, FLOOR_D], 'tile', 'cool'),
  room('f9-corridor', 'Corridor', [CORE_X, FLOOR_W], [0, FLOOR_D], 'board'),
];

/** The guest doors on the north side, and where each one stands. */
export const FLOOR_9_DOORS = [
  { number: '902', x: 6.4 },
  { number: '904', x: 9.6 },
  { number: '906', x: 12.8 },
  { number: '908', x: 16.0 },
] as const;

function guestDoor(number: string, x: number): readonly Piece[] {
  const id = number === '904' ? OVERNIGHT_IDS.door904 : `overnight-door-${number}`;
  return [
    {
      id,
      kind: 'door',
      room: 'f9-corridor',
      x,
      z: 0.16,
      size: [0.12, 1.0, 2.1],
      rotation: 90,
      solid: true,
      interactAt: { x, z: 1.25, facing: 180 },
    },
    {
      id: `overnight-reader-${number}`,
      kind: 'card-reader',
      room: 'f9-corridor',
      x: x + 0.72,
      z: 0.13,
      size: [0.12, 0.05, 0.18],
      elevation: 1.0,
    },
  ];
}

const FLOOR_PIECES: readonly Piece[] = [
  {
    id: OVERNIGHT_IDS.liftFloorA,
    kind: 'lift',
    room: 'f9-lifts',
    x: 1.2,
    z: 0.2,
    size: LIFT_SIZE,
    solid: true,
    interactAt: { x: 1.2, z: 1.4, facing: 180 },
  },
  {
    id: OVERNIGHT_IDS.liftFloorB,
    kind: 'lift',
    room: 'f9-lifts',
    x: 3.3,
    z: 0.2,
    size: LIFT_SIZE,
    solid: true,
    interactAt: { x: 3.3, z: 1.4, facing: 180 },
  },
  {
    id: OVERNIGHT_IDS.floorStair,
    kind: 'door',
    room: 'f9-lifts',
    x: 0.16,
    z: 3.2,
    size: [0.12, 1.0, 2.1],
    solid: true,
    interactAt: { x: 1.2, z: 3.2, facing: -90 },
  },
  {
    id: 'overnight-f9-sign',
    kind: 'wayfinding-sign',
    room: 'f9-corridor',
    x: 5.0,
    z: 3.9,
    size: [0.5, 0.3, 1.6],
    solid: true,
  },
  {
    id: 'overnight-f9-runner',
    kind: 'carpet',
    room: 'f9-corridor',
    x: 11.3,
    z: 2.3,
    size: [12.6, 1.5, 0.01],
  },
  ...FLOOR_9_DOORS.flatMap((door) => guestDoor(door.number, door.x)),
  {
    id: 'overnight-hanger-902',
    kind: 'door-hanger',
    room: 'f9-corridor',
    x: 6.75,
    z: 0.25,
    size: [0.12, 0.03, 0.26],
    elevation: 0.95,
  },
  {
    id: 'overnight-housekeeping',
    kind: 'housekeeping-trolley',
    room: 'f9-corridor',
    x: 14.4,
    z: 0.8,
    size: [1.3, 0.6, 1.1],
    solid: true,
  },
  {
    id: 'overnight-tray-908',
    kind: 'cup-tray',
    room: 'f9-corridor',
    x: 16.9,
    z: 0.55,
    size: [0.5, 0.36, 0.08],
  },
  {
    id: 'overnight-ice-machine',
    kind: 'drinks-machine',
    room: 'f9-corridor',
    x: 17.5,
    z: 2.8,
    size: [0.8, 0.6, 1.5],
    rotation: -90,
    solid: true,
  },
  {
    id: 'overnight-f9-console',
    kind: 'side-table',
    room: 'f9-lifts',
    x: 2.3,
    z: 3.95,
    size: [1.1, 0.4, 0.75],
    solid: true,
  },
  {
    id: 'overnight-f9-flowers',
    kind: 'plant',
    room: 'f9-lifts',
    x: 2.3,
    z: 3.95,
    size: [0.34, 0.34, 0.45],
    elevation: 0.75,
  },
  ...[8.0, 11.2, 14.0].map((x, i): Piece => ({
    id: `overnight-f9-picture-${String(i)}`,
    kind: 'picture',
    room: 'f9-corridor',
    x,
    z: 0.13,
    size: [0.7, 0.05, 0.55],
    elevation: 1.35,
  })),
];

/** The ninth floor: two lifts, a long carpet, four doors, one of them yours. */
export const OVERNIGHT_FLOOR_9_INTERIOR: InteriorDef = {
  id: 'overnight-floor-9',
  name: 'Ninth floor',
  style: 'hotel',
  finish: OVERNIGHT_WALL_FINISH,
  width: FLOOR_W,
  depth: FLOOR_D,
  cellSize: 0.25,
  rooms: FLOOR_ROOMS,
  walls: FLOOR_WALLS,
  objects: cutToSize(FLOOR_PIECES.map(piece)),
  spawnPoints: [{ x: 8, z: 2.6 }],
};

/* ================================================================ ROOM 904 */

const ROOM_W = 8.6;
const ROOM_D = 6.8;
/** The partition the bed's head stands against, and the bathroom's east wall. */
const PART_X = 3;
const BATH_Z = 2.8;
/** The door from the corridor, centre of its opening in the south wall. */
const ROOM_DOOR_AT = 1.5;

const ROOM_WALLS: readonly WallDef[] = [
  { id: 'r904-north', from: [0, 0], to: [ROOM_W, 0], kind: 'exterior', thickness: 0.2 },
  { id: 'r904-west', from: [0, 0], to: [0, ROOM_D], kind: 'exterior', thickness: 0.2 },
  {
    id: 'r904-south',
    from: [0, ROOM_D],
    to: [ROOM_W, ROOM_D],
    kind: 'exterior',
    thickness: 0.2,
    openings: [{ at: ROOM_DOOR_AT, width: DOORWAY_M.front }],
  },
  { id: 'r904-east', from: [ROOM_W, 0], to: [ROOM_W, ROOM_D], kind: 'exterior', thickness: 0.2 },
  /* The partition: the bathroom's east wall, then the bed's head wall. */
  { id: 'r904-partition', from: [PART_X, 0], to: [PART_X, 5.0], kind: 'exterior', thickness: 0.14 },
  {
    id: 'r904-bath-south',
    from: [0, BATH_Z],
    to: [PART_X, BATH_Z],
    kind: 'exterior',
    thickness: 0.14,
    openings: [{ at: 1.6, width: DOORWAY_M.inner }],
  },
];

const ROOM_ROOMS: readonly InteriorRoomDef[] = [
  room('r904-bath', 'Bathroom', [0, PART_X], [0, BATH_Z], 'tile', 'cool'),
  room('r904-entry', 'Entrance', [0, PART_X], [BATH_Z, ROOM_D], 'board'),
  room('r904-bedroom', 'Room 904', [PART_X, ROOM_W], [0, ROOM_D], 'board'),
];

/** The double bed: head against the partition, feet towards the TV. */
const BED_X = 4.15;
const BED_Z = 4.0;

const ROOM_PIECES: readonly Piece[] = [
  {
    id: OVERNIGHT_IDS.bed,
    kind: 'bed',
    room: 'r904-bedroom',
    x: BED_X,
    z: BED_Z,
    size: [1.8, 2.0, 0.6],
    rotation: 90,
    solid: true,
    interactAt: { x: BED_X + 0.3, z: BED_Z + 1.45, facing: 180 },
    /* Head on the pillow at the partition end, body running east. */
    restAt: [{ x: BED_X - 0.62, z: BED_Z, surfaceY: 0.56, facing: 90, pose: 'lie', pillowM: 0.13 }],
  },
  ...[BED_Z - 1.3, BED_Z + 1.3].flatMap((z, i): Piece[] => [
    {
      id: `overnight-904-bedside-${String(i)}`,
      kind: 'side-table',
      room: 'r904-bedroom',
      x: 3.38,
      z,
      size: [0.5, 0.5, 0.55],
      solid: true,
    },
    {
      id: `overnight-904-lamp-${String(i)}`,
      kind: 'table-lamp',
      room: 'r904-bedroom',
      x: 3.38,
      z,
      size: [0.26, 0.26, 0.45],
      elevation: 0.55,
    },
  ]),
  {
    id: 'overnight-904-rug',
    kind: 'carpet',
    room: 'r904-bedroom',
    x: 5.8,
    z: 4.0,
    size: [2.6, 2.8, 0.01],
  },
  {
    id: 'overnight-904-tv-stand',
    kind: 'tv-stand',
    room: 'r904-bedroom',
    x: 8.2,
    z: 4.0,
    size: [1.4, 0.45, 0.55],
    rotation: -90,
    solid: true,
  },
  {
    id: 'overnight-904-tv',
    kind: 'tv',
    room: 'r904-bedroom',
    x: 8.2,
    z: 4.0,
    size: [1.1, 0.12, 0.65],
    rotation: -90,
    elevation: 0.55,
  },
  {
    id: 'overnight-904-window',
    kind: 'window',
    room: 'r904-bedroom',
    x: 7.0,
    z: 0.11,
    size: [2.2, 0.1, 1.6],
    elevation: SILL,
  },
  {
    id: 'overnight-904-desk',
    kind: 'desk',
    room: 'r904-bedroom',
    x: 5.0,
    z: 0.4,
    size: [1.3, 0.6, 0.75],
    solid: true,
  },
  seat({
    id: 'overnight-904-chair',
    kind: 'chair',
    room: 'r904-bedroom',
    x: 5.0,
    z: 1.0,
    size: [0.48, 0.48, 0.85],
    seatY: 0.48,
    facing: 180,
  }),
  {
    id: 'overnight-904-desk-lamp',
    kind: 'table-lamp',
    room: 'r904-bedroom',
    x: 5.45,
    z: 0.35,
    size: [0.24, 0.24, 0.42],
    elevation: 0.75,
  },
  seat({
    id: 'overnight-904-armchair',
    kind: 'armchair',
    room: 'r904-bedroom',
    x: 7.9,
    z: 1.2,
    size: [0.9, 0.85, 0.85],
    solid: true,
    seatY: 0.47,
    facing: -135,
  }),
  {
    id: 'overnight-904-minibar',
    kind: 'fridge',
    room: 'r904-bedroom',
    x: 3.45,
    z: 0.35,
    size: [0.55, 0.5, 0.85],
    solid: true,
  },
  {
    id: 'overnight-904-kettle',
    kind: 'kettle',
    room: 'r904-bedroom',
    x: 3.35,
    z: 0.35,
    size: [0.18, 0.16, 0.22],
    elevation: 0.85,
  },
  {
    id: 'overnight-904-mug',
    kind: 'mug',
    room: 'r904-bedroom',
    x: 3.6,
    z: 0.4,
    size: [0.09, 0.09, 0.1],
    elevation: 0.85,
  },
  {
    id: 'overnight-904-bin',
    kind: 'pedal-bin',
    room: 'r904-bedroom',
    x: 6.0,
    z: 0.35,
    size: [0.3, 0.3, 0.45],
    solid: true,
  },
  {
    id: 'overnight-904-slippers',
    kind: 'slippers',
    room: 'r904-bedroom',
    x: 4.6,
    z: 5.4,
    size: [0.32, 0.28, 0.06],
  },
  {
    id: 'overnight-904-lamp-floor',
    kind: 'lamp',
    room: 'r904-bedroom',
    x: 8.2,
    z: 6.3,
    size: [0.4, 0.4, 1.5],
    solid: true,
  },
  {
    id: 'overnight-904-picture',
    kind: 'picture',
    room: 'r904-bedroom',
    x: PART_X + 0.09,
    z: 1.6,
    size: [0.05, 0.8, 0.6],
    elevation: 1.3,
    rotation: 90,
  },
  /* The entrance: the wardrobe, the luggage rack and the case, the mirror. */
  {
    id: 'overnight-904-wardrobe',
    kind: 'wardrobe',
    room: 'r904-entry',
    x: 0.36,
    z: 4.3,
    size: [1.4, 0.6, 2.0],
    rotation: 90,
    solid: true,
  },
  seat({
    id: 'overnight-904-rack',
    kind: 'ottoman',
    room: 'r904-entry',
    x: 0.4,
    z: 6.0,
    size: [0.9, 0.5, 0.42],
    solid: true,
    seatY: 0.42,
    facing: 90,
  }),
  {
    id: 'overnight-904-case',
    kind: 'suitcase',
    room: 'r904-entry',
    x: 0.4,
    z: 6.0,
    size: [0.42, 0.24, 0.6],
    elevation: 0.42,
    rotation: 90,
  },
  {
    id: 'overnight-904-mirror',
    kind: 'mirror',
    room: 'r904-entry',
    x: PART_X - 0.09,
    z: 4.0,
    size: [0.05, 0.6, 1.5],
    elevation: 0.3,
    rotation: 90,
  },
  {
    id: OVERNIGHT_IDS.roomDoor,
    kind: 'door',
    room: 'r904-entry',
    x: ROOM_DOOR_AT,
    z: ROOM_D - 0.16,
    size: [0.12, 1.0, 2.1],
    rotation: 90,
    interactAt: { x: ROOM_DOOR_AT, z: ROOM_D - 1.2, facing: 0 },
  },
  /* The bathroom. */
  {
    id: 'overnight-904-shower',
    kind: 'shower',
    room: 'r904-bath',
    x: 0.55,
    z: 0.55,
    size: [0.9, 0.9, 2.0],
    solid: true,
  },
  {
    id: 'overnight-904-basin',
    kind: 'basin',
    room: 'r904-bath',
    x: 1.55,
    z: 0.3,
    size: [0.6, 0.45, 0.85],
    solid: true,
  },
  {
    id: 'overnight-904-bath-mirror',
    kind: 'mirror',
    room: 'r904-bath',
    x: 1.55,
    z: 0.13,
    size: [0.55, 0.05, 0.7],
    elevation: 1.05,
  },
  {
    id: 'overnight-904-toilet',
    kind: 'toilet',
    room: 'r904-bath',
    x: 2.55,
    z: 0.4,
    size: [0.45, 0.65, 0.75],
    solid: true,
  },
  {
    id: 'overnight-904-towels',
    kind: 'towel-stack',
    room: 'r904-bath',
    x: 2.6,
    z: 2.35,
    size: [0.6, 0.4, 0.9],
    solid: true,
  },
  {
    id: 'overnight-904-toiletries',
    kind: 'bottle',
    room: 'r904-bath',
    x: 1.8,
    z: 0.3,
    size: [0.08, 0.08, 0.16],
    elevation: 0.85,
  },
];

/** Room 904: a double, a city view, a bathroom, and a minibar. */
export const OVERNIGHT_ROOM_904_INTERIOR: InteriorDef = {
  id: 'overnight-room-904',
  name: 'Room 904',
  style: 'hotel',
  finish: OVERNIGHT_WALL_FINISH,
  width: ROOM_W,
  depth: ROOM_D,
  cellSize: 0.25,
  rooms: ROOM_ROOMS,
  walls: ROOM_WALLS,
  objects: cutToSize(ROOM_PIECES.map(piece)),
  spawnPoints: [{ x: ROOM_DOOR_AT, z: ROOM_D - 1.2 }],
};

/* ==================================================================== ROOF */

const ROOF_W = 24;
const ROOF_D = 18;
/** The lift house in the north-west corner, and the cabins below it. */
const HOUSE = 4.5;
const CABIN_TOP = 6.5;
const CABIN_MID = 9.5;
const CABIN_BOTTOM = 12.5;
/** Where the bar's screen wall ends and the glass-railed parapet begins. */
const BAR_WALL_END = 13;
/** The pool, centre and size. */
export const OVERNIGHT_POOL = { x: 13.5, z: 9.0, width: 10.0, depth: 4.6, coping: 0.3 } as const;

const ROOF_WALLS: readonly WallDef[] = [
  { id: 'roof-north-house', from: [0, 0], to: [HOUSE, 0], kind: 'exterior', thickness: 0.22 },
  {
    id: 'roof-north-bar',
    from: [HOUSE, 0],
    to: [BAR_WALL_END, 0],
    kind: 'exterior',
    thickness: 0.22,
  },
  { id: 'roof-north', from: [BAR_WALL_END, 0], to: [ROOF_W, 0], kind: 'low', thickness: 0.22 },
  { id: 'roof-west-house', from: [0, 0], to: [0, HOUSE], kind: 'exterior', thickness: 0.22 },
  { id: 'roof-west-landing', from: [0, HOUSE], to: [0, CABIN_TOP], kind: 'low', thickness: 0.22 },
  {
    id: 'roof-west-cabins',
    from: [0, CABIN_TOP],
    to: [0, CABIN_BOTTOM],
    kind: 'exterior',
    thickness: 0.22,
  },
  { id: 'roof-west', from: [0, CABIN_BOTTOM], to: [0, ROOF_D], kind: 'low', thickness: 0.22 },
  { id: 'roof-south', from: [0, ROOF_D], to: [ROOF_W, ROOF_D], kind: 'low', thickness: 0.22 },
  { id: 'roof-east', from: [ROOF_W, 0], to: [ROOF_W, ROOF_D], kind: 'low', thickness: 0.22 },
  /* The lift house: its south face carries the lifts, its east face the stair. */
  {
    id: 'roof-house-south',
    from: [0, HOUSE],
    to: [HOUSE, HOUSE],
    kind: 'exterior',
    thickness: 0.2,
  },
  { id: 'roof-house-east', from: [HOUSE, 0], to: [HOUSE, HOUSE], kind: 'exterior', thickness: 0.2 },
  /* The changing cabins: two rooms, a doorway each on the pool side. */
  {
    id: 'roof-cabin-north',
    from: [0, CABIN_TOP],
    to: [HOUSE, CABIN_TOP],
    kind: 'exterior',
    thickness: 0.16,
  },
  {
    id: 'roof-cabin-mid',
    from: [0, CABIN_MID],
    to: [HOUSE, CABIN_MID],
    kind: 'exterior',
    thickness: 0.16,
  },
  {
    id: 'roof-cabin-south',
    from: [0, CABIN_BOTTOM],
    to: [HOUSE, CABIN_BOTTOM],
    kind: 'exterior',
    thickness: 0.16,
  },
  {
    id: 'roof-cabin-east',
    from: [HOUSE, CABIN_TOP],
    to: [HOUSE, CABIN_BOTTOM],
    kind: 'exterior',
    thickness: 0.16,
    openings: [
      { at: 1.5, width: DOORWAY_M.inner },
      { at: 4.5, width: DOORWAY_M.inner },
    ],
  },
];

const ROOF_ROOMS: readonly InteriorRoomDef[] = [
  room('roof-landing', 'Lift landing', [0, HOUSE], [HOUSE, CABIN_TOP], 'tile'),
  room('roof-cabin-a', 'Changing room', [0, HOUSE], [CABIN_TOP, CABIN_MID], 'tile', 'cool'),
  room('roof-cabin-b', 'Changing room', [0, HOUSE], [CABIN_MID, CABIN_BOTTOM], 'tile', 'cool'),
  room('roof-garden', 'Roof garden', [0, HOUSE], [CABIN_BOTTOM, ROOF_D], 'board'),
  room('roof-bar', 'Roof bar', [HOUSE, ROOF_W], [0, 5.5], 'board'),
  room('roof-pool', 'Pool', [HOUSE, ROOF_W], [5.5, CABIN_BOTTOM], 'tile', 'cool'),
  room('roof-terrace', 'Terrace', [HOUSE, ROOF_W], [CABIN_BOTTOM, ROOF_D], 'board'),
];

/** The bar counter, which the bar's prompt and the bartender both stand at. */
const BAR = { x: 8.9, z: 2.0 } as const;

/** One changing cabin's fittings, `top` being its north wall. */
function cabin(tag: 'a' | 'b', top: number): readonly Piece[] {
  const roomId = `roof-cabin-${tag}`;
  return [
    {
      id: `overnight-locker-${tag}`,
      kind: 'locker',
      room: roomId,
      x: 0.33,
      z: top + 1.5,
      size: [2.4, 0.45, 1.8],
      rotation: 90,
      solid: true,
    },
    seat({
      id: `overnight-bench-${tag}`,
      kind: 'ottoman',
      room: roomId,
      x: 2.0,
      z: top + 1.5,
      size: [1.0, 0.42, 0.42],
      solid: true,
      seatY: 0.42,
      facing: -90,
    }),
    {
      id: `overnight-cabin-shower-${tag}`,
      kind: 'shower',
      room: roomId,
      x: 3.85,
      z: top + 0.55,
      size: [0.85, 0.85, 2.0],
      solid: true,
    },
    {
      id: `overnight-cabin-mirror-${tag}`,
      kind: 'mirror',
      room: roomId,
      x: 2.3,
      z: top + 0.11,
      size: [0.6, 0.05, 0.8],
      elevation: 1.0,
    },
    {
      id: `overnight-cabin-towels-${tag}`,
      kind: 'towel-stack',
      room: roomId,
      x: 3.9,
      z: top + 2.5,
      size: [0.6, 0.4, 0.9],
      solid: true,
    },
    {
      id: `overnight-cabin-bin-${tag}`,
      kind: 'pedal-bin',
      room: roomId,
      x: 2.9,
      z: top + 2.7,
      size: [0.3, 0.3, 0.45],
      solid: true,
    },
  ];
}

const ROOF_PIECES: readonly Piece[] = [
  /* --- The lift house and the landing. --- */
  {
    id: OVERNIGHT_IDS.liftRoofA,
    kind: 'lift',
    room: 'roof-landing',
    x: 1.2,
    z: HOUSE + 0.2,
    size: LIFT_SIZE,
    solid: true,
    interactAt: { x: 1.2, z: HOUSE + 1.4, facing: 180 },
  },
  {
    id: OVERNIGHT_IDS.liftRoofB,
    kind: 'lift',
    room: 'roof-landing',
    x: 3.3,
    z: HOUSE + 0.2,
    size: LIFT_SIZE,
    solid: true,
    interactAt: { x: 3.3, z: HOUSE + 1.4, facing: 180 },
  },
  {
    id: OVERNIGHT_IDS.roofStair,
    kind: 'door',
    room: 'roof-bar',
    x: HOUSE + 0.16,
    z: 2.6,
    size: [0.12, 1.0, 2.1],
    solid: true,
    interactAt: { x: HOUSE + 1.1, z: 2.6, facing: -90 },
  },
  {
    id: 'overnight-sign-cabins',
    kind: 'wayfinding-sign',
    room: 'roof-pool',
    x: 5.0,
    z: 9.5,
    size: [0.5, 0.3, 1.6],
    solid: true,
  },
  ...cabin('a', CABIN_TOP),
  ...cabin('b', CABIN_MID),
  /* --- The bar under its pergola. --- */
  {
    id: 'overnight-pergola',
    kind: 'pergola',
    room: 'roof-bar',
    x: BAR.x,
    z: 2.35,
    size: [7.6, 4.3, 2.55],
  },
  {
    id: 'overnight-bottles',
    kind: 'bottle-shelf',
    room: 'roof-bar',
    x: BAR.x,
    z: 0.3,
    size: [3.2, 0.35, 1.8],
    solid: true,
  },
  {
    id: OVERNIGHT_IDS.bar,
    kind: 'bar-counter',
    room: 'roof-bar',
    x: BAR.x,
    z: BAR.z,
    size: [4.2, 0.7, 1.05],
    solid: true,
    interactAt: { x: BAR.x + 1.9, z: BAR.z + 1.45, facing: 180 },
  },
  {
    id: 'overnight-bar-fridge',
    kind: 'fridge',
    room: 'roof-bar',
    x: BAR.x - 2.55,
    z: 1.1,
    size: [0.7, 0.6, 1.3],
    rotation: 90,
    solid: true,
  },
  {
    id: 'overnight-bar-cupboard',
    kind: 'cupboard',
    room: 'roof-bar',
    x: BAR.x + 2.55,
    z: 1.1,
    size: [0.7, 0.6, 1.0],
    rotation: -90,
    solid: true,
  },
  ...[-1.5, -0.5, 0.5].map((dx, i) =>
    seat({
      id: `overnight-bar-stool-${String(i)}`,
      kind: 'bar-stool',
      room: 'roof-bar',
      x: BAR.x + dx,
      z: BAR.z + 0.8,
      size: [0.38, 0.38, 0.74],
      seatY: 0.74,
      facing: 180,
    }),
  ),
  ...[-2.4, 0, 2.4].map((dx, i): Piece => ({
    id: `overnight-bar-pendant-${String(i)}`,
    kind: 'pendant-lamp',
    room: 'roof-bar',
    x: BAR.x + dx,
    z: 2.9,
    size: [0.4, 0.4, 0.5],
    elevation: 1.95,
  })),
  {
    id: 'overnight-bar-menu',
    kind: 'menu-board',
    room: 'roof-bar',
    x: 12.2,
    z: 0.4,
    size: [0.8, 0.12, 1.2],
    solid: true,
  },
  {
    id: 'overnight-cafe-table-roof-a',
    kind: 'cafe-table',
    room: 'roof-bar',
    x: 14.6,
    z: 3.0,
    size: [0.7, 0.7, 0.72],
    solid: true,
  },
  ...[
    { x: 13.85, facing: 90 },
    { x: 15.35, facing: -90 },
  ].map(({ x, facing }, i) =>
    seat({
      id: `overnight-roof-chair-a${String(i)}`,
      kind: 'chair',
      room: 'roof-bar',
      x,
      z: 3.0,
      size: [0.48, 0.48, 0.85],
      solid: true,
      seatY: 0.48,
      facing,
    }),
  ),
  {
    id: 'overnight-cafe-table-roof-b',
    kind: 'cafe-table',
    room: 'roof-bar',
    x: 17.4,
    z: 3.0,
    size: [0.7, 0.7, 0.72],
    solid: true,
  },
  ...[
    { x: 16.65, facing: 90 },
    { x: 18.15, facing: -90 },
  ].map(({ x, facing }, i) =>
    seat({
      id: `overnight-roof-chair-b${String(i)}`,
      kind: 'chair',
      room: 'roof-bar',
      x,
      z: 3.0,
      size: [0.48, 0.48, 0.85],
      solid: true,
      seatY: 0.48,
      facing,
    }),
  ),
  {
    id: 'overnight-towel-cart',
    kind: 'towel-stack',
    room: 'roof-bar',
    x: 20.6,
    z: 4.6,
    size: [1.1, 0.55, 1.1],
    solid: true,
  },
  {
    id: 'overnight-bed-north',
    kind: 'planter-bed',
    room: 'roof-bar',
    x: 18.8,
    z: 0.85,
    size: [10.0, 1.2, 0.55],
    solid: true,
  },
  {
    id: 'overnight-rail-north',
    kind: 'glass-balustrade',
    room: 'roof-bar',
    x: 18.5,
    z: 0.11,
    size: [10.9, 0.07, 0.5],
    elevation: 1.1,
  },
  /* --- The pool and its edge. --- */
  {
    id: 'overnight-pool',
    kind: 'pool',
    room: 'roof-pool',
    x: OVERNIGHT_POOL.x,
    z: OVERNIGHT_POOL.z,
    size: [OVERNIGHT_POOL.width, OVERNIGHT_POOL.depth, 0.3],
    solid: true,
  },
  {
    id: 'overnight-pool-ladder',
    kind: 'pool-ladder',
    room: 'roof-pool',
    x: 17.4,
    z: OVERNIGHT_POOL.z - OVERNIGHT_POOL.depth / 2 - 0.05,
    size: [0.6, 0.4, 0.95],
  },
  {
    id: 'overnight-pool-shower',
    kind: 'pool-shower',
    room: 'roof-pool',
    x: 6.0,
    z: 6.1,
    size: [0.5, 0.5, 2.1],
    solid: true,
  },
  {
    id: 'overnight-pool-sign-west',
    kind: 'pool-sign',
    room: 'roof-pool',
    x: 6.0,
    z: 11.9,
    size: [0.6, 0.12, 1.5],
    solid: true,
  },
  {
    id: 'overnight-pool-sign-east',
    kind: 'pool-sign',
    room: 'roof-pool',
    x: 19.4,
    z: 6.0,
    size: [0.6, 0.12, 1.5],
    solid: true,
  },
  ...[7.0, 8.4, 9.8, 11.2].map((z, i) =>
    lounger(`overnight-lounger-east-${String(i)}`, 'roof-pool', 21.4, z, -90),
  ),
  ...[7.7, 10.5].map((z, i): Piece => ({
    id: `overnight-parasol-east-${String(i)}`,
    kind: 'parasol',
    room: 'roof-pool',
    x: 23.2,
    z,
    size: [2.2, 2.2, 2.3],
  })),
  {
    id: 'overnight-bed-east',
    kind: 'planter-bed',
    room: 'roof-pool',
    x: 23.3,
    z: 12.0,
    size: [1.1, 0.9, 0.55],
    solid: true,
  },
  /* --- The terrace: loungers facing the water, the stepped deck, lights. --- */
  ...[6.4, 8.2, 10.0, 11.8, 13.6].map((x, i) =>
    lounger(`overnight-lounger-south-${String(i)}`, 'roof-terrace', x, 14.2, 180),
  ),
  ...[7.3, 10.9].map((x, i): Piece => ({
    id: `overnight-parasol-south-${String(i)}`,
    kind: 'parasol',
    room: 'roof-terrace',
    x,
    z: 15.6,
    size: [2.2, 2.2, 2.3],
  })),
  {
    id: 'overnight-steps',
    kind: 'deck-steps',
    room: 'roof-terrace',
    x: 19.6,
    z: 15.6,
    size: [7.6, 4.2, 1.2],
    solid: true,
    restAt: [
      ...[-2.6, -0.9, 0.9, 2.6].map((dx): RestAnchor => ({
        x: 19.6 + dx,
        z: 14.15,
        surfaceY: 0.4,
        facing: 180,
        pose: 'sit',
      })),
      ...[-2.0, 0.2, 2.4].map((dx): RestAnchor => ({
        x: 19.6 + dx,
        z: 15.55,
        surfaceY: 0.8,
        facing: 180,
        pose: 'sit',
      })),
      ...[-1.2, 1.4].map((dx): RestAnchor => ({
        x: 19.6 + dx,
        z: 16.95,
        surfaceY: 1.2,
        facing: 180,
        pose: 'sit',
      })),
    ],
  },
  {
    id: 'overnight-bed-south',
    kind: 'planter-bed',
    room: 'roof-terrace',
    x: 10.0,
    z: 17.35,
    size: [10.4, 0.9, 0.5],
    solid: true,
  },
  {
    id: 'overnight-tree-terrace',
    kind: 'planter-bed',
    room: 'roof-terrace',
    x: 15.3,
    z: 13.2,
    size: [0.9, 0.9, 0.6],
    solid: true,
  },
  {
    id: 'overnight-tree-east',
    kind: 'planter-bed',
    room: 'roof-terrace',
    x: 23.3,
    z: 13.1,
    size: [0.9, 0.9, 0.6],
    solid: true,
  },
  ...[
    { x: 5.0, z: 12.95 },
    { x: 23.4, z: 5.9 },
    { x: 15.6, z: 17.3 },
  ].map(({ x, z }, i): Piece => ({
    id: `overnight-roof-lamp-${String(i)}`,
    kind: 'park-lamp',
    room: z < 5.5 ? 'roof-bar' : z < CABIN_BOTTOM ? 'roof-pool' : 'roof-terrace',
    x,
    z,
    size: [0.3, 0.3, 2.4],
    solid: true,
  })),
  ...[
    { x: 12.4, z: 4.9, roomId: 'roof-bar' },
    { x: 16.4, z: 13.1, roomId: 'roof-terrace' },
    { x: 5.0, z: 6.0, roomId: 'roof-pool' },
  ].map(({ x, z, roomId }, i): Piece => ({
    id: `overnight-roof-bin-${String(i)}`,
    kind: 'park-bin',
    room: roomId,
    x,
    z,
    size: [0.45, 0.45, 0.8],
    solid: true,
  })),
  /* --- The roof garden in the south-west corner. --- */
  {
    id: 'overnight-lawn',
    kind: 'lawn',
    room: 'roof-garden',
    x: 2.25,
    z: 15.25,
    size: [4.1, 5.1, 0.02],
  },
  {
    id: 'overnight-roof-sculpture',
    kind: 'sculpture',
    room: 'roof-garden',
    x: 2.2,
    z: 14.3,
    size: [0.9, 0.9, 1.5],
    solid: true,
  },
  {
    id: 'overnight-garden-bench',
    kind: 'park-bench',
    room: 'roof-garden',
    x: 2.25,
    z: 17.2,
    size: [1.8, 0.6, 0.8],
    rotation: 180,
    solid: true,
    /* Two to the bench: three put the wide heads through each other. */
    restAt: [-0.41, 0.41].map((dx): RestAnchor => ({
      x: 2.25 + dx,
      z: 17.2,
      surfaceY: 0.4,
      facing: 180,
      pose: 'sit',
    })),
  },
  {
    id: 'overnight-bed-garden',
    kind: 'planter-bed',
    room: 'roof-garden',
    x: 0.65,
    z: 15.0,
    size: [0.9, 4.2, 0.5],
    solid: true,
  },
  {
    id: 'overnight-rail-west',
    kind: 'glass-balustrade',
    room: 'roof-garden',
    x: 0.11,
    z: 15.25,
    size: [5.5, 0.07, 0.5],
    rotation: 90,
    elevation: 1.1,
  },
];

/** The roof: a park round a pool, a bar under a pergola, the Row below. */
export const OVERNIGHT_ROOF_INTERIOR: InteriorDef = {
  id: 'overnight-roof',
  name: 'The Overnight roof',
  finish: OVERNIGHT_ROOF_FINISH,
  width: ROOF_W,
  depth: ROOF_D,
  cellSize: 0.25,
  rooms: ROOF_ROOMS,
  walls: ROOF_WALLS,
  objects: cutToSize(ROOF_PIECES.map(piece)),
  spawnPoints: [{ x: 2.2, z: 5.8 }],
};

/** Where the bartender stands, behind the counter. */
export const OVERNIGHT_BAR_STAFF_AT = { x: BAR.x, z: 1.05 } as const;
