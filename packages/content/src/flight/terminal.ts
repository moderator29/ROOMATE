/**
 * Riverside International: the terminal, as data.
 *
 * `docs/design/AIRPORT.md` §4 and §8, the Riverside column, built in the order
 * §12 sets: the landside hall and check-in with people queueing, security,
 * then the airside and the gate with people sitting at it. The glass along
 * the north side looks onto the apron, where the aircraft stand, so the view
 * out of the terminal is planes and hangars, never void.
 *
 * The plan, in metres, north at the top (z 0) and the doors at the bottom:
 *
 * ```
 *  z 0  +------------------------ apron ------------------------------+
 *       |  hangar    Hopscotch jet      hopper       Bandit Air jet  T |
 *  z 14 +=========================== glass ============================+
 *       |  check-in island      |sec|    gate seats       gate desk    |
 *       |  queue lanes          |   |                                  |
 *       |  board     kiosks    gates  shop      cafe                   |
 *  z 34 +------ doors -------------------------------------------------+
 *       x 0                    x 17                                x 44
 * ```
 *
 * North and west are full height, so the fixed south-east camera sees them
 * behind the hall; south and east are low, like every interior in the game.
 */

import type { InteriorDef, InteriorObjectDef, WallDef, WallFinish } from '../apartment/types.js';
import type { CharacterId } from '../characters.js';
import type { RoundsDef } from '../city/hospital.js';
import type { PlaceCrowdDef, QueueDef, StanderDef, VisitorDef } from '../city/people.js';

const WIDTH = 44;
const DEPTH = 34;
/** Where the glass between the hall and the apron stands. */
const GLASS_Z = 14;
/** The security line between landside and airside. */
const SECURITY_X = 17;
/** The middle of the gap in the security line, and its width. */
const SECURITY_GAP_Z = 20;
const SECURITY_GAP = 3.4;
/** The middle of the front doors, along the south wall. */
const DOOR_AT = 7;
/** The middle of the rail door, along the south wall, east of the front doors. */
const RAIL_DOOR_AT = 12;

/** The terminal's own few colours. Calm, modern and ours. */
export const AIRPORT_COLOURS = {
  /** Polished pale terrazzo slabs, and the fine grout between them. */
  stone: '#dedfdc',
  stoneJoint: '#c4c6c2',
  /** The charcoal granite bands set into the floor along the walkways. */
  inlay: '#3d4146',
  inlayEdge: '#b9a37a',
  /** The apron. */
  asphalt: '#5d6168',
  asphaltJoint: '#52565c',
  /** Painted on the apron: lead-in lines and stand boxes. */
  apronYellow: '#e8b730',
  apronWhite: '#eceae4',
  /** Walls: white composite panels over a charcoal stone base, steel trim. */
  wallLower: '#4a4e54',
  wallUpper: '#eff1f1',
  wallTrim: '#9aa1a8',
  /** Wayfinding: signal yellow on charcoal, the one sign colour in the hall. */
  signYellow: '#f2c230',
  signDark: '#25282c',
  /** Waste and recycling bins: steel, with a coloured mouth each. */
  binGeneral: '#5a5f66',
  binPaper: '#3f7cc4',
  binPlastic: '#e3b23c',
  /** Steel and glass. */
  steel: '#c3c8cd',
  steelDark: '#7d848c',
  mullion: '#d9dde1',
  glass: '#b9d4de',
  /** Timber ceiling slats and desk fronts. */
  timber: '#b68b5e',
  /** Belts, rubber and flaps. */
  rubber: '#2f3134',
  /** The departures board: deep navy with gold rows, one lit. */
  boardFace: '#16213a',
  boardRow: '#2b3a5e',
  boardText: '#f3d27a',
  boardLit: '#ffd98a',
  /** Carriers. Bandit Air: purple and gold with a white mask. */
  bandit: '#4b2e83',
  banditGold: '#e9b949',
  /** Hopscotch: cream with coral dots. */
  hopscotch: '#f4ead8',
  hopscotchCoral: '#ef7b62',
  /** Lumen: navy with a pale blue line. */
  lumen: '#1f2f56',
  lumenLine: '#9cc7e8',
  /** Aircraft body white, and the dark of the windows. */
  fuselage: '#f5f5f2',
  window: '#2c3440',
  /** Apron vehicles: tug yellow, fuel red. */
  tug: '#e7a52a',
  fuel: '#c9473b',
  /** Security: the grey of a tray, the green of a gate that says yes. */
  tray: '#8e949b',
  gateGo: '#57c98a',
  /** Gate seats: deep teal cushions on steel. */
  seat: '#2f6f7a',
  seatDeep: '#24565f',
  /** The hangar and the tower across the apron. */
  hangar: '#c8ccd0',
  hangarDoor: '#9aa1a8',
  tower: '#dfe2e4',
  towerGlass: '#7fa9bf',
  /** The far side: sky-blue paint on the wall behind the apron. */
  sky: '#bfdcec',
  skyLow: '#e3eef2',
} as const;

const C = AIRPORT_COLOURS;

/** Composite panels over a stone base, a signal stripe: a modern hall. */
export const AIRPORT_WALL_FINISH = {
  lower: C.wallLower,
  upper: C.wallUpper,
  trim: C.wallTrim,
  dado: 1.2,
  grooves: true,
  stripe: { at: 2.3, height: 0.05, colour: C.signYellow },
} as const satisfies WallFinish;

const WALLS: readonly WallDef[] = [
  { id: 'air-north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.25 },
  { id: 'air-west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.25 },
  {
    id: 'air-south',
    from: [0, DEPTH],
    to: [WIDTH, DEPTH],
    kind: 'low',
    thickness: 0.2,
    openings: [
      { at: DOOR_AT, width: 3 },
      { at: RAIL_DOOR_AT, width: 2.4 },
    ],
  },
  { id: 'air-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'low', thickness: 0.2 },
  /* The glass line: a low upstand, with the curtain wall standing on it. */
  { id: 'air-glass', from: [0, GLASS_Z], to: [WIDTH, GLASS_Z], kind: 'low', thickness: 0.2 },
  /* Security: the one way from landside to airside is through the gates. */
  {
    id: 'air-security',
    from: [SECURITY_X, GLASS_Z],
    to: [SECURITY_X, DEPTH],
    kind: 'low',
    thickness: 0.18,
    openings: [{ at: SECURITY_GAP_Z - GLASS_Z, width: SECURITY_GAP }],
  },
];

const ROOMS = [
  {
    id: 'air-apron',
    name: 'The apron',
    x: [0, WIDTH],
    z: [0, GLASS_Z],
    floor: 'asphalt',
    warmth: 'cool',
  } as const,
  {
    id: 'air-landside',
    name: 'Check-in hall',
    x: [0, SECURITY_X],
    z: [GLASS_Z, DEPTH],
    floor: 'stone',
    warmth: 'warm',
  } as const,
  {
    id: 'air-airside',
    name: 'Departures',
    x: [SECURITY_X, WIDTH],
    z: [GLASS_Z, DEPTH],
    floor: 'stone',
    warmth: 'cool',
  } as const,
];

type AirRoom = (typeof ROOMS)[number]['id'];

interface Piece {
  readonly id: string;
  readonly kind: InteriorObjectDef['kind'];
  readonly room: AirRoom;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly rotation?: number;
  readonly elevation?: number;
  readonly solid?: boolean;
  readonly interactAt?: InteriorObjectDef['interactAt'];
  readonly restAt?: InteriorObjectDef['restAt'];
}

/** The seat top of a gate-seat row, as the builder draws it. */
export const GATE_SEAT_Y = 0.46;
/** Seats along a row, one per this many metres. */
export const GATE_SEAT_PITCH = 0.6;

/** One sitting anchor per seat along a row, in the builder's order, turned with it. */
function rowSeats(
  x: number,
  z: number,
  width: number,
  rotation: number,
): NonNullable<InteriorObjectDef['restAt']> {
  const seats = Math.max(1, Math.round(width / GATE_SEAT_PITCH));
  const pitch = width / seats;
  const angle = (rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return Array.from({ length: seats }, (_, i) => {
    const local = -width / 2 + pitch * (i + 0.5);
    return {
      x: Math.round((x + local * cos) * 1000) / 1000,
      z: Math.round((z - local * sin) * 1000) / 1000,
      surfaceY: GATE_SEAT_Y,
      facing: rotation,
      pose: 'sit' as const,
    };
  });
}

function seatRow(
  id: string,
  room: AirRoom,
  x: number,
  z: number,
  width: number,
  rotation: number,
): Piece {
  return {
    id,
    kind: 'gate-seats',
    room,
    x,
    z,
    width,
    depth: 0.62,
    height: 0.82,
    rotation,
    solid: true,
    restAt: rowSeats(x, z, width, rotation),
  };
}

/* ---------------------------------------------------------------- landside */

const CHECKIN_Z = 17.4;
/** The four desks, west to east: two Bandit Air, two Hopscotch. */
const DESK_X = [3.6, 6.2, 8.8, 11.4] as const;

/** The desk the player is served at: desk four. Desk one serves the queue. */
export const CHECKIN_DESK_ID = 'air-desk-4';
export const AIRPORT_INFO_ID = 'air-info';
export const AIRPORT_GATE_DESK_ID = 'air-gate-desk';
/** Every gate in the terminal, with its own desk and the agent who boards it. */
export const AIRPORT_GATES = [
  { gate: '1', deskId: 'air-gate-desk-1', agent: 'Tove' },
  { gate: '2', deskId: AIRPORT_GATE_DESK_ID, agent: 'Marlo' },
] as const;
export const AIRPORT_PASS_GATE_ID = 'air-pass-gates';
export const AIRPORT_DOOR_ID = 'air-doors';
/**
 * The terminal's rail door, for Lane 14: the Glide's bridge from the
 * `airport-terminal` station lands here, and a player arriving by rail
 * walks into the departures hall through it (`AIRPORT_RAIL_ARRIVAL`).
 */
export const AIRPORT_RAIL_DOOR = 'air-rail-door';

const LANDSIDE: readonly Piece[] = [
  /* The front doors: glass leaves that slide apart. */
  {
    id: AIRPORT_DOOR_ID,
    kind: 'sliding-door',
    room: 'air-landside',
    x: DOOR_AT,
    z: DEPTH - 0.12,
    width: 3,
    depth: 0.14,
    height: 2.3,
    solid: false,
    interactAt: { x: DOOR_AT, z: DEPTH - 1.2, facing: 0 },
  },
  /*
   * The rail door: where the Glide's bridge from the `airport-terminal`
   * station lands in the departures hall (TRAIN.md §11.4). Landside, a few
   * steps from check-in, beside the front doors on the same kerb wall.
   */
  {
    id: AIRPORT_RAIL_DOOR,
    kind: 'sliding-door',
    room: 'air-landside',
    x: RAIL_DOOR_AT,
    z: DEPTH - 0.12,
    width: 2.4,
    depth: 0.14,
    height: 2.3,
    solid: false,
    interactAt: { x: RAIL_DOOR_AT, z: DEPTH - 1.2, facing: 0 },
  },
  /* Check-in: the carriers' wall, the belt behind the desks, the desks. */
  {
    id: 'air-checkin-backdrop',
    kind: 'checkin-backdrop',
    room: 'air-landside',
    x: 7.5,
    z: 15.05,
    width: 10.8,
    depth: 0.2,
    height: 2.4,
    solid: true,
  },
  {
    id: 'air-bag-belt',
    kind: 'bag-belt',
    room: 'air-landside',
    x: 7.6,
    z: 15.85,
    width: 11.2,
    depth: 0.7,
    height: 0.55,
    solid: true,
  },
  ...DESK_X.map((x, i): Piece => ({
    id: `air-desk-${i + 1}`,
    kind: 'checkin-desk',
    room: 'air-landside',
    x,
    z: CHECKIN_Z,
    width: 2.2,
    depth: 0.8,
    height: 1.05,
    solid: true,
    interactAt: { x, z: CHECKIN_Z + 1.05, facing: 180 },
  })),
  /* The queue: two belted lines in front of the desks, people between them. */
  {
    id: 'air-queue-front',
    kind: 'queue-belt',
    room: 'air-landside',
    x: 7.6,
    z: 19.4,
    width: 8.4,
    depth: 0.1,
    height: 0.95,
    solid: true,
  },
  {
    id: 'air-queue-back',
    kind: 'queue-belt',
    room: 'air-landside',
    x: 6.9,
    z: 20.9,
    width: 8.4,
    depth: 0.1,
    height: 0.95,
    solid: true,
  },
  /* The big board, high on the west wall, and kiosks by the security line. */
  {
    id: 'air-board-landside',
    kind: 'departures-board',
    room: 'air-landside',
    x: 0.2,
    z: 24,
    width: 4.6,
    depth: 0.14,
    height: 1.5,
    rotation: 90,
    elevation: 1.05,
  },
  ...[23.4, 24.8, 26.2].map((z, i): Piece => ({
    id: `air-kiosk-${i + 1}`,
    kind: 'checkin-kiosk',
    room: 'air-landside',
    x: 16.2,
    z,
    width: 0.62,
    depth: 0.5,
    height: 1.55,
    rotation: -90,
    solid: true,
  })),
  {
    id: AIRPORT_INFO_ID,
    kind: 'info-desk',
    room: 'air-landside',
    x: 9.6,
    z: 27.6,
    width: 2.4,
    depth: 1.3,
    height: 1.05,
    solid: true,
    interactAt: { x: 9.6, z: 28.9, facing: 180 },
  },
  seatRow('air-bench-landside', 'air-landside', 3.4, 30.6, 4.2, 0),
  {
    id: 'air-trolleys',
    kind: 'luggage-trolley',
    room: 'air-landside',
    x: 14.3,
    z: 32.6,
    width: 1.8,
    depth: 0.7,
    height: 0.95,
    solid: true,
  },
  {
    id: 'air-tree-door-west',
    kind: 'potted-tree',
    room: 'air-landside',
    x: 1.0,
    z: 33,
    width: 0.8,
    depth: 0.8,
    height: 2,
    solid: true,
  },
  {
    id: 'air-tree-door-east',
    kind: 'potted-tree',
    room: 'air-landside',
    x: 15.9,
    z: 32.6,
    width: 0.8,
    depth: 0.8,
    height: 2,
    solid: true,
  },
  {
    id: 'air-tree-hall',
    kind: 'potted-tree',
    room: 'air-landside',
    x: 1.0,
    z: 18.6,
    width: 0.8,
    depth: 0.8,
    height: 2,
    solid: true,
  },
];

/* ---------------------------------------------------------------- security */

const SECURITY: readonly Piece[] = [
  {
    id: AIRPORT_PASS_GATE_ID,
    kind: 'pass-gate',
    room: 'air-landside',
    x: SECURITY_X,
    z: SECURITY_GAP_Z,
    width: SECURITY_GAP,
    depth: 0.6,
    height: 1.05,
    rotation: 90,
    solid: false,
    interactAt: { x: SECURITY_X - 1.0, z: SECURITY_GAP_Z, facing: 90 },
  },
  {
    id: 'air-tray-table',
    kind: 'tray-table',
    room: 'air-airside',
    x: 20.2,
    z: 18.0,
    width: 3.8,
    depth: 0.7,
    height: 0.82,
    solid: true,
  },
  {
    id: 'air-xray',
    kind: 'xray-tunnel',
    room: 'air-airside',
    x: 21.7,
    z: 18.0,
    width: 1.5,
    depth: 1.0,
    height: 1.35,
    solid: true,
  },
  {
    id: 'air-arch',
    kind: 'security-arch',
    room: 'air-airside',
    x: 19.8,
    z: 20.3,
    width: 1.15,
    depth: 0.5,
    height: 2.2,
    rotation: 90,
    solid: false,
  },
  seatRow('air-bench-recombine', 'air-airside', 23.2, 22.6, 2.4, 270),
];

/* ----------------------------------------------------------------- airside */

const AIRSIDE: readonly Piece[] = [
  /* Two rows facing the glass at each gate, an aisle between them. */
  seatRow('air-gate-row-1', 'air-airside', 29.2, 18.4, 6.0, 180),
  seatRow('air-gate-row-2', 'air-airside', 29.2, 20.7, 6.0, 180),
  seatRow('air-gate-row-3', 'air-airside', 37.0, 18.4, 6.0, 180),
  seatRow('air-gate-row-4', 'air-airside', 37.0, 20.7, 6.0, 180),
  /* Gate 1: its own desk and number, at the west end of the glass. */
  {
    id: 'air-gate-desk-1',
    kind: 'gate-desk',
    room: 'air-airside',
    x: 25.0,
    z: 16.4,
    width: 2.0,
    depth: 0.75,
    height: 1.05,
    solid: true,
    interactAt: { x: 25.0, z: 17.5, facing: 180 },
  },
  {
    id: 'air-gate-totem-1',
    kind: 'gate-totem',
    room: 'air-airside',
    x: 23.3,
    z: 16.3,
    width: 0.6,
    depth: 0.3,
    height: 2.4,
    rotation: 0,
    solid: true,
  },
  /* Gate 2, at the east end, by the bridge. */
  {
    id: AIRPORT_GATE_DESK_ID,
    kind: 'gate-desk',
    room: 'air-airside',
    x: 41.6,
    z: 16.4,
    width: 2.0,
    depth: 0.75,
    height: 1.05,
    solid: true,
    interactAt: { x: 41.6, z: 17.5, facing: 180 },
  },
  {
    id: 'air-gate-totem-2',
    kind: 'gate-totem',
    room: 'air-airside',
    /* Beside the desk, facing the seats, clear of the camera behind a boarding raccoon. */
    x: 39.9,
    z: 16.3,
    width: 0.6,
    depth: 0.3,
    height: 2.4,
    rotation: 0,
    solid: true,
  },
  {
    id: 'air-board-airside',
    kind: 'departures-board',
    room: 'air-airside',
    x: SECURITY_X + 0.2,
    z: 27.2,
    width: 3.6,
    depth: 0.14,
    height: 1.2,
    rotation: 90,
    elevation: 1.15,
  },
  /* Wanderwell, the airside shop, and the cafe beside it. */
  {
    id: 'air-shop-shelf-1',
    kind: 'shop-shelf',
    room: 'air-airside',
    x: 21.6,
    z: 30.4,
    width: 2.4,
    depth: 0.6,
    height: 1.7,
    rotation: 90,
    solid: true,
  },
  {
    id: 'air-shop-shelf-2',
    kind: 'shop-shelf',
    room: 'air-airside',
    x: 24.4,
    z: 33.2,
    width: 3.2,
    depth: 0.6,
    height: 1.7,
    rotation: 180,
    solid: true,
  },
  {
    id: 'air-shop-till',
    kind: 'cafe-counter',
    room: 'air-airside',
    x: 25.2,
    z: 29.6,
    width: 1.8,
    depth: 0.7,
    height: 1.0,
    solid: true,
  },
  {
    id: 'air-cafe-counter',
    kind: 'cafe-counter',
    room: 'air-airside',
    x: 33.6,
    z: 32.6,
    width: 3.4,
    depth: 0.8,
    height: 1.0,
    rotation: 180,
    solid: true,
  },
  {
    id: 'air-cafe-machine',
    kind: 'coffee-machine',
    room: 'air-airside',
    x: 32.6,
    z: 32.7,
    width: 0.5,
    depth: 0.4,
    height: 0.5,
    rotation: 180,
    elevation: 1.0,
  },
  ...[
    [30.4, 28.8],
    [33.4, 28.6],
    [36.4, 28.9],
    [39.6, 28.6],
  ].map(([x, z], i): Piece => ({
    id: `air-cafe-table-${i + 1}`,
    kind: 'cafe-table',
    room: 'air-airside',
    x: x ?? 0,
    z: z ?? 0,
    width: 0.8,
    depth: 0.8,
    height: 0.74,
    solid: true,
  })),
  {
    id: 'air-tree-gate',
    kind: 'potted-tree',
    room: 'air-airside',
    x: 25.0,
    z: 15.2,
    width: 0.8,
    depth: 0.8,
    height: 2,
    solid: true,
  },
  {
    id: 'air-tree-cafe',
    kind: 'potted-tree',
    room: 'air-airside',
    x: 43.0,
    z: 32.8,
    width: 0.8,
    depth: 0.8,
    height: 2,
    solid: true,
  },
];

/* ------------------------------------------------------- glass and columns */

const GLASS_PANEL = 4.4;
const GLASS: readonly Piece[] = [
  ...Array.from({ length: WIDTH / GLASS_PANEL }, (_, i): Piece => ({
    id: `air-glass-${i + 1}`,
    kind: 'curtain-wall',
    room: i * GLASS_PANEL < SECURITY_X ? 'air-landside' : 'air-airside',
    x: GLASS_PANEL * (i + 0.5),
    z: GLASS_Z,
    width: GLASS_PANEL,
    depth: 0.16,
    height: 3.4,
    solid: false,
  })),
  ...[4.4, 13.2, 22, 30.8, 39.6].map((x, i): Piece => ({
    id: `air-column-${i + 1}`,
    kind: 'terminal-column',
    room: x < SECURITY_X ? 'air-landside' : 'air-airside',
    x,
    z: GLASS_Z + 0.4,
    width: 0.46,
    depth: 0.46,
    height: 3.4,
    solid: true,
  })),
];

/* ------------------------------------------------------------------ apron */

/** Where the aircraft at gate 2 stands: its middle, and its nose to the east. */
export const GATE_AIRCRAFT = { x: 33.6, z: 6.6 } as const;

const APRON: readonly Piece[] = [
  {
    id: 'air-aircraft-gate',
    kind: 'aircraft',
    room: 'air-apron',
    x: GATE_AIRCRAFT.x,
    z: GATE_AIRCRAFT.z,
    width: 15,
    depth: 12.6,
    height: 3.6,
    solid: true,
  },
  {
    id: 'air-aircraft-west',
    kind: 'aircraft',
    room: 'air-apron',
    x: 10.4,
    z: 6.8,
    width: 15,
    depth: 12.6,
    height: 3.6,
    solid: true,
  },
  {
    id: 'air-aircraft-hopper',
    kind: 'aircraft',
    room: 'air-apron',
    x: 21.6,
    z: 3.0,
    width: 9,
    depth: 8,
    height: 2.8,
    solid: true,
  },
  {
    id: 'air-bridge',
    kind: 'boarding-bridge',
    room: 'air-apron',
    x: 39.4,
    z: 10.6,
    width: 1.7,
    depth: 6.4,
    height: 2.4,
    solid: true,
  },
  {
    id: 'air-tug',
    kind: 'apron-tug',
    room: 'air-apron',
    x: 42.4,
    z: 5.4,
    width: 1.4,
    depth: 2.2,
    height: 1.1,
    rotation: 0,
    solid: true,
  },
  {
    id: 'air-carts',
    kind: 'baggage-cart',
    room: 'air-apron',
    x: 29.0,
    z: 11.6,
    width: 5.4,
    depth: 1.2,
    height: 1.2,
    solid: true,
  },
  {
    id: 'air-belt-loader',
    kind: 'belt-loader',
    room: 'air-apron',
    x: 27.4,
    z: 9.6,
    width: 1.1,
    depth: 3.4,
    height: 2.2,
    rotation: 20,
    solid: true,
  },
  {
    id: 'air-fuel',
    kind: 'fuel-truck',
    room: 'air-apron',
    x: 4.0,
    z: 11.2,
    width: 4.4,
    depth: 1.8,
    height: 2.0,
    rotation: 0,
    solid: true,
  },
  /* Lead-in lines to both stands, and a stand box under each nose. */
  {
    id: 'air-line-gate',
    kind: 'apron-marking',
    room: 'air-apron',
    x: GATE_AIRCRAFT.x,
    z: GATE_AIRCRAFT.z,
    width: 21,
    depth: 0.16,
    height: 0.01,
  },
  {
    id: 'air-line-west',
    kind: 'apron-marking',
    room: 'air-apron',
    x: 10.4,
    z: 6.8,
    width: 19,
    depth: 0.16,
    height: 0.01,
  },
  {
    id: 'air-line-taxi',
    kind: 'apron-marking',
    room: 'air-apron',
    x: WIDTH / 2,
    z: 1.2,
    width: WIDTH - 1,
    depth: 0.16,
    height: 0.01,
  },
  ...[
    [41.0, 12.6],
    [41.9, 12.6],
    [26.2, 12.8],
    [3.2, 13.2],
  ].map(([x, z], i): Piece => ({
    id: `air-cone-${i + 1}`,
    kind: 'traffic-cone',
    room: 'air-apron',
    x: x ?? 0,
    z: z ?? 0,
    width: 0.3,
    depth: 0.3,
    height: 0.45,
  })),
  /* Across the apron: a hangar and the tower, against the sky-painted wall. */
  {
    id: 'air-hangar',
    kind: 'hangar',
    room: 'air-apron',
    x: 3.0,
    z: 0.9,
    width: 5.6,
    depth: 1.6,
    height: 2.5,
    solid: true,
  },
  {
    id: 'air-tower',
    kind: 'control-tower',
    room: 'air-apron',
    x: 42.6,
    z: 1.1,
    width: 1.8,
    depth: 1.8,
    height: 3.6,
    solid: true,
  },
];

/* -------------------------------------------------------------- wayfinding */

/** A flush granite band in the floor: a walkway a traveller follows without reading. */
const inlay = (
  id: string,
  room: AirRoom,
  x: number,
  z: number,
  width: number,
  depth: number,
): Piece => ({
  id,
  kind: 'floor-inlay',
  room,
  x,
  z,
  width,
  depth,
  height: 0.01,
  solid: false,
});

/** A sign hung from the roof over a walkway. Its id names the pictogram and the arrow. */
const sign = (id: string, room: AirRoom, x: number, z: number, rotation = 0): Piece => ({
  id,
  kind: 'hanging-sign',
  room,
  x,
  z,
  width: 2.2,
  depth: 0.12,
  height: 3.5,
  rotation,
  solid: false,
});

/** A recycling station of three bins. */
const bins = (id: string, room: AirRoom, x: number, z: number, rotation = 0): Piece => ({
  id,
  kind: 'waste-bin',
  room,
  x,
  z,
  width: 1.0,
  depth: 0.36,
  height: 0.88,
  rotation,
  solid: true,
});

const WAYFINDING: readonly Piece[] = [
  /* From the front doors up to the desks, and across the hall to security. */
  inlay('air-inlay-entry', 'air-landside', DOOR_AT, 27.6, 0.9, 10.4),
  inlay('air-inlay-hall', 'air-landside', 8.9, 22.85, 15.6, 0.9),
  /* Airside, from the gates out of security to the far gate. */
  inlay('air-inlay-pier', 'air-airside', 31.2, 24.6, 25.4, 0.9),
  sign('air-sign-checkin', 'air-landside', DOOR_AT, 25.2),
  sign('air-sign-security-r', 'air-landside', 12.4, 22.85),
  sign('air-sign-exit', 'air-landside', DOOR_AT, 31.2),
  sign('air-sign-rail', 'air-landside', RAIL_DOOR_AT, 31.2),
  sign('air-sign-gates-r', 'air-airside', 26.2, 24.6),
  sign('air-sign-gates', 'air-airside', 38.6, 24.6),
  bins('air-bins-hall', 'air-landside', 15.9, 28.6, 270),
  bins('air-bins-recombine', 'air-airside', 25.6, 21.0, 270),
  bins('air-bins-gate', 'air-airside', 43.3, 22.4, 270),
];

const PIECES: readonly Piece[] = [
  ...LANDSIDE,
  ...SECURITY,
  ...AIRSIDE,
  ...GLASS,
  ...APRON,
  ...WAYFINDING,
];

const OBJECTS: readonly InteriorObjectDef[] = PIECES.map((piece) => ({
  id: piece.id,
  kind: piece.kind,
  room: piece.room,
  x: piece.x,
  z: piece.z,
  width: piece.width,
  depth: piece.depth,
  height: piece.height,
  rotation: piece.rotation ?? 0,
  ...(piece.elevation === undefined ? {} : { elevation: piece.elevation }),
  solid: piece.solid ?? false,
  ...(piece.interactAt === undefined ? {} : { interactAt: piece.interactAt }),
  ...(piece.restAt === undefined ? {} : { restAt: piece.restAt }),
}));

/** Riverside International, assembled. */
export const RIVERSIDE_INTL: InteriorDef = {
  id: 'riverside-intl',
  name: 'Riverside International',
  finish: AIRPORT_WALL_FINISH,
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: ROOMS,
  walls: WALLS,
  objects: OBJECTS,
  /* Just inside the doors, looking up the hall. */
  spawnPoints: [{ x: DOOR_AT, z: DEPTH - 1.6 }],
};

/** Where a raccoon arriving by cab stands: inside the doors, facing the hall. */
export const AIRPORT_ARRIVAL = { x: DOOR_AT, z: DEPTH - 1.6 } as const;
/** Where a player off the Glide is put down: just inside the rail door. */
export const AIRPORT_RAIL_ARRIVAL = { x: RAIL_DOOR_AT, z: DEPTH - 1.6 } as const;

/* ------------------------------------------------------------------ people */

/**
 * Who is at their post. Two desks per carrier are open (AIRPORT.md §5), the
 * queue snakes between the belts, an officer stands at the arch and another
 * at the X-ray screen, two agents work the gate, and the ground crew works
 * the aircraft through the glass.
 */
export const AIRPORT_STANDERS: readonly StanderDef[] = [
  /* Check-in agents, behind the desks, facing the hall. */
  { id: 'agent-1', model: 'server', x: 3.6, z: 16.55, facing: 0, busy: true },
  {
    id: 'agent-2',
    model: 'shopkeeper',
    x: 6.2,
    z: 16.55,
    facing: 0,
    busy: true,
    build: { height: 0.95, girth: 0.96 },
  },
  { id: 'agent-3', model: 'influencer', x: 8.8, z: 16.55, facing: 0, busy: true },
  { id: 'agent-4', model: 'student', x: 11.4, z: 16.55, facing: 0, busy: false },
  /* Being served at desk three; desk one serves the queue (`AIRPORT_QUEUES`). */
  { id: 'pax-desk-3', model: 'techbro', x: 8.8, z: 18.35, facing: 180, busy: false },
  /* Ada at the information desk. */
  { id: 'ada', model: 'billpayer', x: 9.6, z: 27.1, facing: 0, busy: true },
  /* At a kiosk. */
  { id: 'pax-kiosk', model: 'cryptodegen', x: 15.5, z: 24.8, facing: 90, busy: true },
  /* Security: Officer Pike at the pass gates, a hand on the reader. */
  { id: 'officer-pass', model: 'caretaker', x: 17.6, z: 22.2, facing: 270, busy: false },
  { id: 'officer-screen', model: 'meterreader', x: 21.9, z: 17.1, facing: 0, busy: true },
  { id: 'officer-arch', model: 'caretaker', x: 20.6, z: 21.2, facing: 270, busy: false },
  { id: 'pax-trays', model: 'freeloader', x: 19.4, z: 18.85, facing: 180, busy: true },
  /* Gate 2. */
  /* Tove at gate 1. */
  { id: 'gate-agent-3', model: 'banker', x: 25.0, z: 15.6, facing: 0, busy: true },
  { id: 'gate-agent-1', model: 'server', x: 41.1, z: 15.6, facing: 0, busy: true },
  {
    id: 'gate-agent-2',
    model: 'shopkeeper',
    x: 42.1,
    z: 15.6,
    facing: 0,
    busy: false,
    build: { height: 0.95, girth: 0.96 },
  },
  { id: 'pax-window', model: 'rider', x: 33.0, z: 15.0, facing: 180, busy: true },
  /* The cafe and the shop. */
  { id: 'barista', model: 'cook', x: 34.4, z: 33.25, facing: 180, busy: true },
  { id: 'pax-cafe', model: 'landlord', x: 34.4, z: 31.6, facing: 0, busy: false },
  { id: 'shop-till', model: 'student', x: 25.2, z: 28.9, facing: 180, busy: true },
  /* The ground crew, through the glass: a marshaller and two loaders. */
  { id: 'marshaller', model: 'rider', x: 42.2, z: 3.6, facing: 270, busy: true },
  { id: 'loader-1', model: 'gymbro', x: 28.6, z: 10.4, facing: 180, busy: true },
  { id: 'loader-2', model: 'caretaker', x: 30.8, z: 10.6, facing: 270, busy: false },
];

/**
 * Passengers waiting. At least half of the gate's seats are taken forty
 * minutes before a departure (AIRPORT.md §5), and the founder's test is
 * people entering and sitting: every one of them takes a free seat before
 * standing, the gate rows first. The last few find the gate full and stand
 * at the glass, watching the aircraft, as people do.
 */
const GATE_ROWS = ['air-gate-row-1', 'air-gate-row-2', 'air-gate-row-3', 'air-gate-row-4'] as const;

const GATE_PASSENGERS: readonly CharacterId[] = [
  'student',
  'musician',
  'banker',
  'influencer',
  'nightowl',
  'cook',
  'techbro',
  'freeloader',
];

export const AIRPORT_VISITORS: readonly VisitorDef[] = [
  ...GATE_PASSENGERS.map((model, i): VisitorDef => ({
    id: `gate-pax-${i + 1}`,
    model,
    /* Spread along the rows rather than filling one from the end. */
    seats: [...GATE_ROWS.slice(i % GATE_ROWS.length), ...GATE_ROWS.slice(0, i % GATE_ROWS.length)],
    stand: { x: 27 + i * 1.6, z: 15.1, facing: 180 },
    busy: i % 3 === 0,
  })),
  {
    id: 'hall-pax-1',
    model: 'caretaker',
    seats: ['air-bench-landside'],
    stand: { x: 6.2, z: 29.6, facing: 0 },
  },
  {
    id: 'hall-pax-2',
    model: 'rider',
    seats: ['air-bench-landside'],
    stand: { x: 4.2, z: 28.8, facing: 90 },
    busy: true,
  },
  {
    id: 'shoes-back-on',
    model: 'boss',
    seats: ['air-bench-recombine'],
  },
];

/**
 * People going somewhere: a traveller walking in from the doors to the
 * queue, a cleaner on the landside loop, and a passenger walking the airside
 * from security to the gate and on to the cafe. Every leg is clear of the
 * furniture, which `rounds.test.ts`-style checks prove.
 */
export const AIRPORT_WALKERS: readonly RoundsDef[] = [
  {
    id: 'walk-arrival',
    name: 'Traveller',
    role: 'Just off the cab',
    model: 'boss',
    build: { height: 0.98, girth: 1.02 },
    pace: 1.15,
    stops: [
      { x: 7.0, z: 32.4, facing: 180, pause: 1.5, busy: false },
      { x: 7.0, z: 25.0, facing: 180, pause: 0, busy: false },
      { x: 12.8, z: 22.2, facing: 270, pause: 4, busy: true },
      { x: 13.6, z: 25.4, facing: 0, pause: 0, busy: false },
      { x: 9.0, z: 31.6, facing: 0, pause: 2, busy: false },
    ],
  },
  {
    id: 'walk-cleaner',
    name: 'Cleaner',
    role: 'Keeps the hall shining',
    model: 'caretaker',
    build: { height: 1.02, girth: 1.06 },
    pace: 0.8,
    stops: [
      { x: 2.4, z: 22.6, facing: 90, pause: 5, busy: true },
      { x: 6.0, z: 25.6, facing: 90, pause: 0, busy: false },
      { x: 13.4, z: 29.4, facing: 0, pause: 5, busy: true },
      { x: 5.6, z: 28.4, facing: 270, pause: 0, busy: false },
    ],
  },
  {
    id: 'walk-airside',
    name: 'Passenger',
    role: 'Looking for gate 2',
    model: 'nightowl',
    build: { height: 1.03, girth: 0.97 },
    pace: 1.05,
    stops: [
      { x: 24.6, z: 20.2, facing: 90, pause: 1, busy: false },
      { x: 33.2, z: 24.6, facing: 90, pause: 0, busy: false },
      { x: 41.2, z: 23.0, facing: 180, pause: 4, busy: true },
      { x: 40.6, z: 26.4, facing: 270, pause: 0, busy: false },
      { x: 31.8, z: 30.8, facing: 180, pause: 5, busy: true },
      { x: 26.6, z: 26.0, facing: 270, pause: 0, busy: false },
    ],
  },
];

/* -------------------------------------------------------------------- copy */

export const AIRPORT_COPY = {
  deskPrompt: 'Check-in',
  infoPrompt: 'Information',
  gatesPrompt: 'Security',
  gatePrompt: 'Gate 2',
  boardTitle: 'Departures',
  arrivalsTitle: 'Arrivals',
  status: {
    scheduled: 'On time',
    checkIn: 'Check-in',
    boarding: 'Boarding',
    closed: 'Gate closed',
    departed: 'Departed',
    delayed: 'Delayed',
  },
  /** What the boards say beside a flight, one or two words each. */
  board: {
    onTime: 'On time',
    delayed: 'Delayed',
    checkIn: 'Check-in open',
    goToGate: 'Go to gate',
    boarding: 'Boarding',
    finalCall: 'Final call',
    gateClosed: 'Gate closed',
    departed: 'Departed',
    approach: 'Landing soon',
    landed: 'Landed',
    baggage: 'Bags on belt',
    arrived: 'Arrived',
  },
  /** The columns along the top of each board. */
  columns: {
    time: 'Time',
    to: 'To',
    from: 'From',
    flight: 'Flight',
    gate: 'Gate',
    belt: 'Belt',
    status: 'Status',
    expected: 'Expected',
  },
  /** The gate screen beside each gate desk. */
  gateScreen: {
    gate: 'Gate',
    next: 'Next from this gate',
    none: 'No departures yet',
    group: 'Now boarding group',
    yours: 'Your flight',
  },
} as const;

/**
 * Every line the flight's own staff say, from the desk to the bridge. Short,
 * plain and ours: twelve words or fewer, no airline-speak codes.
 */
export const AIRPORT_FLIGHT_COPY = {
  staff: {
    desk: { name: 'Juno', role: 'Check-in' },
    security: { name: 'Officer Pike', role: 'Security' },
    gate: { name: 'Marlo', role: 'Gate' },
  },
  deskTitle: 'Check-in',
  deskHello: 'Where to today? Walk-up fares are on the screen.',
  noFlights: 'Nothing checking in right now. Try the board.',
  cabin: { economy: 'Economy', comfort: 'Comfort', business: 'Business' },
  holdBag: 'Hold bag',
  buy: 'Buy and check in',
  sold: 'You are checked in. Pass is on your phone.',
  receipt: 'Flight',
  dropBag: 'Drop bag',
  bagTagged: 'Bag tagged and on the belt.',
  onTicket: 'Your flight',
  seat: 'Seat',
  gate: 'Gate',
  group: 'Group',
  boards: 'Boards',
  total: 'Total',
  scan: 'Scan pass',
  booking: {
    pickFlight: 'Checking in now',
    flights: 'Flights',
    from: 'from',
    cabin: 'Cabin',
    seatAny: 'Any seat',
    seatAnyNote: 'The desk picks one, free.',
    seatPick: 'Pick a seat',
    seatChosen: 'Seat',
    seatTitle: 'Pick your seat',
    seatDone: 'Use this seat',
    legend: { free: 'Free', taken: 'Taken', yours: 'Yours' },
    short: 'Short by',
    lines: { fare: 'Fare', 'walk-up': 'Walk-up', 'hold-bag': 'Hold bag', seat: 'Seat choice' },
    emptyTitle: 'Nothing checking in',
    emptyNext: 'Next check-in opens at',
    emptyNone: 'No more flights today. Try tomorrow.',
    failedTitle: 'Not booked',
    retry: 'Try again',
    otherFlight: 'Pick another flight',
  },
  pass: {
    title: 'Boarding pass',
    from: 'Riverside',
    code: 'Booking',
  },
  cleared: 'Cleared. Trays on the left, shoes stay on.',
  board: 'Board',
  boarded: 'Boarding. Mind the step onto the bridge.',
  wait: 'Your group is not called yet.',
  missed: 'That one has gone. The desk can book the next.',
  refusal: {
    closed: 'Check-in is closed for that flight.',
    'not-flown': 'That cabin does not fly on this route.',
    'cannot-afford': 'Not enough coins for that fare.',
    'already-booked': 'You already hold a ticket for a later flight.',
    'seat-taken': 'Someone just took that seat. Pick another.',
    full: 'That cabin is full. Try another.',
  },
  bagRefusal: {
    'no-ticket': 'Buy a ticket first.',
    'no-hold-bag': 'Your fare has no hold bag.',
    'already-dropped': 'Your bag is already on the belt.',
    closed: 'Bag drop has closed for this flight.',
  },
  securityRefusal: {
    'no-ticket': 'No pass, no gates. Check-in is behind you.',
    departed: 'That flight has gone. Back to the desk.',
  },
  boardRefusal: {
    'no-ticket': 'No pass for this gate.',
    'not-cleared': 'Through security first, please.',
    'bag-not-dropped': 'Your bag is still with you. Desk first.',
    'not-called': 'Your group is not called yet.',
    'gate-closed': 'The gate has closed. The desk can rebook you.',
    'wrong-gate': 'Wrong gate. Yours is on your pass.',
    'already-boarded': 'You are already on board.',
  },
} as const;

/**
 * The check-in line. It runs between the belts, its front at the west end
 * where the belts stop, and desk one calls the next customer: served, they
 * walk off east past the desks and round the end of the belts, and join the
 * back again. Five wait while one is served.
 */
export const AIRPORT_QUEUES: readonly QueueDef[] = [
  {
    id: 'checkin-line',
    served: { x: 3.6, z: 18.4, facing: 180 },
    line: [2.9, 4.4, 5.9, 7.4, 8.9].map((x) => ({ x, z: 20.15 })),
    leave: [
      { x: 4.8, z: 18.85 },
      { x: 12.6, z: 18.95 },
      { x: 12.6, z: 20.15 },
    ],
    people: [
      { id: 'pax-q-0', model: 'banker' },
      { id: 'pax-q-1', model: 'nightowl' },
      { id: 'pax-q-2', model: 'musician' },
      { id: 'pax-q-3', model: 'cook', build: { height: 0.92, girth: 1.04 } },
      { id: 'pax-q-4', model: 'gymbro' },
      { id: 'pax-q-5', model: 'student' },
    ],
    serveSeconds: 14,
    pace: 1.0,
  },
];

/** Everyone in the terminal, for `world/people/`. */
export const AIRPORT_CROWD: PlaceCrowdDef = {
  interior: RIVERSIDE_INTL,
  posted: AIRPORT_STANDERS,
  walkers: AIRPORT_WALKERS,
  visitors: AIRPORT_VISITORS,
  queues: AIRPORT_QUEUES,
};
