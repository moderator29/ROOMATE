/**
 * A staged scene as a pure function of time.
 *
 * A style frame is filmed one frame at a time on a controlled clock, so
 * every raccoon's state is worked out from the time alone, never
 * accumulated: frame 412 looks the same however it was reached.
 */

import type { AnimHint, CharacterClip, Expression } from '@roomate/content';

export type Point = readonly [number, number];

/** One stretch of one raccoon's time: standing somewhere, or walking a path. */
export interface Beat {
  /** Seconds from the start of the scene. */
  readonly from: number;
  readonly to: number;
  /** Where he stands, or the path he walks over the beat at an even pace. */
  readonly at?: Point;
  readonly path?: readonly Point[];
  /** Degrees, 0 is +Z, while standing. A walk faces its own direction. */
  readonly facing?: number;
  readonly action?: AnimHint;
  readonly clip?: CharacterClip;
  readonly expression?: Expression;
  /** The id of the flat object he is sitting on. */
  readonly rest?: string;
  /** Catalogue lines in his hands. */
  readonly carry?: readonly string[];
}

export interface ActorState {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z. */
  readonly facing: number;
  /** Metres a second. */
  readonly speed: number;
  readonly action: AnimHint | null;
  readonly clip: CharacterClip | null;
  readonly expression: Expression | null;
  readonly rest: string | null;
  readonly carry: readonly string[];
}

/** Seconds a raccoon takes to turn to a new facing. */
export const TURN_SECONDS = 0.45;

const DEG = Math.PI / 180;

function pathLength(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    if (a !== undefined && b !== undefined) total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

/** Where along a path a fraction of its length falls, and the heading there. */
export function alongPath(
  path: readonly Point[],
  fraction: number,
): { x: number; z: number; heading: number } {
  const first = path[0] ?? [0, 0];
  const total = pathLength(path);
  let left = Math.min(Math.max(fraction, 0), 1) * total;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1] ?? first;
    const b = path[i] ?? a;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const heading = Math.atan2(b[0] - a[0], b[1] - a[1]);
    if (left <= length || i === path.length - 1) {
      const k = length === 0 ? 1 : Math.min(left / length, 1);
      return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, heading };
    }
    left -= length;
  }
  return { x: first[0], z: first[1], heading: 0 };
}

/** The shortest turn from one angle to another, eased in and out. */
export function turnBetween(from: number, to: number, k: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const eased = k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  return from + diff * eased;
}

interface Pose {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly speed: number;
}

function poseIn(beat: Beat, t: number): Pose {
  if (beat.path !== undefined && beat.path.length > 1) {
    const span = Math.max(beat.to - beat.from, 1e-6);
    const where = alongPath(beat.path, (t - beat.from) / span);
    return { x: where.x, z: where.z, facing: where.heading, speed: pathLength(beat.path) / span };
  }
  const [x, z] = beat.at ?? [0, 0];
  return { x, z, facing: (beat.facing ?? 0) * DEG, speed: 0 };
}

/** The beat in force at a time: the last one that has started, or the first. */
function beatAt(beats: readonly Beat[], t: number): { beat: Beat; index: number } {
  let index = 0;
  for (let i = 0; i < beats.length; i += 1) {
    const beat = beats[i];
    if (beat !== undefined && beat.from <= t) index = i;
  }
  const beat = beats[index];
  if (beat === undefined) throw new Error('A raccoon with no beats.');
  return { beat, index };
}

export function stateAt(beats: readonly Beat[], time: number): ActorState {
  const { beat, index } = beatAt(beats, time);
  const t = Math.min(time, beat.to);
  const pose = poseIn(beat, t);
  let facing = pose.facing;
  const before = index > 0 ? beats[index - 1] : undefined;
  if (before !== undefined) {
    // Turn into the new beat from wherever the last one left him facing.
    const was = poseIn(before, before.to).facing;
    facing = turnBetween(was, pose.facing, (t - beat.from) / TURN_SECONDS);
  }
  return {
    x: pose.x,
    z: pose.z,
    facing,
    speed: time > beat.to ? 0 : pose.speed,
    action: beat.action ?? null,
    clip: beat.clip ?? null,
    expression: beat.expression ?? null,
    rest: beat.rest ?? null,
    carry: beat.carry ?? [],
  };
}

/** Degrees to face from one point towards another, 0 is +Z. */
export function facingTowards(from: Point, to: Point): number {
  return (Math.atan2(to[0] - from[0], to[1] - from[1]) * 180) / Math.PI;
}

/** A camera key: the numbers the glide interpolates, in any order the caller likes. */
export interface Keyed {
  readonly t: number;
  readonly values: readonly number[];
}

/**
 * A smooth glide through keys: uniform Catmull-Rom on every value, so the
 * camera passes each key without stopping at it. Before the first key and
 * after the last it holds.
 */
export function glide(keys: readonly Keyed[], t: number): number[] {
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (first === undefined || last === undefined) return [];
  if (t <= first.t) return [...first.values];
  if (t >= last.t) return [...last.values];
  let i = 0;
  while (i < keys.length - 2 && (keys[i + 1]?.t ?? Infinity) <= t) i += 1;
  const p1 = keys[i] ?? first;
  const p2 = keys[i + 1] ?? last;
  const p0 = keys[i - 1] ?? p1;
  const p3 = keys[i + 2] ?? p2;
  const u = (t - p1.t) / Math.max(p2.t - p1.t, 1e-6);
  const u2 = u * u;
  const u3 = u2 * u;
  return p1.values.map((v1, n) => {
    const v0 = p0.values[n] ?? v1;
    const v2 = p2.values[n] ?? v1;
    const v3 = p3.values[n] ?? v2;
    return (
      0.5 *
      (2 * v1 +
        (-v0 + v2) * u +
        (2 * v0 - 5 * v1 + 4 * v2 - v3) * u2 +
        (-v0 + 3 * v1 - 3 * v2 + v3) * u3)
    );
  });
}
