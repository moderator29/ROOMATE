/**
 * The shopfitter's kit: what every shop interior on the Row is built from.
 *
 * The Green Crate, The Long Night and the Mend each wrote out their own
 * walls, their own door and their own object list by hand, and they agree
 * because three people copied the same idea carefully. Six more shops
 * copying it would be six chances to disagree — a door one metre off its
 * opening, a lip wall on the wrong side for the camera — so the shell, the
 * door and the one-line-per-piece list are written here once and every
 * shop interior after the grocer is assembled out of them.
 *
 * The rules the shell keeps, which every interior in the game already
 * keeps by hand:
 *
 * - **North and west are full height**, so the fixed south-east camera sees
 *   them behind the room; **south and east are low** and get cut to a lip.
 * - **The door is in the low south wall**, where the camera looks over it,
 *   so a player sees themselves arrive.
 * - **The door object carries an interaction point** a step inside it, on
 *   which the street portal hangs; `building.test.ts` fails the build if a
 *   portal's object ever loses it.
 *
 * Pure data. Nothing here draws, rolls a number or reads a clock.
 */

import { DOORWAY_M } from '../interior/ways.js';
import type {
  InteractionPoint,
  InteriorDef,
  InteriorObjectDef,
  InteriorRoomDef,
  ObjectKind,
  Verb,
  WallDef,
} from '../apartment/types.js';

/**
 * One thing standing in a shop, on one line.
 *
 * Short keys on purpose: an interior is a hundred of these, and the long
 * names of `InteriorObjectDef` made the grocer's fittings list a page per
 * crate. `assemble` turns each one into the full record.
 */
export interface Piece {
  /** Left out, the piece is named after its kind and its place in the list. */
  readonly id?: string;
  readonly kind: ObjectKind;
  readonly x: number;
  readonly z: number;
  /** Footprint and height, metres. */
  readonly w: number;
  readonly d: number;
  readonly h: number;
  /** Degrees about Y. Solid pieces keep to right angles. */
  readonly rot?: number;
  /** Metres off the floor, for anything on a shelf or a wall. */
  readonly el?: number;
  readonly solid?: boolean;
  readonly at?: InteractionPoint;
  /** What a player can do to it: a fan is switched, a door is opened. */
  readonly verbs?: readonly Verb[];
  /** Which room it stands in; left out, the interior's first room. */
  readonly room?: string;
}

export interface ShellSpec {
  /** Prefixes every wall and the door id, so two shops never share an id. */
  readonly prefix: string;
  readonly width: number;
  readonly depth: number;
  /** Where the door is in the south wall, measured from its west end. */
  readonly doorAt: number;
  readonly doorWidth?: number;
  /** Further gaps in the south wall beside the door: a garage, a terrace. */
  readonly southOpenings?: readonly { readonly at: number; readonly width: number }[];
  /** Any inside walls: a stockroom partition, a fitting-room screen. */
  readonly inner?: readonly WallDef[];
}

/** The four walls and the opening, in the order every interior lists them. */
export function shellWalls(spec: ShellSpec): readonly WallDef[] {
  const { prefix, width, depth, doorAt } = spec;
  const doorWidth = spec.doorWidth ?? 1.6;
  return [
    { id: `${prefix}-north`, from: [0, 0], to: [width, 0], kind: 'exterior', thickness: 0.2 },
    { id: `${prefix}-west`, from: [0, 0], to: [0, depth], kind: 'exterior', thickness: 0.2 },
    {
      id: `${prefix}-south`,
      from: [0, depth],
      to: [width, depth],
      kind: 'exterior',
      thickness: 0.2,
      openings: [{ at: doorAt, width: doorWidth }, ...(spec.southOpenings ?? [])],
    },
    {
      id: `${prefix}-east`,
      from: [width, 0],
      to: [width, depth],
      kind: 'exterior',
      thickness: 0.2,
    },
    ...(spec.inner ?? []),
  ];
}

/** The id of a shop's street door: what its portal hangs on. */
export function streetDoorId(prefix: string): string {
  return `${prefix}-door-street`;
}

/**
 * The way back out: a door leaf in the south opening, and a spot a step
 * inside it to stand on. The same shape as the grocer's and the Mend's.
 */
export function streetDoor(spec: ShellSpec, room: string): InteriorObjectDef {
  return {
    id: streetDoorId(spec.prefix),
    kind: 'door',
    room,
    x: spec.doorAt,
    z: spec.depth - 0.16,
    width: 0.12,
    /* A house's own front door is one leaf and fills its hole; a shop's stands half back. */
    depth:
      spec.doorWidth === DOORWAY_M.front ? DOORWAY_M.frontLeaf : (spec.doorWidth ?? 1.6) - 0.55,
    height: 2.1,
    rotation: 90,
    solid: false,
    interactAt: { x: spec.doorAt, z: spec.depth - 1.3, facing: 0 },
  };
}

/** Every piece as a full object record, ids made unique within the shop. */
export function assemble(
  prefix: string,
  defaultRoom: string,
  pieces: readonly Piece[],
): readonly InteriorObjectDef[] {
  return pieces.map((piece, index) => ({
    id: piece.id ?? `${prefix}-${piece.kind}-${String(index)}`,
    kind: piece.kind,
    room: piece.room ?? defaultRoom,
    x: piece.x,
    z: piece.z,
    width: piece.w,
    depth: piece.d,
    height: piece.h,
    rotation: piece.rot ?? 0,
    ...(piece.el === undefined ? {} : { elevation: piece.el }),
    solid: piece.solid ?? false,
    ...(piece.at === undefined ? {} : { interactAt: piece.at }),
    ...(piece.verbs === undefined ? {} : { verbs: piece.verbs }),
  }));
}

/**
 * A row of the same small thing along a line, for the goods on a shelf.
 *
 * Evenly spaced from `from` to `to` at a fixed depth, so a shelf of tins is
 * one line of data and moves as one thing. Nothing random: the same shop is
 * laid out the same way on every device.
 */
export function row(
  kind: ObjectKind,
  count: number,
  from: number,
  to: number,
  across: number,
  size: { readonly w: number; readonly d: number; readonly h: number },
  options: { readonly axis?: 'x' | 'z'; readonly el?: number; readonly rot?: number } = {},
): readonly Piece[] {
  const axis = options.axis ?? 'x';
  return Array.from({ length: count }, (_, index) => {
    const along = from + ((to - from) * (index + 0.5)) / count;
    return {
      kind,
      x: axis === 'x' ? along : across,
      z: axis === 'x' ? across : along,
      w: size.w,
      d: size.d,
      h: size.h,
      ...(options.el === undefined ? {} : { el: options.el }),
      ...(options.rot === undefined ? {} : { rot: options.rot }),
    };
  });
}

export interface ShopSpec extends ShellSpec {
  readonly id: string;
  readonly name: string;
  readonly rooms: readonly InteriorRoomDef[];
  readonly pieces: readonly Piece[];
}

/** A whole shop, shell and door and contents, as an interior. */
export function shopInterior(spec: ShopSpec): InteriorDef {
  const front = spec.rooms[0]?.id ?? spec.prefix;
  return {
    id: spec.id,
    name: spec.name,
    width: spec.width,
    depth: spec.depth,
    cellSize: 0.25,
    rooms: spec.rooms,
    walls: shellWalls(spec),
    objects: [...assemble(spec.prefix, front, spec.pieces), streetDoor(spec, front)],
    /* Just inside the door, looking into the shop. */
    spawnPoints: [{ x: spec.doorAt, z: spec.depth - 1.6 }],
  };
}
