/**
 * A wall in the plan, taken apart into the solid boxes that draw it: the
 * stretches between its doorways, the band over each door head, and the
 * bands under and over each window cut through it.
 */

import { CUT_SECTION, type InteriorObjectDef, type WallDef } from '@roomate/content';

/** What a wall between the camera and the room is cut down to. */
const CUT_HEIGHT = CUT_SECTION.height;

/** How tall each kind of wall stands, and where a doorway in a full one stops. */
export interface WallHeights {
  readonly full: number;
  readonly low: number;
  readonly doorHead: number;
}

export interface WallRun {
  readonly key: string;
  readonly centre: readonly [number, number];
  readonly length: number;
  readonly angle: number;
  readonly thickness: number;
  readonly height: number;
  /**
   * The part of the wall's height this run draws, when it is less than all
   * of it: the piece under a window and the piece over it. Left out, the
   * run is the whole wall from the floor to its top.
   */
  readonly band?: readonly [number, number];
}

/** A window cut right through a wall: where along it, how wide, sill to head. */
export interface WallHole {
  readonly wallId: string;
  readonly at: number;
  readonly width: number;
  readonly bottom: number;
  readonly top: number;
}

/**
 * A wall minus its doorways: each opening splits the wall into the solid runs
 * either side of it, so a doorway is a real gap rather than a painted-on one.
 */
export function wallRuns(
  wall: WallDef,
  cutLow: boolean,
  holes: readonly WallHole[] = [],
  heights: WallHeights,
): WallRun[] {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.hypot(dx, dz);
  if (length < 1e-6) return [];
  // A wall box is built with its length on local X, so the rotation that
  // turns local +X onto the wall direction is atan2(-dz, dx). Using the
  // project's facing convention here instead (0 is +Z) would lay every wall
  // across the room at ninety degrees to where the plan puts it.
  const angle = Math.atan2(-dz, dx);
  const height = cutLow ? CUT_HEIGHT : wall.kind === 'low' ? heights.low : heights.full;

  // An opening's `at` is its centre, as the sim's obstacle grid reads it and
  // as every door object in the data is placed. Turned into start and end here.
  const openings = [...(wall.openings ?? [])]
    .map((o) => ({
      start: o.at - o.width / 2,
      end: o.at + o.width / 2,
      head: o.head ?? heights.doorHead,
    }))
    .sort((a, b) => a.start - b.start);
  const runs: WallRun[] = [];
  let cursor = 0;
  let index = 0;
  for (const opening of [...openings, { start: length, end: length, head: height }]) {
    const runLength = Math.min(opening.start, length) - cursor;
    if (runLength > 0.01) {
      const mine = cutLow ? [] : holes.filter((hole) => hole.wallId === wall.id);
      for (const piece of aroundHoles(cursor, cursor + runLength, height, mine)) {
        const mid = (piece.from + piece.to) / 2;
        runs.push({
          key: `${wall.id}-${index}`,
          centre: [x1 + (dx / length) * mid, z1 + (dz / length) * mid],
          length: piece.to - piece.from,
          angle,
          thickness: wall.thickness,
          height,
          ...(piece.band === undefined ? {} : { band: piece.band }),
        });
        index += 1;
      }
    }
    // A doorway in a full-height wall stops at a door head, with wall over it,
    // so it reads as a door and not a slot cut up to the ceiling.
    const span = Math.min(opening.end, length) - Math.max(opening.start, 0);
    if (!cutLow && height > opening.head && span > 0.01) {
      const mid = Math.max(opening.start, 0) + span / 2;
      runs.push({
        key: `${wall.id}-head-${index}`,
        centre: [x1 + (dx / length) * mid, z1 + (dz / length) * mid],
        length: span,
        angle,
        thickness: wall.thickness,
        height,
        band: [opening.head, height],
      });
      index += 1;
    }
    cursor = Math.max(cursor, Math.min(opening.end, length));
  }
  return runs;
}

/**
 * One stretch of wall with its windows taken out: the solid stretches either
 * side at full height, and under and over each window a stretch that only
 * draws the band below the sill and the band above the head.
 */
function aroundHoles(
  from: number,
  to: number,
  height: number,
  holes: readonly WallHole[],
): { from: number; to: number; band?: readonly [number, number] }[] {
  const inside = holes
    .filter((hole) => hole.at > from && hole.at + hole.width < to && hole.top < height)
    .sort((a, b) => a.at - b.at);
  const pieces: { from: number; to: number; band?: readonly [number, number] }[] = [];
  let cursor = from;
  for (const hole of inside) {
    if (hole.at > cursor + 0.01) pieces.push({ from: cursor, to: hole.at });
    const end = hole.at + hole.width;
    pieces.push({ from: hole.at, to: end, band: [0, hole.bottom] });
    pieces.push({ from: hole.at, to: end, band: [hole.top, height] });
    cursor = end;
  }
  if (to > cursor + 0.01) pieces.push({ from: cursor, to });
  return pieces;
}

/** How far a window may sit off its wall's line and still be cut into it. */
const WINDOW_REACH = 0.35;

/**
 * The windows that go right through a wall, so the street outside shows
 * through the glass.
 *
 * `docs/QUALITY-BAR.md`: windows with frames and glass in every room, and a
 * real outside view. A window is matched to the full-height wall it sits on
 * by its position and the way it runs; one that sits on no such wall (or on
 * a wall cut down for the camera) stays a window drawn on the wall.
 */
export function windowHoles(
  walls: readonly WallDef[],
  objects: readonly InteriorObjectDef[],
  cut: ReadonlySet<string>,
): WallHole[] {
  const holes: WallHole[] = [];
  for (const o of objects) {
    if (o.kind !== 'window' && o.kind !== 'glazing') continue;
    const turn = ((o.rotation % 180) + 180) % 180;
    if ((turn !== 0 && turn !== 90) || o.width < o.depth) continue;
    const alongX = turn === 0;
    const bottom = o.elevation ?? 0;
    for (const wall of walls) {
      if (wall.kind === 'low' || cut.has(wall.id)) continue;
      const [fx, fz] = wall.from;
      const [tx, tz] = wall.to;
      const runsX = Math.abs(tz - fz) < 0.01;
      const runsZ = Math.abs(tx - fx) < 0.01;
      if (alongX ? !runsX : !runsZ) continue;
      if (Math.abs(alongX ? o.z - fz : o.x - fx) > WINDOW_REACH) continue;
      const length = Math.hypot(tx - fx, tz - fz);
      const centre = ((o.x - fx) * (tx - fx) + (o.z - fz) * (tz - fz)) / length;
      const at = centre - o.width / 2;
      if (at < 0.05 || at + o.width > length - 0.05) continue;
      holes.push({ wallId: wall.id, at, width: o.width, bottom, top: bottom + o.height });
      break;
    }
  }
  return holes;
}
