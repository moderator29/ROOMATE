/**
 * Tern House from the inside: the lobby and the twelfth-floor corridor that
 * lead to Studio 12A, so a player who lives there comes home the way a
 * high-rise is come home to: through the front door, past the desk and the
 * gates, up in the lift, along the corridor, in at their own door.
 *
 * `docs/LANES.md`, "Every building works": a lobby with reception and
 * security gates, a lift bank with a floor display, lifts the player rides
 * to the right floor, a stairwell, real floors with corridors and doors.
 * Lane 10's `TERN_HOUSE` design (`building/designs/tern-house.ts`) is the
 * tower outside; these are the two of its floors that are walked. Its lift
 * rides on the one lift panel every building uses (`LIFT_PLATES`).
 *
 * Matched to `ref-tower-lobby-rooftop-pool.jpg` (a pale stone lobby, glass,
 * a desk and planting) for the quality, never the design.
 */

import { SCALE } from '../world/scale.js';
import { cutHome } from '../furniture/cutToSize.js';
import { DOORWAY_M } from '../interior/ways.js';
import type { InteriorDef, InteriorObjectDef, InteriorRoomDef } from '../apartment/types.js';
import { ceilingLights } from './fittings.js';

/** A plain fitting: furniture, a gate, a door. */
function piece(
  id: string,
  kind: InteriorObjectDef['kind'],
  room: string,
  at: readonly [number, number],
  size: readonly [number, number, number],
  rotation = 0,
  extra: Partial<InteriorObjectDef> = {},
): InteriorObjectDef {
  const [x, z] = at;
  const [width, depth, height] = size;
  return { id, kind, room, x, z, width, depth, height, rotation, solid: true, ...extra };
}

/** Something on a wall or a surface. */
function hung(
  id: string,
  kind: InteriorObjectDef['kind'],
  room: string,
  at: readonly [number, number],
  size: readonly [number, number, number],
  elevation: number,
  rotation = 0,
): InteriorObjectDef {
  return { ...piece(id, kind, room, at, size, rotation), elevation, solid: false };
}

/** A lift car's doors on a north wall, called from in front of them. */
function lift(id: string, room: string, x: number): InteriorObjectDef {
  return piece(id, 'lift', room, [x, 0.2], [1.5, 0.34, 2.3], 0, {
    interactAt: { x, z: 1.4, facing: 180 },
  });
}

/** A flat's front door on the corridor's north wall. */
function flatDoor(id: string, x: number, leaf = 1, high = 2.1): InteriorObjectDef {
  return piece(id, 'door', 'corridor', [x, 0.11], [0.1, leaf, high], 90, {
    verbs: ['open', 'close'],
    interactAt: { x, z: 0.95, facing: 180 },
  });
}

// ---------------------------------------------------------------------- //
// The lobby.
// ---------------------------------------------------------------------- //

const LOBBY_W = 16;
const LOBBY_D = 11;

/** The street doors, on the south face, and where a raccoon stands at them. */
export const TERN_LOBBY_DOOR = { x: 8, z: 10.0 } as const;

const LOBBY_ROOMS: readonly InteriorRoomDef[] = [
  {
    id: 'lift-hall',
    name: 'Lift hall',
    x: [0, 10],
    z: [0, 3.2],
    floor: 'tile',
    surface: 'terrazzo',
  },
  { id: 'stairwell', name: 'Stair', x: [10, 13], z: [0, 3.2], floor: 'tile', surface: 'concrete' },
  {
    id: 'mail',
    name: 'Post room',
    x: [13, LOBBY_W],
    z: [0, 3.2],
    floor: 'tile',
    surface: 'terrazzo',
  },
  {
    id: 'lobby',
    name: 'Lobby',
    x: [0, LOBBY_W],
    z: [3.2, LOBBY_D],
    floor: 'tile',
    surface: 'terrazzo',
  },
];

export const TERN_LOBBY: InteriorDef = {
  id: 'tern-house-lobby',
  name: 'Tern House lobby',
  style: 'modern-home',
  width: LOBBY_W,
  depth: LOBBY_D,
  cellSize: 0.25,
  rooms: LOBBY_ROOMS,
  walls: [
    { id: 'north', from: [0, 0], to: [LOBBY_W, 0], kind: 'exterior', thickness: 0.3 },
    { id: 'west', from: [0, 0], to: [0, LOBBY_D], kind: 'exterior', thickness: 0.3 },
    {
      id: 'south',
      from: [0, LOBBY_D],
      to: [LOBBY_W, LOBBY_D],
      kind: 'exterior',
      thickness: 0.3,
      openings: [{ at: TERN_LOBBY_DOOR.x, width: 2.4 }],
    },
    { id: 'east', from: [LOBBY_W, 0], to: [LOBBY_W, LOBBY_D], kind: 'exterior', thickness: 0.3 },
    {
      id: 'core-front',
      from: [0, 3.2],
      to: [LOBBY_W, 3.2],
      kind: 'partition',
      thickness: 0.16,
      openings: [
        { at: 4.8, width: 3.2 },
        { at: 11.5, width: DOORWAY_M.inner },
        { at: 14.5, width: 1.4 },
      ],
    },
    { id: 'stair-west', from: [10, 0], to: [10, 3.2], kind: 'partition', thickness: 0.16 },
    { id: 'stair-east', from: [13, 0], to: [13, 3.2], kind: 'partition', thickness: 0.16 },
  ],
  objects: cutHome([
    // The lift hall: two cars, a call panel between them, a bench.
    lift('lift-lobby-1', 'lift-hall', 3.2),
    lift('lift-lobby-2', 'lift-hall', 6.4),
    hung('art-lift-hall', 'picture', 'lift-hall', [8.6, 0.17], [1.2, 0.04, 0.9], 1.3),
    piece('plant-lift-hall', 'potted-tree', 'lift-hall', [9.6, 0.6], [0.6, 0.6, 1.8]),
    /* Two seats with room for two heads: at 1.6 it was cut into three. */
    piece('bench-lift-hall', 'waiting-bench', 'lift-hall', [8.6, 0.55], [1.5, 0.5, 0.45]),
    piece('bin-lift-hall', 'pedal-bin', 'lift-hall', [9.6, 2.7], [0.32, 0.32, 0.5]),

    // The security line: three gates between the lobby and the lifts.
    piece('gate-1', 'pass-gate', 'lobby', [3.6, 3.75], [0.9, 0.6, 1.05], 0, { solid: false }),
    piece('gate-2', 'pass-gate', 'lobby', [4.8, 3.75], [0.9, 0.6, 1.05], 0, { solid: false }),
    piece('gate-3', 'pass-gate', 'lobby', [6.0, 3.75], [0.9, 0.6, 1.05], 0, { solid: false }),

    // The stair core and the post room.
    piece('stair-core', 'stair', 'stairwell', [11.5, 1.45], [2.4, 2.4, 2.6], 0, {
      interactAt: { x: 11.5, z: 3.9, facing: 180 },
    }),
    hung('exit-sign', 'wayfinding-sign', 'stairwell', [10.1, 2.9], [0.4, 0.04, 0.25], 2.3, 90),
    piece('grit-bin', 'pedal-bin', 'stairwell', [12.7, 2.95], [0.3, 0.3, 0.5]),
    piece('postboxes', 'postbox', 'mail', [14.5, 0.3], [2.4, 0.3, 1.6]),
    piece('parcel-shelf', 'sideboard', 'mail', [15.7, 1.7], [1.2, 0.4, 0.9], 270),
    hung('parcels', 'basket', 'mail', [15.7, 1.6], [0.5, 0.36, 0.3], 0.9),

    // Reception: the desk, the concierge, the directory. Clear of the way from the post room to the street.
    piece('reception', 'reception-desk', 'lobby', [14.2, 6.4], [2.8, 0.8, 1.05], 270, {
      verbs: ['use'],
      interactAt: { x: 13.2, z: 6.4, facing: 90 },
    }),
    piece('concierge', 'staff', 'lobby', [15.1, 6.4], [0.5, 0.5, 1.2], 270),
    hung('screen-desk', 'tv', 'lobby', [14.35, 6.0], [0.5, 0.05, 0.32], 1.05, 270),
    piece('directory', 'wayfinding-sign', 'lobby', [9.6, 8.8], [0.5, 0.3, 1.9]),

    // The waiting corner by the glass.
    hung('glass-west', 'glazing', 'lobby', [0, 7.2], [4.4, 0.3, 2.35], 0.15, 90),
    piece('rug-lobby', 'rug', 'lobby', [2.8, 7.2], [3.2, 2.6, 0.01], 0, { solid: false }),
    piece('sofa-lobby', 'sofa', 'lobby', [1.0, 7.2], [2.2, 0.9, 0.78], 90, {
      verbs: ['use'],
      interactAt: { x: 2.1, z: 5.6, facing: 270 },
      restAt: [
        { x: 1.06, z: 6.7, surfaceY: 0.43, facing: 90, pose: 'sit' },
        { x: 1.06, z: 7.7, surfaceY: 0.43, facing: 90, pose: 'sit' },
      ],
    }),
    piece('armchair-lobby', 'armchair', 'lobby', [4.4, 7.2], [0.75, 0.75, 0.8], 270),
    piece('table-lobby', 'coffee-table', 'lobby', [2.8, 7.2], [0.6, 1.1, 0.4]),
    hung('books-lobby', 'books', 'lobby', [2.8, 7.0], [0.3, 0.22, 0.06], 0.4),
    piece('floor-lamp-lobby', 'floor-lamp', 'lobby', [0.6, 9.0], [0.4, 0.4, 1.5]),

    // Planting either side of the doors, and the doors.
    piece('plant-door-west', 'potted-tree', 'lobby', [5.9, 10.2], [0.7, 0.7, 2.0]),
    piece('plant-door-east', 'potted-tree', 'lobby', [10.1, 10.2], [0.7, 0.7, 2.0]),
    piece('plant-desk', 'plant', 'lobby', [15.4, 9.8], [0.6, 0.6, 1.2]),
    piece('bin-lobby', 'pedal-bin', 'lobby', [11.2, 10.4], [0.34, 0.34, 0.55]),
    piece(
      'tern-door-street',
      'sliding-door',
      'lobby',
      [TERN_LOBBY_DOOR.x, LOBBY_D - 0.1],
      [2.4, 0.2, 2.2],
      0,
      {
        solid: false,
        interactAt: { x: TERN_LOBBY_DOOR.x, z: TERN_LOBBY_DOOR.z, facing: 0 },
      },
    ),
    ...ceilingLights(LOBBY_ROOMS),
  ]),
  spawnPoints: [{ x: TERN_LOBBY_DOOR.x, z: TERN_LOBBY_DOOR.z }],
};

// ---------------------------------------------------------------------- //
// The twelfth floor: the lifts, the corridor, the doors.
// ---------------------------------------------------------------------- //

const LANDING_W = 14;
const LANDING_D = 4.5;

const LANDING_ROOMS: readonly InteriorRoomDef[] = [
  {
    id: 'lift-lobby',
    name: 'Lift lobby',
    x: [0, 4.2],
    z: [0, LANDING_D],
    floor: 'tile',
    surface: 'terrazzo',
  },
  {
    id: 'corridor',
    name: 'Corridor',
    x: [4.2, LANDING_W],
    z: [0, LANDING_D],
    floor: 'board',
    surface: 'oak',
  },
];

export const TERN_LANDING_12: InteriorDef = {
  id: 'tern-house-12',
  name: 'Tern House, twelfth floor',
  style: 'modern-home',
  width: LANDING_W,
  depth: LANDING_D,
  cellSize: 0.25,
  rooms: LANDING_ROOMS,
  walls: [
    {
      id: 'north',
      from: [0, 0],
      to: [LANDING_W, 0],
      kind: 'exterior',
      thickness: 0.25,
      /* A friend lives behind 12A, and his door is seen to open. */
      openings: [{ at: 6, width: DOORWAY_M.front }],
    },
    {
      id: 'west',
      from: [0, 0],
      to: [0, LANDING_D],
      kind: 'exterior',
      thickness: 0.25,
      openings: [{ at: 3.5, width: DOORWAY_M.front }],
    },
    {
      id: 'south',
      from: [0, LANDING_D],
      to: [LANDING_W, LANDING_D],
      kind: 'exterior',
      thickness: 0.25,
    },
    {
      id: 'east',
      from: [LANDING_W, 0],
      to: [LANDING_W, LANDING_D],
      kind: 'exterior',
      thickness: 0.25,
    },
    {
      id: 'lobby-corridor',
      from: [4.2, 0],
      to: [4.2, LANDING_D],
      kind: 'partition',
      thickness: 0.14,
      openings: [{ at: 2.7, width: 1.6 }],
    },
  ],
  objects: cutHome([
    lift('lift-12-1', 'lift-lobby', 1.1),
    lift('lift-12-2', 'lift-lobby', 3.0),
    piece('door-stair-12', 'door', 'lift-lobby', [0.11, 3.5], [0.1, DOORWAY_M.frontLeaf, 2.1], 0, {
      interactAt: { x: 0.9, z: 3.5, facing: -90 },
    }),
    hung('fire-sign', 'wayfinding-sign', 'lift-lobby', [0.14, 2.4], [0.4, 0.04, 0.3], 2.2, 90),
    piece('plant-lift-12', 'plant', 'lift-lobby', [3.75, 4.05], [0.5, 0.5, 1.1]),
    piece('bench-lift-12', 'waiting-bench', 'lift-lobby', [2.0, 4.15], [1.2, 0.4, 0.45]),

    // The corridor: three doors on this side, a runner, art, a bench, a bin.
    flatDoor('door-12a', 6.0, DOORWAY_M.frontLeaf, SCALE.door.height),
    flatDoor('door-12b', 9.2),
    flatDoor('door-12c', 12.4),
    piece('runner-12', 'rug', 'corridor', [9.1, 2.6], [9.0, 1.1, 0.01], 0, { solid: false }),
    hung('art-12-1', 'picture', 'corridor', [7.6, 0.14], [0.8, 0.04, 0.6], 1.35),
    hung('art-12-2', 'picture', 'corridor', [10.8, 0.14], [0.8, 0.04, 0.6], 1.35),
    piece('bench-12', 'waiting-bench', 'corridor', [13.4, 2.4], [1.4, 0.45, 0.45], 270),
    piece('bin-12', 'pedal-bin', 'corridor', [13.55, 4.05], [0.32, 0.32, 0.5]),
    piece('plant-12', 'plant', 'corridor', [13.5, 0.55], [0.5, 0.5, 1.1]),
    hung('window-12', 'glazing', 'lift-lobby', [0, 1.4], [1.4, 0.25, 1.6], 0.6, 90),
    ...ceilingLights(LANDING_ROOMS),
  ]),
  spawnPoints: [{ x: 2.0, z: 1.6 }],
};
