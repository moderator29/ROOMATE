/**
 * Interaction points in a room, worked out from the furniture in it (W-07).
 *
 * `packages/content/src/points/kindPoints.ts` says where a kind's points are
 * in its own frame. This places them: turned with the piece, a row counted
 * off its width, each with the floor spot a raccoon walks to first. The
 * player and the people in a place read the same list and claim from the
 * same occupancy, so two bodies never share a cushion.
 *
 * Pure: the only randomness is the seeded generator the caller hands in.
 */

import {
  POINT_TUNING,
  pointsOfKind,
  type ClipSlot,
  type KindPointDef,
  type ObjectKind,
  type PointUse,
  type RestAnchor,
  type RestPose,
} from '@roomate/content';
import { nextInt, type RngState } from '../core/rng.js';

const DEG = Math.PI / 180;

/** The least a piece has to say about itself to have its points placed. */
export interface PlacedPiece {
  readonly id: string;
  /** One of Lane 7's kinds, or the name of a piece whose points are handed in. */
  readonly kind: ObjectKind | (string & {});
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly elevation?: number;
  readonly rotation: number;
  /**
   * Where the author says a raccoon stands to use it. When a piece has one,
   * its held points are approached from there: the chair tucked under a
   * table is reached from the side somebody chose, not from under the table.
   */
  readonly interactAt?: { readonly x: number; readonly z: number };
  /** The seats and places to lie its author gave it: their heights are the piece's own, the kind's only a rule. */
  readonly restAt?: readonly RestAnchor[];
}

export interface PlacedPoint {
  /** `sofa:seat:0`. Stable for a piece that does not move. */
  readonly id: string;
  readonly pieceId: string;
  readonly kind: string;
  readonly use: PointUse;
  readonly clip: ClipSlot;
  /** Where the body ends up, in the room's metres. */
  readonly x: number;
  readonly z: number;
  /** The surface under it: a seat's top, a mattress, or the floor. */
  readonly y: number;
  /** Degrees, the way the rest of the room measures facing. */
  readonly facing: number;
  /** The floor spot to walk to first. The point itself for standing uses. */
  readonly approach: { readonly x: number; readonly z: number };
  /**
   * Every side a seat can be reached from, best first: its front, then its
   * sides, then behind it. A chair pulled up to a desk faces the desk, so
   * its front is under the desk and it is reached from a side. `approachFor`
   * picks the first one a body can stand on.
   */
  readonly approaches: readonly { readonly x: number; readonly z: number }[];
}

function turn(lx: number, lz: number, rotation: number): { x: number; z: number } {
  const angle = rotation * DEG;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: lx * cos + lz * sin, z: -lx * sin + lz * cos };
}

const round3 = (value: number): number => Math.round(value * 1000) / 1000;

/** The positions across the width a point is repeated at, in metres from centre. */
function acrossFor(def: KindPointDef, width: number): readonly number[] {
  if (def.row === undefined) return [(def.u * width) / 2 + (def.du ?? 0)];
  const usable = Math.max(0, width - def.row.inset * 2);
  const count = Math.max(1, Math.round(usable / def.row.pitch));
  const pitch = usable / count;
  return Array.from({ length: count }, (_, i) => -usable / 2 + pitch * (i + 0.5) + (def.du ?? 0));
}

/** An authored seat this near one of the kind's is that seat. */
const SAME_SEAT_M = 0.1;

function isHeld(use: PointUse): boolean {
  return use === 'seat' || use === 'lie';
}

function isObjectKind(kind: string): kind is ObjectKind {
  return pointsOfKind(kind as ObjectKind).length > 0;
}

/** Every point a placed piece offers. Empty for a kind that declares none. */
export function pointsOf(piece: PlacedPiece): readonly PlacedPoint[] {
  return isObjectKind(piece.kind) ? pointsFrom(piece, pointsOfKind(piece.kind)) : [];
}

/**
 * The same placing for points handed in, not looked up: a piece that is not
 * one of the kinds yet (a lounger, a seat-step) with its proposed points.
 */
export function pointsFrom(
  piece: PlacedPiece,
  defs: readonly KindPointDef[],
): readonly PlacedPoint[] {
  const base = piece.elevation ?? 0;
  const counts = new Map<PointUse, number>();
  const out: PlacedPoint[] = [];
  for (const def of defs) {
    const lz = (def.v * piece.depth) / 2 + (def.dv ?? 0);
    const surface = piece.height * (def.surfaceOfHeight ?? 0) + (def.surfaceY ?? 0);
    for (const lx of acrossFor(def, piece.width)) {
      const index = counts.get(def.use) ?? 0;
      counts.set(def.use, index + 1);
      const at = turn(lx, lz, piece.rotation);
      const facing = (((piece.rotation + def.facing) % 360) + 360) % 360;
      const x = round3(piece.x + at.x);
      const z = round3(piece.z + at.z);
      /*
       * A held point is on the piece, so the walk ends on the floor beside
       * it: out past the nearest long edge the way the point faces for a
       * seat, and off the side for a bed, where the mattress would be in
       * the way of the feet.
       */
      const authored = piece.restAt?.find(
        (rest) => isHeld(def.use) && Math.hypot(rest.x - x, rest.z - z) < SAME_SEAT_M,
      );
      let approach = { x, z };
      let sides: { x: number; z: number }[] = [];
      if (def.use === 'seat') {
        const off = Math.max(piece.width, piece.depth) / 2 + POINT_TUNING.approachOff;
        sides = [90, 270, 180].map((turnBy) => {
          const way = turn(0, off, facing + turnBy);
          return { x: round3(x + way.x), z: round3(z + way.z) };
        });
      }
      if (isHeld(def.use) && piece.interactAt !== undefined) {
        approach = { x: piece.interactAt.x, z: piece.interactAt.z };
      } else if (def.use === 'seat') {
        const reach = piece.depth / 2 - lz * Math.sign(Math.cos(def.facing * DEG) || 1);
        const ahead = turn(0, Math.max(0, reach) + POINT_TUNING.approachOff, facing);
        approach = { x: round3(x + ahead.x), z: round3(z + ahead.z) };
      } else if (def.use === 'lie') {
        const across = Math.abs(Math.sin(def.facing * DEG)) > 0.5;
        const side = across
          ? turn(lx, piece.depth / 2 + POINT_TUNING.approachOff, piece.rotation)
          : turn(piece.width / 2 + POINT_TUNING.approachOff, 0, piece.rotation);
        approach = { x: round3(piece.x + side.x), z: round3(piece.z + side.z) };
      }
      out.push({
        id: `${piece.id}:${def.use}:${index.toString()}`,
        pieceId: piece.id,
        kind: piece.kind,
        use: def.use,
        clip: def.clip,
        x,
        z,
        y: isHeld(def.use) ? round3(base + (authored?.surfaceY ?? surface)) : base,
        facing,
        approach,
        approaches: [approach, ...sides],
      });
    }
  }
  return out;
}

/**
 * Where to walk to for this point: the first of its approaches a body can
 * stand on, or its front when none can (the caller's walk will say so).
 */
export function approachFor(
  point: PlacedPoint,
  canStand: (x: number, z: number) => boolean,
): { readonly x: number; readonly z: number } {
  return point.approaches.find((spot) => canStand(spot.x, spot.z)) ?? point.approach;
}

/** Every point in a room. */
export function pointsIn(pieces: readonly PlacedPiece[]): readonly PlacedPoint[] {
  return pieces.flatMap(pointsOf);
}

/** A held point as the anchor the rest rules already settle a body on. */
export function restAnchorOf(point: PlacedPoint): RestAnchor | undefined {
  if (!isHeld(point.use)) return undefined;
  const pose: RestPose = point.use === 'seat' ? 'sit' : 'lie';
  return { x: point.x, z: point.z, surfaceY: point.y, facing: point.facing, pose };
}

/** The kind's own anchors for a pose, for a piece nobody wrote anchors on. */
export function kindRestAnchors(piece: PlacedPiece, pose: RestPose): readonly RestAnchor[] {
  const use: PointUse = pose === 'sit' ? 'seat' : 'lie';
  return pointsOf(piece)
    .filter((point) => point.use === use)
    .flatMap((point) => restAnchorOf(point) ?? []);
}

/** Who is on which point. One body per point. */
export type PointOccupancy = Readonly<Record<string, string>>;

export function isPointFree(occupancy: PointOccupancy, pointId: string, who?: string): boolean {
  const holder = occupancy[pointId];
  return holder === undefined || holder === who;
}

/** Takes a point. Null when somebody else has it. Taking it twice is the same thing. */
export function claimPoint(
  occupancy: PointOccupancy,
  pointId: string,
  who: string,
): PointOccupancy | null {
  if (!isPointFree(occupancy, pointId, who)) return null;
  return { ...releasePoints(occupancy, who), [pointId]: who };
}

/** Gets up: everything `who` held is free again. */
export function releasePoints(occupancy: PointOccupancy, who: string): PointOccupancy {
  return Object.fromEntries(Object.entries(occupancy).filter(([, holder]) => holder !== who));
}

export function freePoints(
  points: readonly PlacedPoint[],
  occupancy: PointOccupancy,
  use?: PointUse,
): readonly PlacedPoint[] {
  return points.filter(
    (point) => (use === undefined || point.use === use) && isPointFree(occupancy, point.id),
  );
}

/** The free point of this use nearest a body, within the offer's reach. */
export function nearestFreePoint(
  points: readonly PlacedPoint[],
  occupancy: PointOccupancy,
  from: { readonly x: number; readonly z: number },
  use?: PointUse,
  reach: number = POINT_TUNING.offerReach,
): PlacedPoint | undefined {
  let best: PlacedPoint | undefined;
  let least = Number.POSITIVE_INFINITY;
  for (const point of freePoints(points, occupancy, use)) {
    /* Seats on one piece can share an approach, so the tie is broken by the seat itself. */
    const far =
      Math.hypot(point.approach.x - from.x, point.approach.z - from.z) +
      Math.hypot(point.x - from.x, point.z - from.z) * 0.001;
    if (Math.hypot(point.approach.x - from.x, point.approach.z - from.z) > reach) continue;
    if (far < least) {
      least = far;
      best = point;
    }
  }
  return best;
}

/** A free point of this use, chosen by the seeded generator. */
export function pickFreePoint(
  rng: RngState,
  points: readonly PlacedPoint[],
  occupancy: PointOccupancy,
  use: PointUse,
): { readonly state: RngState; readonly point: PlacedPoint | undefined } {
  const free = freePoints(points, occupancy, use);
  if (free.length === 0) return { state: rng, point: undefined };
  const roll = nextInt(rng, free.length);
  return { state: roll.state, point: free[roll.value] };
}
