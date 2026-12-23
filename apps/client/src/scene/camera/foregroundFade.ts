/**
 * Furniture that would stand between the lens and the raccoon is taken away,
 * whole, and what stands on it goes with it.
 *
 * The rule is `standsInTheWay`, pure, on plain numbers. The pieces register
 * themselves (`watchForeground`) and the rig steps them all in one pass a
 * frame (`stepForegroundFade`), from the same eye and focus the wall fade
 * uses, so a wall and the picture on it leave together.
 */

import { CAMERA_FOREGROUND, CAMERA_SUBJECT } from '@roomate/content';
import { acrossTheWall, wallSpotOf, type SeenThrough } from './acrossTheWall.ts';
import { wallFadeAt } from './wallFade.ts';

type Vec3 = readonly [number, number, number];

/** A piece of furniture, as the rule sees it: an upright box on the floor plan. */
export interface Standing {
  /** The object's id, so the piece he is using is never taken from under him. */
  readonly id?: string;
  readonly x: number;
  readonly z: number;
  /** Half its width and half its depth, in metres, before it is turned. */
  readonly halfWidth: number;
  readonly halfDepth: number;
  /** How far it is turned about the vertical, in radians, the way the scene turns it. */
  readonly turn: number;
  /** The heights of its underside and its top off the floor, in metres. */
  readonly base: number;
  readonly top: number;
  /** Fixed to a wall: it goes when the wall behind it does, and goes entirely. */
  readonly hung: boolean;
  /** Hung on a wall or plumbed at one: it goes with it (`acrossTheWall.wallSpotOf`). */
  readonly fixed?: boolean;
  /** What people sit on or round: with somebody there it is not cleared. */
  readonly company?: 'table' | 'chair' | 'seat' | undefined;
  /** The piece it stands on, which it leaves with: a kettle on a worktop. */
  readonly on?: string | undefined;
}

/** Where on his outline the rule looks: this many heights, at his middle and to each side. */
const HEIGHTS = 6;
const SIDES = [-1, 0, 1] as const;

/** Half the piece's diagonal on the floor plan. */
function reachOf(thing: Standing): number {
  return Math.hypot(thing.halfWidth, thing.halfDepth);
}

/** Whether the line from the lens to a point on him goes through the piece. Plain slab test, in the piece's own axes. */
function crosses(
  thing: Standing,
  eye: Vec3,
  toX: number,
  toY: number,
  toZ: number,
  cos: number,
  sin: number,
  spare: number,
): boolean {
  const ex = eye[0] - thing.x;
  const ez = eye[2] - thing.z;
  const dx = toX - eye[0];
  const dz = toZ - eye[2];
  /* The scene turns local to world by [cos sin; -sin cos]; this is that turn undone. */
  const ox = ex * cos - ez * sin;
  const oz = ex * sin + ez * cos;
  const vx = dx * cos - dz * sin;
  const vz = dx * sin + dz * cos;
  let from = 0;
  let to = 1;
  const slab = (o: number, v: number, low: number, high: number): boolean => {
    if (Math.abs(v) < 1e-9) return o >= low && o <= high;
    const a = (low - o) / v;
    const b = (high - o) / v;
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
    return from <= to;
  };
  return (
    slab(ox, vx, -thing.halfWidth - spare, thing.halfWidth + spare) &&
    slab(oz, vz, -thing.halfDepth - spare, thing.halfDepth + spare) &&
    slab(eye[1], toY - eye[1], thing.base - spare, thing.top + spare)
  );
}

/**
 * The share of his outline a piece hides from the lens, 0 to 1: lines from
 * the lens to eighteen points on him, and how many the piece's box stops.
 * `spare` makes the box that much bigger all round.
 */
export function coveredShare(
  thing: Standing,
  eye: Vec3,
  focus: Vec3,
  spare = 0,
  tuning: typeof CAMERA_FOREGROUND = CAMERA_FOREGROUND,
): number {
  const dx = focus[0] - eye[0];
  const dz = focus[2] - eye[2];
  const span = Math.hypot(dx, dz);
  if (span < 1e-3) return 0;
  const ux = dx / span;
  const uz = dz / span;
  const px = thing.x - eye[0];
  const pz = thing.z - eye[2];
  const along = px * ux + pz * uz;
  const reach = reachOf(thing) + spare;
  /* Nowhere near the line: most of the room, for the price of two products. */
  if (along - reach > span || along + reach < 0) return 0;
  if (Math.abs(px * uz - pz * ux) > reach + tuning.bodyHalfWidth) return 0;
  const cos = Math.cos(thing.turn);
  const sin = Math.sin(thing.turn);
  let hidden = 0;
  for (let i = 0; i < HEIGHTS; i += 1) {
    const y = ((i + 0.5) / HEIGHTS) * CAMERA_SUBJECT.height;
    for (const side of SIDES) {
      const aside = side * tuning.bodyHalfWidth;
      if (crosses(thing, eye, focus[0] + uz * aside, y, focus[2] - ux * aside, cos, sin, spare))
        hidden += 1;
    }
  }
  return hidden / (HEIGHTS * SIDES.length);
}

/**
 * Whether a piece stands close under the lens and in the picture, where it
 * would be a blur across the bottom of the frame.
 */
function underTheLens(
  thing: Standing,
  eye: Vec3,
  focus: Vec3,
  sideSlope: number,
  spare: number,
  tuning: typeof CAMERA_FOREGROUND,
): boolean {
  const dx = focus[0] - eye[0];
  const dz = focus[2] - eye[2];
  const span = Math.hypot(dx, dz);
  if (span < 1e-3) return false;
  const px = thing.x - eye[0];
  const pz = thing.z - eye[2];
  const reach = reachOf(thing);
  const along = (px * dx + pz * dz) / span;
  if (along >= span || along <= -reach) return false;
  const aside = Math.abs(px * dz - pz * dx) / span;
  if (aside >= Math.max(along, 0) * sideSlope + reach + 0.2) return false;
  const drop = Math.max(0, eye[1] - thing.top);
  /* The nearest point of its plan to the lens. */
  const cos = Math.cos(thing.turn);
  const sin = Math.sin(thing.turn);
  const lx = -px * cos + pz * sin;
  const lz = -px * sin - pz * cos;
  const away = Math.hypot(
    Math.max(0, Math.abs(lx) - thing.halfWidth),
    drop,
    Math.max(0, Math.abs(lz) - thing.halfDepth),
  );
  return away < Math.max(tuning.nearLens, reach / tuning.nearSpread) + spare;
}

/**
 * Whether a piece is to be taken away, with the lens at `eye` watching the
 * raccoon whose feet are under `focus`. `gone` is whether it is away
 * already: it stays away a little longer than it took to go. `sideSlope` is the tangent
 * of half the lens's sideways angle: how fast the frame widens with
 * distance, which is not the same on a phone held upright and one held
 * sideways.
 */
export function standsInTheWay(
  thing: Standing,
  eye: Vec3,
  focus: Vec3,
  gone = false,
  sideSlope = 0.35,
  tuning: typeof CAMERA_FOREGROUND = CAMERA_FOREGROUND,
): boolean {
  if (thing.top <= tuning.flat) return false;
  if (coveredShare(thing, eye, focus, gone ? tuning.coverBack : 0, tuning) > tuning.coverGone)
    return true;
  return underTheLens(thing, eye, focus, sideSlope, gone ? tuning.nearBack : 0, tuning);
}

/** True when any part of a piece is nearer the lens than he is, along the line between them. */
export function onLensSide(thing: Standing, eye: Vec3, focus: Vec3): boolean {
  const dx = focus[0] - eye[0];
  const dz = focus[2] - eye[2];
  const span = Math.hypot(dx, dz);
  if (span < 1e-3) return false;
  const along = ((thing.x - eye[0]) * dx + (thing.z - eye[2]) * dz) / span;
  return along - reachOf(thing) < span;
}

interface Watched {
  readonly thing: Standing;
  readonly show: (opacity: number) => void;
  shown: number;
  gone: boolean;
}

const watched = new Set<Watched>();
const byId = new Map<string, Watched>();

/** The piece he is using or walking to. */
let kept: string | null = null;

/** Name the piece in use, or null when there is none. The rig calls this. */
export function keepForeground(id: string | null): void {
  kept = id;
}

/**
 * The piece a body is on, by where the body is: a bed is in use from the
 * first step towards it until he stands beside it again, which is longer
 * than the action the game knows about. Null when he is on nothing.
 */
let keptAt: { readonly x: number; readonly z: number } | null = null;

/** Name the spot of the piece the player's body is getting onto or off. His rig calls this, on change. */
export function keepForegroundAt(spot: { readonly x: number; readonly z: number } | null): void {
  keptAt = spot;
}

function underHim(thing: Standing): boolean {
  return keptAt !== null && Math.hypot(thing.x - keptAt.x, thing.z - keptAt.z) < reachOf(thing);
}

/** Everybody else who is sat or lying down, and where: each one's own rig says so. */
const sitters = new Map<object, { readonly x: number; readonly z: number }>();

/** Name the spot somebody other than the player is sat on, or null once he is up. */
export function keepSeatOf(
  who: object,
  spot: { readonly x: number; readonly z: number } | null,
): void {
  if (spot === null) sitters.delete(who);
  else sitters.set(who, spot);
}

/** How far past the edge of a seat somebody on it may be, in metres: he sits forward, his knees clear of it. */
const SAT_ON_EDGE_M = 0.12;

/** Whether somebody sits on the piece: take it away and he sits on nothing. */
function satOn(thing: Standing): boolean {
  return satWithin(thing, SAT_ON_EDGE_M);
}

/** Whether somebody sits on the piece, or so near its edge. */
function satWithin(thing: Standing, edge: number): boolean {
  if (thing.hung) return false;
  const cos = Math.cos(thing.turn);
  const sin = Math.sin(thing.turn);
  const everybody = keptAt === null ? sitters.values() : [...sitters.values(), keptAt];
  for (const { x, z } of everybody) {
    const dx = x - thing.x;
    const dz = z - thing.z;
    if (
      Math.abs(dx * cos - dz * sin) <= thing.halfWidth + edge &&
      Math.abs(dx * sin + dz * cos) <= thing.halfDepth + edge
    )
      return true;
  }
  return false;
}

/** From a table's edge to somebody sat at it, and to a chair drawn up to it, in metres. */
const AT_TABLE_M = 0.6;

/**
 * Whether the piece is somebody's seat, the table he sits at, or another
 * chair at that table: guests at supper were left seated round nothing.
 */
function inCompany(thing: Standing): boolean {
  if (satOn(thing)) return true;
  if (thing.company === 'table') return satWithin(thing, AT_TABLE_M);
  if (thing.company !== 'chair') return false;
  for (const { thing: table } of watched)
    if (
      table.company === 'table' &&
      Math.hypot(table.x - thing.x, table.z - thing.z) < reachOf(table) + AT_TABLE_M &&
      satWithin(table, AT_TABLE_M)
    )
      return true;
  return false;
}

/** Register a piece. `show` is called only when its opacity changes. Returns its unregister. */
export function watchForeground(thing: Standing, show: (opacity: number) => void): () => void {
  const entry: Watched = { thing, show, shown: 1, gone: false };
  watched.add(entry);
  if (thing.id !== undefined) byId.set(thing.id, entry);
  return () => {
    watched.delete(entry);
    if (thing.id !== undefined && byId.get(thing.id) === entry) byId.delete(thing.id);
    if (entry.shown !== 1) show(1);
  };
}

/** How solid a piece is drawn, 1 whole to 0 gone; null for one that is not in the room yet. */
export function shownOf(id: string): number | null {
  return byId.get(id)?.shown ?? null;
}

let walls: readonly SeenThrough[] = [];

/** The home's full-height walls, which the lens looks through. Returns the undo. */
export function seeThroughWalls(here: readonly SeenThrough[]): () => void {
  walls = here;
  return () => {
    if (walls === here) walls = [];
  };
}

/** How many pieces are registered, for the cost note in the report. */
export function foregroundWatched(): number {
  return watched.size;
}

/** One pass over every registered piece. Called by the rig, once a frame. */
export function stepForegroundFade(
  eye: Vec3,
  focus: Vec3,
  strength: number,
  delta: number,
  sideSlope = 0.35,
): void {
  const ease = 1 - Math.exp((-delta * 1000) / CAMERA_FOREGROUND.easeMs);
  const on = strength > 0.5;
  away.clear();
  for (const entry of watched) {
    const { thing } = entry;
    entry.gone =
      on &&
      (((thing.hung || thing.fixed === true) &&
        wallFadeAt(wallSpotOf(thing, walls), eye, focus) > 0.5) ||
        (!thing.hung &&
          (standsInTheWay(thing, eye, focus, entry.gone, sideSlope) ||
            (onLensSide(thing, eye, focus) &&
              acrossTheWall(thing, eye, focus, walls, entry.gone)))));
    if (entry.gone) away.add(under(entry));
  }
  const using = kept === null ? undefined : byId.get(kept);
  const inUse = using === undefined ? null : under(using);
  for (const entry of watched) {
    const base = under(entry);
    /* A bed is his from the first step towards it until he stands beside it again. */
    const wanted =
      base !== inUse && !base.thing.hung && underHim(base.thing)
        ? 1
        : wantedOpacity(base, base === inUse, eye, focus, strength);
    if (Math.abs(wanted - entry.shown) < 0.004) {
      if (entry.shown !== wanted && (wanted === 1 || wanted === 0)) {
        entry.shown = wanted;
        entry.show(wanted);
      }
      continue;
    }
    entry.shown += (wanted - entry.shown) * ease;
    entry.show(entry.shown);
  }
}

/** The pieces that go this frame, by what stands at the bottom of each. Reused. */
const away = new Set<Watched>();

/** The piece a thing stands on, or itself. A piece and what stands on it come and go as one. */
function under(entry: Watched): Watched {
  return entry.thing.on === undefined ? entry : (byId.get(entry.thing.on) ?? entry);
}

/**
 * How solid a piece, and everything on it, should be before easing: whole or
 * gone, and nothing between.
 */
function wantedOpacity(
  piece: Watched,
  inUse: boolean,
  eye: Vec3,
  focus: Vec3,
  strength: number,
): 0 | 1 {
  if (strength <= 0) return 1;
  const gone = away.has(piece) ? 0 : 1;
  if (gone === 1 || piece.thing.hung) return gone;
  /*
   * What anybody sits or lies on is whole, the player's own seat too. He is
   * seen over the back of a sofa: seen through one, he sat on glass.
   */
  if (inCompany(piece.thing)) return 1;
  if (!inUse) return 0;
  if (piece.thing.company === 'seat' || piece.thing.company === 'chair') return 1;
  /* Anything else he is using stays until it hides more of him than his shins. */
  return coveredShare(piece.thing, eye, focus) > CAMERA_FOREGROUND.coverInUse ? 0 : 1;
}
