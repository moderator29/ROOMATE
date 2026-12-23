/**
 * The Long Night: the first place in the game that exists to be *in*.
 *
 * Every other interior the game has built is somewhere you go to do
 * something — a flat, a landing, a shop floor. Directive 2 §12 asks for
 * indoor entertainment and `DistrictKind` has carried `entertainment` with
 * no instance since the district engine was written. This is the instance:
 * a room on Fairlight Square with a bar at one end, a stage at the other
 * and a games room behind the folding screen.
 *
 * What the art is matching, as `CLAUDE.md` §5 asks:
 * - **Apartment reference 04**, the target, for material language: green to
 *   a pale rail, chunky low-poly masses, flat matte colour. A venue in
 *   another material language would read as another game the moment the
 *   door shut, which the world directive forbids by name.
 * - **`docs/refs/sheets/batch-2A-social-venue-kit.png`** for the kit, and
 *   **`docs/refs/sheets/bonus-venue-entertainment.png`** and
 *   **`docs/refs/sheets/bonus-games-room-and-living.png`** for what is in
 *   the games end. Silhouette only: those sheets are glossy renders and
 *   `docs/GRAPHICS.md` §0 governs.
 *
 * It costs no downloaded bytes. Every object is a kind the procedural kit
 * builds out of boxes, so the whole venue ships as a few hundred bytes of
 * data and merges into a handful of draw calls.
 */

import { frontWindows } from '../interior/frontWindows.js';
import type { InteriorDef, InteriorObjectDef, RestAnchor, WallDef } from '../apartment/types.js';
import { cutToSize } from '../furniture/cutToSize.js';
import { SQUARE_PAVILION, SQUARE_VENUE_PLACE } from './square.js';

/** The plan, in metres. The pavilion's own footprint, less its walls. */
const WIDTH = SQUARE_PAVILION.width;
const DEPTH = SQUARE_PAVILION.depth;

/**
 * North and west are full height so the fixed south-east camera sees them
 * behind the room; south and east are low and get cut to a lip, exactly as
 * the flat, the landings and the grocer do.
 *
 * The door is in the low south wall, where the grocer's is, for the same
 * reason: it is the wall the camera looks over, so a player can see
 * themselves arrive through it.
 */
const WALLS: readonly WallDef[] = [
  { id: 'venue-north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.2 },
  { id: 'venue-west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.2 },
  {
    id: 'venue-south',
    from: [0, DEPTH],
    to: [WIDTH, DEPTH],
    kind: 'exterior',
    thickness: 0.2,
    openings: [{ at: 4.2, width: 1.8 }],
  },
  { id: 'venue-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.2 },
  /* The screen wall between the bar and the games end: low, so the camera
     sees over it and the room still reads as one room. */
  {
    id: 'venue-divide',
    from: [WIDTH * 0.58, 0],
    to: [WIDTH * 0.58, DEPTH * 0.62],
    kind: 'low',
    thickness: 0.18,
  },
];

const ROOMS = [
  {
    id: 'venue-floor',
    name: 'The front room',
    x: [0, WIDTH * 0.58],
    z: [0, DEPTH],
    floor: 'board',
    warmth: 'warm',
  } as const,
  {
    id: 'venue-games',
    name: 'The games room',
    x: [WIDTH * 0.58, WIDTH],
    z: [0, DEPTH],
    floor: 'board',
    warmth: 'warm',
  } as const,
];

interface Piece {
  readonly kind: InteriorObjectDef['kind'];
  readonly room: 'venue-floor' | 'venue-games';
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly rotation?: number;
  readonly elevation?: number;
  readonly solid?: boolean;
  /** Where people sit on it, from its middle: metres along the plan, and the way they face. */
  readonly seats?: readonly {
    readonly dx: number;
    readonly dz: number;
    readonly facing: number;
  }[];
}

/**
 * What stands in the room.
 *
 * The bar runs along the north wall where the camera looks straight at it;
 * the stage is in the north-east corner of the front room with the speakers
 * flanking it; seating fills the middle and the south edge, which is the
 * part of the floor a player walks through. The games end is behind the low
 * divide: pool under the pendants, table football beside it, the dart
 * cabinet on the end wall and the jukebox by the way in.
 */
const PIECES: readonly Piece[] = [
  // --- The bar, along the north wall ---
  {
    kind: 'bar-counter',
    room: 'venue-floor',
    x: 2.9,
    z: 1.5,
    width: 4.2,
    depth: 0.7,
    height: 1.05,
    solid: true,
  },
  {
    kind: 'bar-stool',
    room: 'venue-floor',
    x: 1.6,
    z: 2.5,
    width: 0.38,
    depth: 0.38,
    height: 0.74,
  },
  {
    kind: 'bar-stool',
    room: 'venue-floor',
    x: 2.7,
    z: 2.5,
    width: 0.38,
    depth: 0.38,
    height: 0.74,
  },
  {
    kind: 'bar-stool',
    room: 'venue-floor',
    x: 3.8,
    z: 2.5,
    width: 0.38,
    depth: 0.38,
    height: 0.74,
  },
  {
    kind: 'bar-stool',
    room: 'venue-floor',
    x: 4.9,
    z: 2.5,
    width: 0.38,
    depth: 0.38,
    height: 0.74,
  },
  {
    kind: 'drinks-machine',
    room: 'venue-floor',
    x: 6.1,
    z: 1.0,
    width: 0.8,
    depth: 0.55,
    height: 1.5,
    solid: true,
  },
  {
    kind: 'display-case',
    room: 'venue-floor',
    x: 0.9,
    z: 1.1,
    width: 1.2,
    depth: 0.6,
    height: 1.2,
    solid: true,
  },

  // --- The stage, in the corner, with its speakers ---
  {
    kind: 'stage',
    room: 'venue-floor',
    x: 7.3,
    z: 8.6,
    width: 3.2,
    depth: 2.4,
    height: 0.3,
    rotation: 180,
  },
  {
    kind: 'speaker',
    room: 'venue-floor',
    x: 5.7,
    z: 7.4,
    width: 0.44,
    depth: 0.4,
    height: 0.86,
    rotation: 200,
    solid: true,
  },
  {
    kind: 'speaker',
    room: 'venue-floor',
    x: 8.2,
    z: 10.6,
    width: 0.44,
    depth: 0.4,
    height: 0.86,
    rotation: 160,
    solid: true,
  },
  {
    kind: 'dj-booth',
    room: 'venue-floor',
    x: 6.0,
    z: 10.3,
    width: 1.5,
    depth: 0.7,
    height: 1.0,
    rotation: 150,
    solid: true,
  },

  // --- The floor: seating, tables, the warm corner ---
  {
    kind: 'banquette',
    room: 'venue-floor',
    /* Clear of the way in, which runs straight from the door at 4.2. */
    x: 2.0,
    z: 10.9,
    width: 3.4,
    depth: 0.8,
    height: 1.0,
    rotation: 180,
    solid: true,
  },
  {
    kind: 'cafe-table',
    room: 'venue-floor',
    x: 1.6,
    z: 9.25,
    width: 0.8,
    depth: 0.8,
    height: 0.74,
  },
  {
    kind: 'cafe-table',
    room: 'venue-floor',
    x: 2.9,
    z: 9.25,
    width: 0.8,
    depth: 0.8,
    height: 0.74,
  },
  {
    kind: 'armchair',
    room: 'venue-floor',
    x: 1.3,
    z: 8.3,
    width: 0.9,
    depth: 0.88,
    height: 0.82,
    rotation: 20,
    seats: [{ dx: 0, dz: 0.05, facing: 20 }],
  },
  {
    kind: 'armchair',
    room: 'venue-floor',
    x: 3.6,
    z: 8.3,
    width: 0.9,
    depth: 0.88,
    height: 0.82,
    rotation: 340,
    seats: [{ dx: 0, dz: 0.05, facing: 340 }],
  },
  {
    kind: 'barrel-table',
    room: 'venue-floor',
    x: 5.2,
    z: 5.2,
    width: 0.68,
    depth: 0.68,
    height: 1.05,
    solid: true,
  },
  {
    kind: 'barrel-table',
    room: 'venue-floor',
    x: 1.4,
    z: 5.4,
    width: 0.68,
    depth: 0.68,
    height: 1.05,
    solid: true,
  },
  {
    kind: 'fireplace',
    room: 'venue-floor',
    x: 8.3,
    z: 0.9,
    width: 1.5,
    depth: 0.7,
    height: 2.3,
    solid: true,
  },
  { kind: 'beanbag', room: 'venue-floor', x: 7.6, z: 2.6, width: 0.86, depth: 0.86, height: 0.6 },
  { kind: 'beanbag', room: 'venue-floor', x: 8.6, z: 3.4, width: 0.82, depth: 0.82, height: 0.58 },
  {
    kind: 'coat-stand',
    room: 'venue-floor',
    x: 0.8,
    z: 4.4,
    width: 0.5,
    depth: 0.5,
    height: 1.75,
    solid: true,
  },
  {
    kind: 'bin-station',
    room: 'venue-floor',
    x: 0.9,
    z: 6.6,
    width: 1.0,
    depth: 0.55,
    height: 0.9,
    solid: true,
  },
  { kind: 'plant', room: 'venue-floor', x: 8.7, z: 6.2, width: 0.7, depth: 0.7, height: 1.2 },
  {
    kind: 'rope-barrier',
    room: 'venue-floor',
    x: 6.6,
    z: 6.4,
    width: 1.9,
    depth: 0.3,
    height: 1.0,
    rotation: 90,
  },

  // --- Light, hung over the room ---
  {
    kind: 'pendant-lamp',
    room: 'venue-floor',
    x: 2.4,
    z: 9.6,
    width: 0.46,
    depth: 0.46,
    height: 0.65,
    elevation: 2.35,
  },
  {
    kind: 'pendant-lamp',
    room: 'venue-floor',
    x: 3.3,
    z: 5.0,
    width: 0.46,
    depth: 0.46,
    height: 0.65,
    elevation: 2.35,
  },
  {
    kind: 'pendant-lamp',
    room: 'venue-games',
    x: 11.4,
    z: 3.0,
    width: 0.46,
    depth: 0.46,
    height: 0.65,
    elevation: 2.35,
  },
  {
    kind: 'pendant-lamp',
    room: 'venue-games',
    x: 13.2,
    z: 3.0,
    width: 0.46,
    depth: 0.46,
    height: 0.65,
    elevation: 2.35,
  },

  // --- The games end ---
  {
    kind: 'pool-table',
    room: 'venue-games',
    x: 12.3,
    z: 3.0,
    width: 2.5,
    depth: 1.4,
    height: 0.8,
    solid: true,
  },
  {
    kind: 'foosball',
    room: 'venue-games',
    x: 12.3,
    z: 6.4,
    width: 1.5,
    depth: 0.9,
    height: 0.9,
    solid: true,
  },
  {
    kind: 'dart-cabinet',
    room: 'venue-games',
    x: 15.75,
    z: 1.6,
    width: 0.9,
    depth: 0.3,
    height: 0.8,
    rotation: 270,
    elevation: 0.9,
    solid: false,
  },
  {
    kind: 'jukebox',
    room: 'venue-games',
    x: 9.8,
    z: 1.2,
    width: 0.9,
    depth: 0.6,
    height: 1.6,
    rotation: 40,
    solid: true,
  },
  {
    kind: 'popcorn-machine',
    room: 'venue-games',
    x: 15.1,
    z: 8.2,
    width: 0.8,
    depth: 0.7,
    height: 1.6,
    rotation: 270,
    solid: true,
  },
  {
    kind: 'folding-screen',
    room: 'venue-games',
    x: 9.6,
    z: 8.0,
    width: 1.8,
    depth: 0.5,
    height: 1.7,
    rotation: 90,
    solid: true,
  },
  {
    kind: 'armchair',
    room: 'venue-games',
    x: 13.8,
    z: 9.8,
    width: 0.9,
    depth: 0.88,
    height: 0.82,
    rotation: 200,
  },
  { kind: 'beanbag', room: 'venue-games', x: 12.4, z: 10.0, width: 0.86, depth: 0.86, height: 0.6 },
  {
    kind: 'speaker',
    room: 'venue-games',
    x: 15.4,
    z: 4.8,
    width: 0.44,
    depth: 0.4,
    height: 0.86,
    rotation: 270,
    solid: true,
  },
  { kind: 'plant', room: 'venue-games', x: 9.8, z: 10.6, width: 0.7, depth: 0.7, height: 1.3 },
];

/**
 * The way back out. A door in the west wall, with somewhere to stand to use
 * it — the portal data hangs on this object by id, and the building tests
 * fail the build if it ever loses its interaction point.
 */
const DOOR: InteriorObjectDef = {
  id: 'venue-door-square',
  kind: 'door',
  room: 'venue-floor',
  x: 4.2,
  z: DEPTH - 0.16,
  width: 0.12,
  depth: 1.75,
  height: 2.1,
  rotation: 90,
  solid: false,
  interactAt: { x: 4.2, z: DEPTH - 1.3, facing: 0 },
};

/** A bar shows the street little, and the street a bar less. */
const SMALL_PANE = { width: 1.6, height: 0.8, sill: 1.35 } as const;

const OBJECTS: readonly InteriorObjectDef[] = [
  ...PIECES.map((piece, index) => ({
    id: `venue-${piece.kind}-${index}`,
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
    ...(piece.seats === undefined
      ? {}
      : {
          restAt: piece.seats.map(({ dx, dz, facing }): RestAnchor => ({
            x: piece.x + dx,
            z: piece.z + dz,
            surfaceY: 0.46,
            facing,
            pose: 'sit',
          })),
        }),
  })),
  DOOR,
  ...frontWindows('venue', 'venue-floor', { z: DEPTH }, [7.4], SMALL_PANE),
  ...frontWindows('venue', 'venue-games', { z: DEPTH }, [12], SMALL_PANE),
];

/** The venue, assembled. Data, like every other interior in the game. */
export const THE_LONG_NIGHT: InteriorDef = {
  id: 'the-long-night',
  name: 'The Long Night',
  style: 'bar',
  ceiling: 3,
  paint: { ceiling: '#33272b' },
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: ROOMS,
  walls: WALLS,
  objects: cutToSize(OBJECTS),
  /* Just inside the door, looking into the room. Arrival is the place's. */
  spawnPoints: [{ x: 4.2, z: DEPTH - 1.6 }],
};

/** The place this interior stands at. Re-exported so `places.ts` reads one name. */
export const THE_LONG_NIGHT_PLACE = SQUARE_VENUE_PLACE;
