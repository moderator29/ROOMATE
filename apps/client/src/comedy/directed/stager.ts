/**
 * A directed scene (`DirectedScene` in `packages/content`) as a pure
 * function of time.
 *
 * The pitch videos are filmed one frame at a time on a controlled clock, so
 * everything here is worked out from the time alone, never accumulated:
 * frame 412 looks the same however it was reached.
 */

import {
  headRoom,
  type AnimHint,
  type Blocking,
  type CharacterClip,
  type CharacterId,
  type DirectedLine,
  type DirectedScene,
  type DoorCue,
  type Expression,
  type GestureKind,
  type HandTool,
  type InteriorDef,
  type PlanPoint,
} from '@roomate/content';
import { keepApart, restFrameFor, stageFloor, stepAside } from '@roomate/sim';
import { roundTheFurniture } from './roundTheFurniture.ts';

export interface ActorState {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
  /** Metres a second. */
  readonly speed: number;
  readonly action: AnimHint | null;
  readonly clip: CharacterClip | null;
  readonly fallback: CharacterClip | null;
  readonly expression: Expression | null;
  /** The gesture of this beat, and the second it started, which keys it. */
  readonly gesture: { readonly kind: GestureKind; readonly from: number } | null;
  readonly rest: string | null;
  readonly restPose: 'sit' | 'lie';
  readonly seat: number;
  readonly carry: readonly string[];
  readonly held: HandTool | null;
  readonly sauce: number;
  readonly crumbs: number;
  readonly chews: boolean;
  readonly eyes: NonNullable<Blocking['eyes']> | null;
}

/** Where another raccoon is standing at a time, for `look`. */
export type Locate = (id: CharacterId) => PlanPoint | undefined;

/** Seconds a raccoon takes to turn to a new facing. */
export const TURN_SECONDS = 0.45;

/** Seconds a walk takes to get up to pace, and to come to a stop. */
export const WALK_EASE_SECONDS = 0.35;

const DEG = Math.PI / 180;

function pathLength(path: readonly PlanPoint[]): number {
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
  path: readonly PlanPoint[],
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

/**
 * How far through a walk a raccoon is, with a short ease at each end so he
 * gets going and pulls up rather than starting and stopping dead. Returns
 * the fraction of the path and the pace at that moment, in metres a second.
 */
export function walkProgress(
  length: number,
  seconds: number,
  elapsed: number,
): { fraction: number; speed: number } {
  const span = Math.max(seconds, 1e-6);
  const ease = Math.min(WALK_EASE_SECONDS, span / 3);
  // A trapezoid of speed: up over `ease`, level, down over `ease`.
  const top = length / (span - ease);
  const t = Math.min(Math.max(elapsed, 0), span);
  let covered: number;
  let speed: number;
  if (t < ease) {
    speed = (top * t) / ease;
    covered = (top * t * t) / (2 * ease);
  } else if (t > span - ease) {
    const left = span - t;
    speed = (top * left) / ease;
    covered = length - (top * left * left) / (2 * ease);
  } else {
    speed = top;
    covered = (top * ease) / 2 + top * (t - ease);
  }
  return { fraction: length === 0 ? 1 : covered / length, speed };
}

/** The shortest turn from one angle to another, eased in and out. */
export function turnBetween(from: number, to: number, k: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const eased = k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  return from + diff * eased;
}

/** Degrees to face from one point towards another, 0 is +z. */
export function facingTowards(from: PlanPoint, to: PlanPoint): number {
  return (Math.atan2(to[0] - from[0], to[1] - from[1]) * 180) / Math.PI;
}

/** Where a beat has him at a time, how fast he is going, and which way a walk faces. */
function placeIn(
  beat: Blocking,
  t: number,
): { x: number; z: number; speed: number; heading: number | null } {
  if (beat.path !== undefined && beat.path.length > 1) {
    if (beat.working === true) {
      /*
       * A working move: he edges along the path at an even pace while the
       * clip plays (a sweeper following his broom), facing as the beat says.
       */
      const span = Math.max(beat.to - beat.from, 1e-6);
      const where = alongPath(beat.path, Math.min(1, Math.max(0, (t - beat.from) / span)));
      return { x: where.x, z: where.z, speed: 0, heading: null };
    }
    const walk = walkProgress(pathLength(beat.path), beat.to - beat.from, t - beat.from);
    const where = alongPath(beat.path, walk.fraction);
    return { x: where.x, z: where.z, speed: walk.speed, heading: where.heading };
  }
  const [x, z] = beat.at ?? [0, 0];
  return { x, z, speed: 0, heading: null };
}

/** The beat in force at a time: the last one that has started, or the first. */
function beatAt(blocking: readonly Blocking[], t: number): { beat: Blocking; index: number } {
  let index = 0;
  for (let i = 0; i < blocking.length; i += 1) {
    const beat = blocking[i];
    if (beat !== undefined && beat.from <= t) index = i;
  }
  const beat = blocking[index];
  if (beat === undefined) throw new Error('A raccoon with no blocking.');
  return { beat, index };
}

/** Where a raccoon is standing at a time, without working out which way he faces. */
export function positionAt(blocking: readonly Blocking[], time: number): PlanPoint {
  const { beat } = beatAt(blocking, time);
  const place = placeIn(beat, Math.min(time, beat.to));
  return [place.x, place.z];
}

function facingIn(beat: Blocking, t: number, locate: Locate): number {
  const place = placeIn(beat, t);
  if (place.heading !== null) return place.heading;
  if (beat.look !== undefined) {
    const target = typeof beat.look === 'string' ? locate(beat.look) : beat.look;
    if (target !== undefined) return facingTowards([place.x, place.z], target) * DEG;
  }
  return (beat.facing ?? 0) * DEG;
}

export function stateAt(blocking: readonly Blocking[], time: number, locate: Locate): ActorState {
  const { beat, index } = beatAt(blocking, time);
  const t = Math.min(time, beat.to);
  const place = placeIn(beat, t);
  let facing = facingIn(beat, t, locate);
  const before = index > 0 ? blocking[index - 1] : undefined;
  if (before !== undefined) {
    // Turn into the new beat from wherever the last one left him facing.
    const was = facingIn(before, before.to, locate);
    facing = turnBetween(was, facing, (t - beat.from) / TURN_SECONDS);
  }
  return {
    x: place.x,
    z: place.z,
    facing,
    speed: time > beat.to ? 0 : place.speed,
    action: beat.action ?? null,
    clip: beat.clip ?? null,
    fallback: beat.fallback ?? null,
    expression: beat.expression ?? null,
    gesture: beat.gesture === undefined ? null : { kind: beat.gesture, from: beat.from },
    rest: beat.rest ?? null,
    restPose: beat.restPose ?? 'sit',
    seat: beat.seat ?? 0,
    carry: beat.carry ?? [],
    held: beat.held ?? null,
    sauce: beat.sauce ?? 0,
    crumbs: beat.crumbs ?? 0,
    chews: beat.chews ?? false,
    eyes: beat.eyes ?? null,
  };
}

/** A scene's cast, each kept out of the others' way. */
export interface StagedCast {
  /** Where one of them is at a time, or undefined for somebody not in it. */
  at: (id: CharacterId, t: number) => PlanPoint | undefined;
  /** What one of them is doing at a time, where he really stands. */
  state: (id: CharacterId, t: number) => ActorState | undefined;
}

/**
 * The cast of a scene as it is played: on their marks, less the step aside
 * each takes so nobody is ever inside anybody (`keepApart`). Everything that
 * asks where a raccoon is asks here, so his bubble, the camera on him and
 * the eyes that follow him go with him. `room` is what he may not be stepped
 * into; null out of doors.
 */
export function stageCast(scene: DirectedScene, room: InteriorDef | null): StagedCast {
  const cast = scene.cast.map(({ id, blocking }) => ({
    id,
    blocking: room === null ? blocking : roundTheFurniture(blocking, room),
  }));
  const blockings = new Map(cast.map((member) => [member.id, member.blocking]));
  const mark: (t: number) => Locate = (t) => (id) => {
    const blocking = blockings.get(id);
    return blocking === undefined ? undefined : positionAt(blocking, t);
  };
  const plan = keepApart(
    0,
    scene.seconds,
    (t) =>
      cast.map(({ id, blocking }) => {
        const { x, z, facing, rest, restPose, seat, clip, action } = stateAt(blocking, t, mark(t));
        const head = headRoom(id, clip ?? action, rest !== null);
        const on = room?.objects.find((object) => object.id === rest);
        const frame = on === undefined ? undefined : restFrameFor(on, restPose, seat);
        if (frame === undefined) return { id, x, z, facing, head, held: rest !== null };
        const { origin, facing: faces } = frame;
        return { id, x: origin.x, z: origin.z, facing: faces, head, held: true };
      }),
    room === null ? undefined : stageFloor(room),
  );
  const at = (id: CharacterId, t: number): PlanPoint | undefined => {
    const spot = mark(t)(id);
    if (spot === undefined) return undefined;
    const aside = stepAside(plan, id, t);
    return [spot[0] + aside.x, spot[1] + aside.z];
  };
  return {
    at,
    state: (id, t) => {
      const blocking = blockings.get(id);
      if (blocking === undefined) return undefined;
      const state = stateAt(blocking, t, (other) => at(other, t));
      const aside = stepAside(plan, id, t);
      return { ...state, x: state.x + aside.x, z: state.z + aside.z };
    },
  };
}

/**
 * How far a speaker turns from whoever he is talking to towards the camera,
 * 0 to 1: the stage "cheat out", so a face is seen on its own punchline.
 */
export const CHEAT_SHARE = 0.6;
/** Seconds the cheat takes to come in before a line and to go after it. */
export const CHEAT_EASE = 0.4;
/** Walking pace, in metres a second, at which a speaker no longer cheats. */
const CHEAT_STILL = 0.3;

/** How much a raccoon is cheating out at a time, 0 to 1: he is on a line. */
export function speakingAt(lines: readonly DirectedLine[], who: string, t: number): number {
  let weight = 0;
  for (const line of lines) {
    if (line.who !== who) continue;
    const rise = (t - (line.from - CHEAT_EASE)) / CHEAT_EASE;
    const fall = (line.to + CHEAT_EASE - t) / CHEAT_EASE;
    const k = Math.max(0, Math.min(1, rise, fall));
    weight = Math.max(weight, k * k * (3 - 2 * k));
  }
  return weight;
}

/**
 * A facing (radians) turned part way to the camera, which looks from
 * `cameraFacing` (radians, the way a raccoon would face to look into it).
 * A raccoon on the move keeps his heading, so nobody walks sideways.
 */
export function cheatOut(
  facing: number,
  cameraFacing: number,
  weight: number,
  speed: number,
): number {
  const still = Math.max(0, 1 - speed / CHEAT_STILL);
  const diff = Math.atan2(Math.sin(cameraFacing - facing), Math.cos(cameraFacing - facing));
  return facing + diff * CHEAT_SHARE * weight * still;
}

/** Seconds a bubble takes to pop in, and to go. */
export const BUBBLE_IN = 0.18;
export const BUBBLE_OUT = 0.22;

/** The lines up at a time, each with how far in it is, 0 to 1. */
export function linesAt(
  lines: readonly DirectedLine[],
  t: number,
): { readonly line: DirectedLine; readonly shown: number }[] {
  return lines.flatMap((line) => {
    if (t < line.from || t > line.to + BUBBLE_OUT) return [];
    const growing = Math.min(1, (t - line.from) / BUBBLE_IN);
    const going = t <= line.to ? 1 : 1 - (t - line.to) / BUBBLE_OUT;
    return [{ line, shown: Math.max(0, Math.min(growing, going)) }];
  });
}

/** How far a cued door is open at a time, 0 to 1, swinging over the given seconds. */
export function doorAt(cue: DoorCue, t: number, swing: number, shut: number): number {
  if (t <= cue.opens) return 0;
  const opening = Math.min(1, (t - cue.opens) / Math.max(swing, 1e-6));
  if (t <= cue.shuts) return easeInOut(opening);
  const closing = Math.min(1, (t - cue.shuts) / Math.max(shut, 1e-6));
  return easeInOut(opening) * (1 - easeInOut(closing));
}

function easeInOut(k: number): number {
  return k * k * (3 - 2 * k);
}

/** A camera key: the numbers the glide interpolates, in any order the caller likes. */
export interface Keyed {
  readonly t: number;
  readonly values: readonly number[];
}

/**
 * The keys of the shot running at `t`: from the last cut at or before it up
 * to the next cut, so the camera glides within a shot and jumps between two.
 */
export function shotRun<K extends { readonly t: number; readonly cut?: boolean }>(
  keys: readonly K[],
  t: number,
): readonly K[] {
  let start = 0;
  keys.forEach((key, i) => {
    if (i > 0 && key.cut === true && key.t <= t) start = i;
  });
  const next = keys.findIndex((key, i) => i > start && key.cut === true);
  return keys.slice(start, next < 0 ? keys.length : next);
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
