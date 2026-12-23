/**
 * The home kit: how a home is written down.
 *
 * Flat 3B is written one object to a dozen lines, which is fine for one
 * flat and unreadable for six floors of homes. Homes are written with the
 * shopfitter's one-line pieces (`city/shopfit.ts`) instead, so a home reads
 * as a plan: what stands where, how big, which way it faces. Nothing here
 * decides anything about the world; it only spells data.
 *
 * The conventions are the flat's, because the renderer and the simulation
 * both read them:
 * - north (z = 0) and west (x = 0) are the full-height walls the camera
 *   looks at; south and east are low, and the street door is in the south;
 * - rotation 0 faces +Z, into the room from the north wall; 90 faces +X;
 * - a solid object only ever turns by a right angle;
 * - anything hung on a wall or stood on a surface is not solid.
 */

import { cutHome } from '../furniture/cutToSize.js';
import type { InteriorDef, InteriorFinish, InteriorRoomDef, WallDef } from '../apartment/types.js';
import { assemble, shellWalls, streetDoor, type Piece, type ShellSpec } from '../city/shopfit.js';
import { STYLE_FINISH } from './styles.js';
import type { HomeStyle } from './types.js';

/** Heights things hang at. The flat's own, so every home matches it. */
export const MOUNT = {
  sill: 0.95,
  picture: 1.3,
  shelf: 1.68,
  high: 2.05,
  worktop: 0.94,
  table: 0.75,
  desk: 0.75,
  coffeeTable: 0.4,
  bedside: 0.5,
  /** A split air conditioner: high on the wall, under the cornice. */
  airCon: 1.98,
  /** A television on the wall, at the eye height of somebody on a sofa. */
  wallTv: 1.05,
  /** A ceiling fan's hub, under a 2.6 m ceiling with room for the blades. */
  ceilingFan: 2.2,
  /** A curtain pole, just under the cornice. */
  curtain: 0.25,
} as const;

/** A low inside wall, the kind the camera looks over. */
export function low(
  id: string,
  from: readonly [number, number],
  to: readonly [number, number],
  openings: readonly (readonly [number, number])[] = [],
): WallDef {
  return {
    id,
    from,
    to,
    kind: 'low',
    thickness: 0.15,
    ...(openings.length === 0 ? {} : { openings: openings.map(([at, width]) => ({ at, width })) }),
  };
}

/** A room, on one line. */
export function room(
  id: string,
  name: string,
  x: readonly [number, number],
  z: readonly [number, number],
  floor: 'board' | 'tile',
): InteriorRoomDef {
  return floor === 'tile' ? { id, name, x, z, floor, warmth: 'cool' } : { id, name, x, z, floor };
}

export interface HomeFloorSpec {
  readonly id: string;
  readonly name: string;
  readonly style: HomeStyle;
  readonly width: number;
  readonly depth: number;
  readonly rooms: readonly InteriorRoomDef[];
  readonly pieces: readonly Piece[];
  /** Where the raccoon appears when nothing else says, in this floor's metres. */
  readonly spawn: { readonly x: number; readonly z: number };
}

/** The floor you come in on from the street: the shell has the street door in it. */
export function groundFloor(
  spec: HomeFloorSpec & { readonly shell: Omit<ShellSpec, 'width' | 'depth'> },
): InteriorDef {
  const shell: ShellSpec = { ...spec.shell, width: spec.width, depth: spec.depth };
  const front = spec.rooms[0]?.id ?? spec.id;
  return floorOf(spec, shellWalls(shell), [streetDoor(shell, doorRoom(spec.rooms, shell, front))]);
}

/** A floor up a stair: four walls and no street door. */
export function upperFloor(
  spec: HomeFloorSpec & { readonly inner: readonly WallDef[] },
): InteriorDef {
  const { id, width: w, depth: d } = spec;
  const walls: readonly WallDef[] = [
    { id: `${id}-north`, from: [0, 0], to: [w, 0], kind: 'exterior', thickness: 0.2 },
    { id: `${id}-west`, from: [0, 0], to: [0, d], kind: 'exterior', thickness: 0.2 },
    { id: `${id}-south`, from: [0, d], to: [w, d], kind: 'exterior', thickness: 0.2 },
    { id: `${id}-east`, from: [w, 0], to: [w, d], kind: 'exterior', thickness: 0.2 },
    ...spec.inner,
  ];
  return floorOf(spec, walls, []);
}

function floorOf(
  spec: HomeFloorSpec,
  walls: readonly WallDef[],
  doors: InteriorDef['objects'],
): InteriorDef {
  const front = spec.rooms[0]?.id ?? spec.id;
  const surfaces: InteriorFinish = STYLE_FINISH[spec.style];
  return {
    id: spec.id,
    name: spec.name,
    width: spec.width,
    depth: spec.depth,
    cellSize: 0.25,
    rooms: spec.rooms,
    walls,
    objects: cutHome([...assemble(spec.id, front, spec.pieces), ...doors]),
    spawnPoints: [spec.spawn],
    surfaces,
  };
}

/** The room the street door opens into: whichever one the door's gap is in. */
function doorRoom(rooms: readonly InteriorRoomDef[], shell: ShellSpec, fallback: string): string {
  const inside = rooms.find(
    (r) => shell.doorAt >= r.x[0] && shell.doorAt <= r.x[1] && r.z[1] >= shell.depth - 0.01,
  );
  return inside?.id ?? fallback;
}
