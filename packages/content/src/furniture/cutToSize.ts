/**
 * A room furnished for people, cut for the raccoons who live in it.
 *
 * The public places were laid out in a person's sizes: a seat at 0.48 m, a
 * reception desk at 1.05. A raccoon's knee is under 0.35 and he stands 1.1,
 * so he sat with his feet in the air and spoke to the front of a desk. The
 * heights are ruled once, in `REST`; this lays a room's pieces to them, so
 * no place carries its own idea of a chair.
 *
 * Only heights and, on seats too deep to lean back in, depth: a sitter's
 * width is his own (`REST.seat.cut.widthM`). A piece keeps its back where it
 * was, so nothing leaves its wall, and what stands on it comes down with it.
 */

import type { InteriorObjectDef, ObjectKind } from '../apartment/types.js';
import { REST } from '../interactions.js';
import { KIND_POINTS } from '../points/kindPoints.js';

const { cut } = REST.seat;
const { cutFor } = REST;

/** Where the thing a body uses is, metres: what is sat or lain on. */
const RESTED: Partial<Readonly<Record<ObjectKind, number>>> = {
  chair: cut.cushionM,
  armchair: cut.cushionM,
  sofa: cut.cushionM,
  ottoman: cut.cushionM,
  'park-bench': cut.cushionM,
  'park-chair': cut.cushionM,
  'waiting-bench': cut.cushionM,
  'gate-seats': cut.cushionM,
  'bar-stool': cutFor.stoolM,
};

/** And the tops. */
const TOPS: Partial<Readonly<Record<ObjectKind, number>>> = {
  table: cutFor.tableM,
  'cafe-table': cutFor.tableM,
  desk: cutFor.tableM,
  'coffee-table': cutFor.coffeeTableM,
  'side-table': cutFor.sideTableM,
  counter: cutFor.worktopM,
  sink: cutFor.worktopM,
  basin: cutFor.worktopM,
  'hotel-desk': cutFor.worktopM,
  'reception-desk': cutFor.worktopM,
  'bar-counter': cutFor.barM,
};

/** Seats a raccoon cannot reach the back of: the share of their depth that leaves him `cut.mostDepthM`. */
const DEPTH: Partial<Readonly<Record<ObjectKind, number>>> = {
  armchair: 0.55,
  'park-bench': 0.8,
  'waiting-bench': 0.74,
  'gate-seats': 0.75,
};

const DEG = Math.PI / 180;

/** Whether `thing` stands on `base`: at the height of its top, over it. */
function standsOn(thing: InteriorObjectDef, base: InteriorObjectDef): boolean {
  if (
    thing === base ||
    Math.abs((thing.elevation ?? 0) - (base.elevation ?? 0) - base.height) > 0.03
  )
    return false;
  const turn = base.rotation * DEG;
  const dx = thing.x - base.x;
  const dz = thing.z - base.z;
  const across = dx * Math.cos(turn) - dz * Math.sin(turn);
  const through = dx * Math.sin(turn) + dz * Math.cos(turn);
  return Math.abs(across) <= base.width / 2 && Math.abs(through) <= base.depth / 2;
}

/** A chair whose place gives it no seat of its own is sat on where its kind says. */
function kindSeat(piece: InteriorObjectDef): InteriorObjectDef['restAt'] {
  const def = piece.kind === 'chair' ? KIND_POINTS.chair?.[0] : undefined;
  if (def?.surfaceY === undefined) return undefined;
  const { x, z, rotation } = piece;
  return [{ x, z, surfaceY: def.surfaceY, facing: rotation + def.facing, pose: 'sit' }];
}

function cutPiece(piece: InteriorObjectDef): InteriorObjectDef {
  const rested = RESTED[piece.kind];
  const restAt = piece.restAt ?? kindSeat(piece);
  const was = restAt?.[0]?.surfaceY;
  const top = TOPS[piece.kind];
  const tall =
    rested !== undefined && was !== undefined ? rested / was : (top ?? piece.height) / piece.height;
  if (tall > 0.999) return piece;
  const deep = rested === undefined ? 1 : (DEPTH[piece.kind] ?? 1);
  /* The back stays on its wall: everything draws in towards it. */
  const turn = piece.rotation * DEG;
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  const drawIn = (x: number, z: number): { readonly x: number; readonly z: number } => {
    const through = (x - piece.x) * sin + (z - piece.z) * cos;
    const back = (through + piece.depth / 2) * (1 - deep);
    return { x: x - sin * back, z: z - cos * back };
  };
  return {
    ...piece,
    ...drawIn(piece.x, piece.z),
    depth: piece.depth * deep,
    height: piece.height * tall,
    ...(restAt === undefined
      ? {}
      : {
          restAt: restAt.map((anchor) => ({
            ...anchor,
            ...drawIn(anchor.x, anchor.z),
            surfaceY: anchor.surfaceY * tall,
          })),
        }),
  };
}

export function cutToSize(pieces: readonly InteriorObjectDef[]): readonly InteriorObjectDef[] {
  return pieces.map((piece) => {
    const base = pieces.find((other) => standsOn(piece, other));
    const own = cutPiece(piece);
    if (base === undefined) return own;
    const now = cutPiece(base);
    return { ...own, elevation: (own.elevation ?? 0) - base.height + now.height };
  });
}
