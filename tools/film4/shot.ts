/**
 * What a shot of The World is written with (`docs/films/world/shots.md`):
 * one page of the game, its length, and the whole stage as a function of the
 * shot's own seconds. The same second always gives the same stage, so any
 * frame can be drawn alone.
 */

import type { FilmShot } from '../film/shot.ts';
import type {
  StageChair,
  StillActor,
  StillLens,
  StillSpec,
  Vec3,
} from '../../apps/client/src/stills/stillStage.ts';

/** A shot on the photographer's stage: the lens and the cast at any second. */
export type ActedShot = FilmShot & {
  readonly stage: 'acted';
  readonly at: (t: number) => StillSpec;
};

export const mix = (a: number, b: number, u: number): number => a + (b - a) * u;
const clamp01 = (u: number): number => Math.min(1, Math.max(0, u));

/** 0 to 1 between two moments, still at both ends. */
export function ease(t: number, from: number, to: number): number {
  const u = clamp01((t - from) / (to - from));
  return u * u * u * (u * (u * 6 - 15) + 10);
}

const mixed = (a: Vec3, b: Vec3, u: number): Vec3 => [
  mix(a[0], b[0], u),
  mix(a[1], b[1], u),
  mix(a[2], b[2], u),
];

/** A lens that glides from one framing to another between two moments. */
export function glide(a: StillLens, b: StillLens, t: number, from: number, to: number): StillLens {
  const u = ease(t, from, to);
  return { pos: mixed(a.pos, b.pos, u), look: mixed(a.look, b.look, u), fov: mix(a.fov, b.fov, u) };
}

/** A crane: from one framing over a point in the air to another, in one curve. */
export function crane(
  a: StillLens,
  over: Vec3,
  b: StillLens,
  t: number,
  from: number,
  to: number,
): StillLens {
  const u = ease(t, from, to);
  const pos = mixed(mixed(a.pos, over, u), mixed(over, b.pos, u), u);
  return { pos, look: mixed(a.look, b.look, u), fov: mix(a.fov, b.fov, u) };
}

/** The red chair's seat above the floor, metres. */
const CHAIR_SEAT = 0.3;

export interface Stride {
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 is +Z. */
  readonly facing: number;
  readonly speed: number;
  /** Metres walked so far: what a step's bob is timed on. */
  readonly gone: number;
}

/** Seconds a walk takes to get going, and to stop. */
const EASE_S = 0.35;

/**
 * Along a line of points at one pace from a moment on. The pace is the true
 * one at every instant, slow at both ends, so his planted feet never slide.
 */
export function walk(
  path: readonly (readonly [number, number])[],
  pace: number,
  t: number,
  from = 0,
): Stride {
  const spans: { a: readonly [number, number]; b: readonly [number, number]; d: number }[] = [];
  for (let i = 1; i < path.length; i += 1) {
    const [a, b] = [path[i - 1], path[i]];
    if (a !== undefined && b !== undefined)
      spans.push({ a, b, d: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  }
  const far = spans.reduce((sum, s) => sum + s.d, 0);
  /* Up to pace, along, and down again: the ramps cover half their time's worth of ground. */
  const total = far / pace + EASE_S;
  const s = Math.min(total, Math.max(0, t - from));
  const up = Math.min(s, EASE_S);
  const down = Math.max(0, s - (total - EASE_S));
  const gone =
    pace * ((up * up) / (2 * EASE_S) + Math.max(0, s - EASE_S) - (down * down) / (2 * EASE_S));
  const speed = pace * (up / EASE_S) * (1 - down / EASE_S);
  let left = Math.min(far, gone);
  const last = spans[spans.length - 1];
  for (const span of spans) {
    if (left <= span.d || span === last) {
      const u = span.d === 0 ? 1 : Math.min(1, left / span.d);
      return {
        x: mix(span.a[0], span.b[0], u),
        z: mix(span.a[1], span.b[1], u),
        facing: (Math.atan2(span.b[0] - span.a[0], span.b[1] - span.a[1]) * 180) / Math.PI,
        speed,
        gone,
      };
    }
    left -= span.d;
  }
  const [x, z] = path[0] ?? [0, 0];
  return { x, z, facing: 0, speed: 0, gone: 0 };
}

/** The chair on its back on his head, as he walks: how high it lies, and how far back its feet are. */
const PERCH = { up: 0.385, back: 0.38 } as const;

/** `aside`: how far he holds it round, degrees, so that its legs are seen from in front of him. */
export function onHead(who: StillActor, aside = 0): StageChair {
  return { at: [who.x, who.y ?? 0, who.z], turn: who.facing + aside, on: { id: who.id, ...PERCH } };
}

/** How far behind the middle of the chair he sits, metres, so that his back meets its back. */
const SAT_BACK = 0.1;

/** Him on the chair: where the chair stands, and what he is doing on it. */
export function sitting(
  spot: { readonly x: number; readonly y: number; readonly z: number; readonly turn: number },
  who: Omit<StillActor, 'x' | 'y' | 'z' | 'facing' | 'seat'>,
): { readonly actor: StillActor; readonly chair: StageChair } {
  const turn = (spot.turn * Math.PI) / 180;
  return {
    actor: {
      ...who,
      x: spot.x - Math.sin(turn) * SAT_BACK,
      y: spot.y,
      z: spot.z - Math.cos(turn) * SAT_BACK,
      facing: spot.turn,
      seat: CHAIR_SEAT,
    },
    chair: { at: [spot.x, spot.y, spot.z], turn: spot.turn },
  };
}

/** Where a flying lens is at a moment, and what it looks at. */
export interface Waypoint extends StillLens {
  readonly t: number;
}

/** One number through its moments: at rest at both ends, never a corner between them. */
function through(points: readonly (readonly [number, number])[], t: number): number {
  const next = points.findIndex(([when]) => when > t);
  if (next === 0) return points[0]?.[1] ?? 0;
  if (next === -1) return points[points.length - 1]?.[1] ?? 0;
  const slope = (i: number): number => {
    const [before, after] = [points[i - 1], points[i + 1]];
    return before === undefined || after === undefined
      ? 0
      : (after[1] - before[1]) / (after[0] - before[0]);
  };
  const [from, a] = points[next - 1] ?? [0, 0];
  const [to, b] = points[next] ?? [1, 0];
  const long = to - from;
  const u = (t - from) / long;
  return (
    a * (2 * u ** 3 - 3 * u ** 2 + 1) +
    b * (3 * u ** 2 - 2 * u ** 3) +
    long * (slope(next - 1) * (u ** 3 - 2 * u ** 2 + u) + slope(next) * (u ** 3 - u ** 2))
  );
}

/** One unbroken flight through every waypoint at its own moment. */
export function flight(way: readonly Waypoint[], t: number): StillLens {
  const at = (of: (lens: StillLens) => number): number =>
    through(
      way.map((point) => [point.t, of(point)]),
      t,
    );
  const along = (of: 'pos' | 'look'): Vec3 => [
    at((lens) => lens[of][0]),
    at((lens) => lens[of][1]),
    at((lens) => lens[of][2]),
  ];
  return { pos: along('pos'), look: along('look'), fov: at((lens) => lens.fov) };
}
