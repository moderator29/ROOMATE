/**
 * A room furnished for people, cut for the raccoons who live in it.
 *
 * Places were laid out in a person's sizes: a seat at 0.48 m, a reception
 * desk at 1.05. A raccoon stands 1.09, so he sat with his feet in the air and
 * spoke to the front of a desk. The heights are ruled once, in `REST`; this
 * lays a room's pieces to them, so no place carries its own idea of a chair.
 *
 * Only heights and, on seats too deep to lean back in, depth: a sitter's
 * width is his own (`REST.seat.cut.widthM`). A piece keeps its back where it
 * was, so nothing leaves its wall, and what stands on it comes down with it.
 */

import type { InteriorObjectDef, ObjectKind } from '../apartment/types.js';
import { REST, SEATING } from '../interactions.js';
import { SEAT_SHARE_OF_KIT } from './models.js';
import { KIND_POINTS, acrossFor } from '../points/kindPoints.js';

const { cut } = REST.seat;
const { cutFor } = REST;

/** Where the thing a body uses is, metres: what is sat or lain on. */
const RESTED: Partial<Readonly<Record<ObjectKind, number>>> = {
  chair: cut.cushionM,
  'office-chair': cut.cushionM,
  armchair: cut.cushionM,
  sofa: cut.cushionM,
  banquette: cut.cushionM,
  stool: cut.cushionM,
  'exam-stool': cut.cushionM,
  ottoman: cut.cushionM,
  pouf: cut.cushionM,
  beanbag: cut.cushionM,
  'park-bench': cut.cushionM,
  'waiting-bench': cut.cushionM,
  'gate-seats': cut.cushionM,
  'bar-stool': cutFor.stoolM,
};

/** Drawn from their seat up, so their backs need not shrink as their legs do. */
const OWN_BACK: readonly ObjectKind[] = ['chair', 'office-chair', 'banquette', 'waiting-bench'];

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

/**
 * What a home keeps: its worktops, stood and cooked at with stances cut to
 * them, and the stools that reach them.
 */
const HOME_KEEPS: readonly ObjectKind[] = [
  'counter',
  'sink',
  'basin',
  'reception-desk',
  'bar-counter',
  'bar-stool',
];

/** A seat cut for its depth comes out this much inside the most it may be. */
const JUST_UNDER = 0.98;

/** Pieces whose height is not their top: how far up it is. */
const TOP_SHARE_OF_KIT: Readonly<Record<string, number>> = { 'kit/luxe/vanity-desk': 0.445 };

/** Tables that stand by a bed belong to it, and a bed is not cut here. */
const BEDSIDES: readonly ObjectKind[] = ['side-table', 'coffee-table'];
const BESIDE_BED_M = 0.4;

const DEG = Math.PI / 180;

/** `x`, `z` in `base`'s own axes: across it and out of its front. */
function within(base: InteriorObjectDef, x: number, z: number): readonly [number, number] {
  const turn = base.rotation * DEG;
  const [dx, dz] = [x - base.x, z - base.z];
  return [dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)];
}

/** How far a point is outside `base`'s box, 0 over it. */
function outside(base: InteriorObjectDef, x: number, z: number): number {
  const [across, through] = within(base, x, z);
  return Math.max(0, Math.abs(across) - base.width / 2, Math.abs(through) - base.depth / 2);
}

/** Where it is sat on: as its place wrote it, or where its kind says. */
function seatsOf(piece: InteriorObjectDef): NonNullable<InteriorObjectDef['restAt']> {
  if (piece.restAt !== undefined) return piece.restAt;
  const { x, z, rotation, width, depth, height, elevation = 0 } = piece;
  const [sin, cos] = [Math.sin(rotation * DEG), Math.cos(rotation * DEG)];
  const cushion = SEATING.cushionOfKit[piece.kit ?? ''];
  return (KIND_POINTS[piece.kind] ?? [])
    .filter(({ use }) => use === 'seat')
    .flatMap((def) =>
      acrossFor(def, width).map((across) => {
        const through = (def.v * depth) / 2 + (def.dv ?? 0);
        return {
          x: x + across * cos + through * sin,
          z: z - across * sin + through * cos,
          surfaceY:
            elevation + (cushion ?? height * (def.surfaceOfHeight ?? 0) + (def.surfaceY ?? 0)),
          facing: rotation + def.facing,
          pose: 'sit' as const,
        };
      }),
    );
}

/** The share of a seat's depth that leaves its back in reach of a sitter with his knees over the front. */
function depthKept(piece: InteriorObjectDef): number {
  const { backShareOf } = REST.seat;
  const behind =
    backShareOf[piece.kit ?? ''] ??
    backShareOf[`${piece.kind}/${piece.look ?? ''}`] ??
    backShareOf[piece.kind];
  if (behind === undefined) return 1;
  return Math.min(1, (cut.mostDepthM * JUST_UNDER) / (piece.depth * (1 - behind)));
}

function cutSeat<T extends InteriorObjectDef>(piece: T, to: number): T {
  const seats = seatsOf(piece);
  const was = cushionOf(piece);
  /* No seat of its own, or one low enough already. */
  if (was === undefined || was <= to * 1.001) return piece;
  const base = piece.elevation ?? 0;
  const ownBack =
    piece.kit === undefined
      ? OWN_BACK.includes(piece.kind)
      : SEAT_SHARE_OF_KIT[piece.kit] !== undefined;
  const height = ownBack
    ? to + Math.max(0, piece.height - was) * cut.backKeeps
    : piece.height * (to / was);
  const deep = depthKept(piece);
  /* The back stays on its wall: everything draws in towards it. */
  const [sin, cos] = [Math.sin(piece.rotation * DEG), Math.cos(piece.rotation * DEG)];
  const drawIn = (x: number, z: number): { readonly x: number; readonly z: number } => {
    const back = (within(piece, x, z)[1] + piece.depth / 2) * (1 - deep);
    return { x: x - sin * back, z: z - cos * back };
  };
  return {
    ...piece,
    ...drawIn(piece.x, piece.z),
    depth: piece.depth * deep,
    height,
    restAt: seats.map((anchor) => ({
      ...anchor,
      ...drawIn(anchor.x, anchor.z),
      surfaceY: base + (anchor.surfaceY - base) * (to / was),
      ...(anchor.pillowM === undefined ? {} : { pillowM: anchor.pillowM * (to / was) }),
    })),
  };
}

function cutPiece<T extends InteriorObjectDef>(piece: T, keeps: readonly ObjectKind[]): T {
  if (keeps.includes(piece.kind)) return piece;
  const rested = RESTED[piece.kind];
  if (rested !== undefined) return cutSeat(piece, rested);
  const top = TOPS[piece.kind];
  const was = topOf(piece);
  return top === undefined || was <= top * 1.001
    ? piece
    : { ...piece, height: piece.height * (top / was) };
}

/** How high over its own floor a piece's top is. */
function topOf(piece: InteriorObjectDef): number {
  return piece.height * (TOP_SHARE_OF_KIT[piece.kit ?? ''] ?? 1);
}

/** And its cushion, if it is sat on. */
function cushionOf(piece: InteriorObjectDef): number | undefined {
  if (RESTED[piece.kind] === undefined) return undefined;
  const at = seatsOf(piece).find(({ pose }) => pose === 'sit')?.surfaceY;
  return at === undefined ? undefined : at - (piece.elevation ?? 0);
}

/** What of `base` a thing is stood on: its top or its cushion, over its own floor. */
function under(base: InteriorObjectDef, thing: InteriorObjectDef): 'top' | 'cushion' | null {
  if (thing === base || outside(base, thing.x, thing.z) > 0) return null;
  const up = (thing.elevation ?? 0) - (base.elevation ?? 0);
  if (Math.abs(up - topOf(base)) <= 0.03) return 'top';
  const cushion = cushionOf(base);
  return cushion !== undefined && Math.abs(up - cushion) <= 0.06 ? 'cushion' : null;
}

/** Whether a thing is laid over the whole of a seat, in the seat's own box: a sofa's throw and cushions. */
function drapes(thing: InteriorObjectDef, base: InteriorObjectDef): boolean {
  return (
    thing.kind === 'throw' &&
    RESTED[base.kind] !== undefined &&
    outside(base, thing.x, thing.z) === 0 &&
    thing.width === base.width &&
    thing.height === base.height
  );
}

const boxOf = ({ x, z, depth, height }: InteriorObjectDef) => ({ x, z, depth, height });

export function cutToSize<T extends InteriorObjectDef>(
  pieces: readonly T[],
  keeps: readonly ObjectKind[] = [],
): readonly T[] {
  const tallBeds = pieces.filter(
    ({ kind, height }) => kind === 'bed' && height > cutFor.bedTopM + 0.03,
  );
  const cutOne = (piece: T): T =>
    BEDSIDES.includes(piece.kind) &&
    tallBeds.some((bed) => outside(bed, piece.x, piece.z) < BESIDE_BED_M)
      ? piece
      : cutPiece(piece, keeps);
  return pieces.map((piece) => {
    const own = cutOne(piece);
    for (const base of pieces) {
      const on = under(base, piece);
      if (on === null && !drapes(piece, base)) continue;
      const now = cutOne(base);
      if (now === base) continue;
      if (drapes(piece, base)) return { ...own, ...boxOf(now) };
      const down =
        on === 'top' ? topOf(base) - topOf(now) : (cushionOf(base) ?? 0) - (cushionOf(now) ?? 0);
      return { ...own, elevation: (own.elevation ?? 0) - down };
    }
    return own;
  });
}

/**
 * A home, cut the same way, with the worktops it is cooked and washed up at
 * left as they are, and any piece in `waiting` whose model cannot take the cut yet.
 */
export function cutHome<T extends InteriorObjectDef>(
  pieces: readonly T[],
  waiting: readonly string[] = [],
): readonly T[] {
  const cut = cutToSize(pieces, HOME_KEEPS);
  return pieces.map((piece, i) => (waiting.includes(piece.id) ? piece : (cut[i] ?? piece)));
}
