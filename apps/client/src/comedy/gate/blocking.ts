/**
 * The stage player: a scene's directions, blocked onto the floor of a flat,
 * and read back at any moment.
 *
 * `blockScene` walks the directions once, in order, and writes each actor's
 * part as tracks: the paths walked, which way they face and when, the clip,
 * the face, the props. `poseAt` reads every track at one moment. Nothing
 * here keeps a clock, so a frame is a pure function of its time: the live
 * scene and a frame-stepped recording draw exactly the same thing.
 *
 * Words come from `perform.ts` in `@roomate/content`: which clip a gesture
 * is, which face a mark is. A place in the script becomes a spot on the
 * floor through the scene's marks, then the flat's own furniture.
 */

import {
  headRoom,
  BEAT_CLIP,
  BEAT_EXPRESSION,
  CAMERA,
  FACE_EXPRESSION,
  GESTURE_CLIP,
  HELD_GESTURES,
  MARK_EXPRESSION,
  TONE_CLIP,
  USE_CLIP,
  type ApartmentDef,
  type CharacterId,
  type ComedyMark,
  type ComedyProp,
  type ComedySting,
  type Expression,
  type SceneScriptDef,
  type SpeechTone,
  type Spot,
  type StageClip,
  type StageDirection,
  type StageMark,
} from '@roomate/content';
import { pathFinder } from '../directed/roundTheFurniture.ts';
import { keepApart, stageFloor, stepAside, type ApartPlan } from '@roomate/sim';

/** How long a turn on the spot takes. */
const TURN_MS = 380;
/** How long a mark hangs over a head. */
const MARK_MS = 1500;
/** How long a face brought by a beat or a mark lasts before the chosen face is back. */
const PASSING_FACE_MS = 2200;
/** A held gesture (the phone up, the arms crossed) is put down after this at the latest. */
const HOLD_MAX_MS = 6000;
/** How far back the body tips when the feet go on ice, radians. */
const SLIP_PITCH = 0.5;
/** A fall goes over backwards, nearly flat, with a little twist: into whatever is behind him. */
const FALL_PITCH = 1.25;
const FALL_ROLL = 0.18;
/** How far the feet carry on along the ice, metres, unless the scene says. */
const SLIP_SLIDE_M = 1.6;
/** How far from somebody you stop when you go to them. */
const ARM_M = 0.85;
/** A line stays up a little after its beat, so the last word can be read. */
const LINE_TAIL_MS = 500;
/** How long the camera stays on a face it caught, past the beat. */
const CATCH_TAIL_MS = 700;

const DEG = Math.PI / 180;
/** The facing that looks down the lens. */
const TO_CAMERA = CAMERA.yaw * DEG;

type Point = readonly [number, number];

interface Leg {
  readonly t0: number;
  readonly t1: number;
  readonly path: readonly Point[];
  readonly length: number;
  /** Carried along on his back or his feet, not walked: no gait, no turn. */
  readonly slide?: boolean;
}

/** A tip of the whole body, about the feet: back (pitch) and over (roll), radians. */
interface Tip {
  readonly at: number;
  readonly ms: number;
  readonly pitch: number;
  readonly roll: number;
}

interface Timed<T> {
  readonly from: number;
  readonly to: number;
  readonly value: T;
}

interface ActorTrack {
  readonly id: string;
  readonly character: CharacterId;
  readonly start: Point;
  readonly legs: Leg[];
  /** Facing keys: from `at`, turn to `facing`. */
  readonly turns: { at: number; facing: number }[];
  readonly clips: Timed<StageClip>[];
  /** A face chosen on purpose stays until the next one. */
  readonly faces: { at: number; face: Expression }[];
  /** A face that comes with a beat or a mark, and passes. */
  readonly passing: Timed<Expression>[];
  readonly tips: Tip[];
  /** On stage from, and off it from. */
  enterAt: number;
  exitAt: number;
  startFacing: number;
}

export interface Bubble {
  readonly key: string;
  readonly who: string;
  readonly line: string;
  readonly tone: SpeechTone;
  readonly from: number;
  readonly to: number;
}

export interface MarkShown {
  readonly key: string;
  readonly who: string;
  readonly mark: ComedyMark;
  readonly from: number;
  readonly to: number;
}

/** Where a prop is: on a piece of furniture, in a paw, or on a face. */
export type PropPlace =
  | { readonly kind: 'floor'; readonly x: number; readonly y: number; readonly z: number }
  | { readonly kind: 'hand'; readonly who: string }
  | { readonly kind: 'face'; readonly who: string };

interface PropSpan {
  readonly prop: ComedyProp;
  readonly from: number;
  readonly to: number;
  readonly place: PropPlace;
}

export interface Blocking {
  readonly endMs: number;
  readonly actors: readonly ActorTrack[];
  readonly bubbles: readonly Bubble[];
  readonly marks: readonly MarkShown[];
  readonly props: readonly PropSpan[];
  readonly stings: readonly { readonly at: number; readonly sting: ComedySting }[];
  readonly catches: readonly Timed<string>[];
  /** Who steps aside for whom, so nobody is inside anybody (`keepApart`). */
  readonly apart: ApartPlan;
}

export interface ActorPose {
  readonly id: string;
  readonly character: CharacterId;
  readonly onStage: boolean;
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z, as `Motion.facing`. */
  readonly facing: number;
  /** Metres a second, for the gait. */
  readonly speed: number;
  /** What to play standing still, or null for the idle. */
  readonly clip: StageClip | null;
  readonly expression: Expression | null;
  /** The body tipped back, radians: feet going on the ice. */
  readonly pitch: number;
  /** The body tipped over sideways, radians: in the snow pile. */
  readonly roll: number;
}

export interface StagePose {
  readonly actors: readonly ActorPose[];
  readonly bubbles: readonly Bubble[];
  readonly marks: readonly MarkShown[];
  readonly props: readonly { readonly prop: ComedyProp; readonly place: PropPlace }[];
  /** Where the camera should look: the face it caught, else the middle of the action. */
  readonly focus: Point;
  /** Whose face the camera is on, if anybody's. */
  readonly caught: string | null;
}

/* ---------- Geometry ---------- */

function distance(a: Point, b: Point): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function facingTo(from: Point, to: Point): number {
  return Math.atan2(to[0] - from[0], to[1] - from[1]);
}

function pathLength(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    if (a !== undefined && b !== undefined) total += distance(a, b);
  }
  return total;
}

/** The point `along` metres down a path, and the way that stretch of it runs. */
function alongPath(
  path: readonly Point[],
  along: number,
): { readonly at: Point; readonly heading: number | null } {
  let left = along;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    if (a === undefined || b === undefined) continue;
    const step = distance(a, b);
    if (left <= step || i === path.length - 1) {
      const k = step === 0 ? 1 : Math.min(1, left / step);
      return {
        at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k],
        heading: step === 0 ? null : facingTo(a, b),
      };
    }
    left -= step;
  }
  const last = path[path.length - 1] ?? [0, 0];
  return { at: last, heading: null };
}

function shortestTurn(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Eased in and out, so a walk sets off and pulls up rather than sliding. */
function ease(u: number): number {
  return 0.5 - Math.cos(Math.PI * u) / 2;
}

/* ---------- Blocking ---------- */

function spotKey(spot: Spot): string {
  switch (spot.kind) {
    case 'object':
      return `object:${spot.objectKind}`;
    case 'objectId':
      return `piece:${spot.id}`;
    case 'room':
      return `room:${spot.room}`;
    case 'door':
      return 'door';
    case 'actor':
      return `actor:${spot.id}`;
  }
}

/**
 * A scene's directions, blocked onto a flat. `script` gives the cast's
 * opening places, the marks and the entrances; `flat` the furniture any
 * place the marks do not name is found by, and that walks go round; null out of doors,
 * where `floor` says what there is to stand on.
 */
export function blockScene(
  directions: readonly StageDirection[],
  script: Pick<SceneScriptDef, 'cast' | 'marks' | 'entrances'>,
  flat: ApartmentDef | null,
  endMs: number,
  slipSlideM: number = SLIP_SLIDE_M,
  floor: Floor | undefined = flat === null ? undefined : stageFloor(flat),
): Blocking {
  const { objects, rooms } = flat ?? { objects: [], rooms: [] };
  const round = flat === null ? null : pathFinder(flat);
  const tracks = new Map<string, ActorTrack>();
  /* Where each actor will be once the walk they are on ends. */
  const placed = new Map<string, Point>();
  for (const member of script.cast) {
    const start: Point = [member.start.x, member.start.z];
    const entersLater = directions.some(
      (d) =>
        d.beat === 'enter' &&
        d.who === member.character &&
        !directions.some(
          (e) =>
            e.atMs < d.atMs &&
            'who' in e &&
            e.who === member.character &&
            (e.beat === 'move' || e.beat === 'say'),
        ),
    );
    tracks.set(member.character, {
      id: member.character,
      character: member.character,
      start,
      legs: [],
      turns: [],
      clips: [],
      faces: [],
      passing: [],
      tips: [],
      enterAt: entersLater ? Infinity : 0,
      exitAt: Infinity,
      startFacing: member.start.facingDeg * DEG,
    });
    placed.set(member.character, start);
  }

  const markFor = (spot: Spot, who: string): StageMark | null => {
    const key = spotKey(spot);
    return script.marks[`${key}#${who}`] ?? script.marks[key] ?? null;
  };

  const furniture = (spot: Spot): Point | null => {
    if (spot.kind === 'object') {
      const o = objects.find((obj) => obj.kind === spot.objectKind);
      return o === undefined ? null : [o.x, o.z];
    }
    if (spot.kind === 'objectId') {
      const o = objects.find((obj) => obj.id === spot.id);
      return o === undefined ? null : [o.x, o.z];
    }
    if (spot.kind === 'room') {
      const r = rooms.find((room) => room.id === spot.room);
      return r === undefined ? null : [(r.x[0] + r.x[1]) / 2, (r.z[0] + r.z[1]) / 2];
    }
    if (spot.kind === 'door') {
      const o = objects.find((obj) => obj.kind === 'door');
      return o === undefined ? null : [o.x, o.z];
    }
    return placed.get(spot.id) ?? null;
  };

  /** What somebody looks at: the thing itself, not where they would stand to use it. */
  const lookPoint = (spot: Spot): Point | null => furniture(spot);

  /** Where somebody goes to: their mark, else a step short of the thing. */
  const goPoint = (spot: Spot, who: string, from: Point): StageMark | null => {
    const mark = markFor(spot, who);
    if (mark !== null) return mark;
    const target = furniture(spot);
    if (target === null) return null;
    const gap = distance(from, target);
    const k = gap <= ARM_M ? 0 : (gap - ARM_M) / gap;
    const stop: Point = [from[0] + (target[0] - from[0]) * k, from[1] + (target[1] - from[1]) * k];
    return { x: stop[0], z: stop[1], facingDeg: facingTo(stop, target) / DEG };
  };

  const walk = (
    track: ActorTrack,
    d: StageDirection,
    from: Point,
    to: StageMark,
    slide = false,
  ): void => {
    const marks: readonly Point[] = [from, ...(to.via ?? []), [to.x, to.z]];
    const path = round === null || slide ? marks : round(marks);
    const length = pathLength(path);
    track.legs.push({ t0: d.atMs, t1: d.atMs + d.ms, path, length, slide });
    if (!slide) track.turns.push({ at: d.atMs + d.ms, facing: to.facingDeg * DEG });
    placed.set(track.id, [to.x, to.z]);
  };

  /** Which way he is facing once everything asked of him so far has played. */
  const heading = (track: ActorTrack): number => {
    const turn = track.turns.at(-1);
    return turn === undefined ? track.startFacing : turn.facing;
  };

  const clip = (track: ActorTrack, d: StageDirection, value: StageClip, to?: number): void => {
    track.clips.push({ from: d.atMs, to: to ?? d.atMs + d.ms, value });
  };

  const bubbles: Bubble[] = [];
  const marks: MarkShown[] = [];
  const props: PropSpan[] = [];
  const stings: { at: number; sting: ComedySting }[] = [];
  const catches: Timed<string>[] = [];
  /* Props on show: started, waiting for the beat that takes them away. */
  const open = new Map<string, { prop: ComedyProp; from: number; place: PropPlace }>();
  const closeProp = (key: string, at: number): void => {
    const shown = open.get(key);
    if (shown === undefined) return;
    props.push({ ...shown, to: at });
    open.delete(key);
  };
  const openProp = (key: string, prop: ComedyProp, at: number, place: PropPlace): void => {
    closeProp(key, at);
    open.set(key, { prop, from: at, place });
  };
  const propOnFurniture = (spot: Spot): PropPlace | null => {
    if (spot.kind === 'actor') return { kind: 'face', who: spot.id };
    const o =
      spot.kind === 'object'
        ? objects.find((obj) => obj.kind === spot.objectKind)
        : spot.kind === 'objectId'
          ? objects.find((obj) => obj.id === spot.id)
          : undefined;
    if (o === undefined) return null;
    return { kind: 'floor', x: o.x, y: (o.elevation ?? 0) + o.height, z: o.z };
  };
  const tableOffset = (prop: ComedyProp, place: PropPlace): PropPlace =>
    place.kind === 'floor' && prop === 'last-slice' ? { ...place, x: place.x + 0.3 } : place;

  for (const d of directions) {
    if (d.beat === 'sting') {
      stings.push({ at: d.atMs, sting: d.sting });
      continue;
    }
    if (d.beat === 'catchCam') {
      catches.push({ from: d.atMs, to: d.atMs + d.ms + CATCH_TAIL_MS, value: d.on });
      const track = tracks.get(d.on);
      if (track !== undefined) track.turns.push({ at: d.atMs, facing: TO_CAMERA });
      continue;
    }
    if (d.beat === 'prop') {
      const key = `${d.prop}@${spotKey(d.at)}`;
      if (d.action === 'remove') {
        closeProp(key, d.atMs);
        continue;
      }
      const place = propOnFurniture(d.at);
      if (place !== null) openProp(key, d.prop, d.atMs, tableOffset(d.prop, place));
      continue;
    }
    if (!('who' in d)) continue;
    const track = tracks.get(d.who);
    if (track === undefined) continue;
    const here = placed.get(d.who) ?? track.start;
    switch (d.beat) {
      case 'move': {
        const to = goPoint(d.to, d.who, here);
        if (to !== null) walk(track, d, here, to);
        break;
      }
      case 'chase': {
        const target = placed.get(d.after);
        if (target !== undefined) {
          const gap = distance(here, target);
          const k = gap <= ARM_M ? 0 : (gap - ARM_M) / gap;
          const stop: Point = [
            here[0] + (target[0] - here[0]) * k,
            here[1] + (target[1] - here[1]) * k,
          ];
          walk(track, d, here, { x: stop[0], z: stop[1], facingDeg: facingTo(stop, target) / DEG });
        }
        break;
      }
      case 'enter': {
        const door = markFor(d.from, d.who);
        const inside = script.entrances[track.character];
        track.enterAt = Math.min(track.enterAt, d.atMs);
        if (door !== null && inside !== undefined) {
          /* He was never seen before the door: he starts from it. */
          placed.set(d.who, [door.x, door.z]);
          walk(track, d, [door.x, door.z], inside);
          if (track.legs.length === 1) track.startFacing = door.facingDeg * DEG;
        }
        break;
      }
      case 'exit': {
        const to = goPoint(d.to, d.who, here);
        if (to !== null) walk(track, d, here, to);
        track.exitAt = d.atMs + d.ms;
        break;
      }
      case 'look': {
        const at = lookPoint(d.at);
        if (at !== null) track.turns.push({ at: d.atMs, facing: facingTo(here, at) });
        break;
      }
      case 'use':
        clip(track, d, USE_CLIP[d.verb]);
        break;
      case 'eat': {
        clip(track, d, 'eat');
        track.passing.push({ from: d.atMs, to: d.atMs + d.ms, value: 'hungry' });
        /* The slice leaves the table for the paw, and is gone when it is eaten. */
        for (const key of [...open.keys()]) {
          if (key.startsWith(`${d.item}@`)) closeProp(key, d.atMs);
        }
        openProp(`${d.item}@hand:${d.who}`, d.item, d.atMs, { kind: 'hand', who: d.who });
        if (d.item === 'last-slice') closeProp(`${d.item}@hand:${d.who}`, d.atMs + d.ms);
        break;
      }
      case 'hide': {
        const value = BEAT_CLIP.hide;
        if (value !== undefined) clip(track, d, value, d.atMs + d.ms + 2000);
        closeProp(`${d.item}@hand:${d.who}`, d.atMs + d.ms);
        break;
      }
      case 'gesture': {
        const value = GESTURE_CLIP[d.gesture];
        const held = HELD_GESTURES.includes(d.gesture);
        clip(track, d, value, held ? d.atMs + HOLD_MAX_MS : d.atMs + d.ms);
        if (d.at !== undefined) {
          const at = lookPoint(d.at);
          if (at !== null) track.turns.push({ at: d.atMs, facing: facingTo(here, at) });
        }
        if (d.gesture === 'film' || d.gesture === 'phone-call') {
          openProp(`phone@hand:${d.who}`, 'phone', d.atMs, { kind: 'hand', who: d.who });
          closeProp(`phone@hand:${d.who}`, d.atMs + HOLD_MAX_MS);
        }
        break;
      }
      case 'say': {
        /* A held gesture carries on under the line; otherwise the line is the body. */
        const holding = track.clips.some(
          (c) =>
            c.from <= d.atMs &&
            c.to > d.atMs &&
            (c.value === 'phone' || c.value === 'fake-call' || c.value === 'hands-hips'),
        );
        if (!holding) clip(track, d, TONE_CLIP[d.tone]);
        if (d.tone === 'loud')
          track.passing.push({ from: d.atMs, to: d.atMs + d.ms, value: 'angry' });
        bubbles.push({
          key: `${String(d.atMs)}-${d.who}`,
          who: d.who,
          line: d.line,
          tone: d.tone === 'loud' ? 'shout' : d.tone === 'whisper' ? 'whisper' : 'say',
          from: d.atMs,
          to: d.atMs + d.ms + LINE_TAIL_MS,
        });
        break;
      }
      case 'emote': {
        marks.push({
          key: `${String(d.atMs)}-${d.who}`,
          who: d.who,
          mark: d.mark,
          from: d.atMs,
          to: d.atMs + Math.max(d.ms, MARK_MS),
        });
        const face = MARK_EXPRESSION[d.mark];
        if (face !== undefined) {
          track.passing.push({ from: d.atMs, to: d.atMs + PASSING_FACE_MS, value: face });
        }
        break;
      }
      case 'face':
        track.faces.push({ at: d.atMs, face: FACE_EXPRESSION[d.face] });
        break;
      case 'freeze': {
        const value = BEAT_CLIP.freeze;
        if (value !== undefined) clip(track, d, value, d.atMs + d.ms + 900);
        break;
      }
      case 'slip': {
        /* The feet go: carried on along the ice, tipping back. */
        const facing = heading(track);
        const to: StageMark = {
          x: here[0] + Math.sin(facing) * slipSlideM,
          z: here[1] + Math.cos(facing) * slipSlideM,
          facingDeg: facing / DEG,
        };
        walk(track, d, here, to, true);
        track.tips.push({ at: d.atMs, ms: d.ms * 0.6, pitch: SLIP_PITCH, roll: 0 });
        const value = BEAT_CLIP.slip;
        if (value !== undefined) clip(track, d, value, d.atMs + d.ms);
        break;
      }
      case 'fall': {
        /* Over, and into whatever he was sliding at. */
        const onto = d.onto === undefined ? null : markFor(d.onto, d.who);
        if (onto !== null) {
          walk(track, d, here, onto, true);
          track.turns.push({ at: d.atMs, facing: onto.facingDeg * DEG });
        }
        track.tips.push({ at: d.atMs, ms: d.ms * 0.7, pitch: FALL_PITCH, roll: FALL_ROLL });
        const value = BEAT_CLIP.fall;
        if (value !== undefined) clip(track, d, value, d.atMs + d.ms);
        break;
      }
      case 'getUp':
        track.tips.push({ at: d.atMs, ms: d.ms, pitch: 0, roll: 0 });
        break;
    }
    const passing = BEAT_EXPRESSION[d.beat];
    if (passing !== undefined && d.beat !== 'eat') {
      track.passing.push({ from: d.atMs, to: d.atMs + PASSING_FACE_MS, value: passing });
    }
  }
  /* The sauce is on his face for good once it is there; a prop nobody removes stays. */
  for (const [key, shown] of open) {
    props.push({ ...shown, to: Infinity });
    open.delete(key);
  }
  const actors = [...tracks.values()];
  return {
    endMs,
    actors,
    apart: apartIn(actors, endMs, floor),
    bubbles: bubbles.map((b) => {
      /* A speaker's next line takes the bubble over: no two from one mouth. */
      const next = bubbles.find((o) => o.who === b.who && o.from > b.from);
      return next === undefined ? b : { ...b, to: Math.min(b.to, next.from) };
    }),
    marks,
    props,
    stings,
    catches,
  };
}

/* ---------- Reading it back ---------- */

function latest<T extends { readonly from: number; readonly to: number }>(
  spans: readonly T[],
  t: number,
): T | undefined {
  let found: T | undefined;
  for (const span of spans) if (span.from <= t && t < span.to) found = span;
  return found;
}

function actorAt(track: ActorTrack, t: number): ActorPose {
  let at: Point = track.start;
  let speed = 0;
  let heading: number | null = null;
  for (const leg of track.legs) {
    if (t < leg.t0) break;
    const last = leg.path[leg.path.length - 1] ?? at;
    if (t >= leg.t1) {
      at = last;
      continue;
    }
    const span = leg.t1 - leg.t0;
    const u = (t - leg.t0) / span;
    if (leg.slide === true) {
      /* A slide starts fast and slows, and is no walk. */
      at = alongPath(leg.path, leg.length * (1 - (1 - u) * (1 - u))).at;
      continue;
    }
    const there = alongPath(leg.path, leg.length * ease(u));
    at = there.at;
    heading = there.heading;
    speed = ((leg.length / span) * 1000 * Math.PI * Math.sin(Math.PI * u)) / 2;
  }

  let facing = track.startFacing;
  if (heading !== null && speed > 0.05) {
    facing = heading;
  } else {
    /* The last turn asked for, eased in from where the one before left him. */
    let settled = track.startFacing;
    for (const turn of track.turns) {
      if (turn.at > t) break;
      const k = Math.min(1, (t - turn.at) / TURN_MS);
      settled = settled + shortestTurn(settled, turn.facing) * ease(k);
    }
    facing = settled;
  }

  let pitch = 0;
  let roll = 0;
  for (const tip of track.tips) {
    if (tip.at > t) break;
    const k = ease(Math.min(1, (t - tip.at) / Math.max(1, tip.ms)));
    pitch += (tip.pitch - pitch) * k;
    roll += (tip.roll - roll) * k;
  }

  const face = track.faces.filter((f) => f.at <= t).at(-1)?.face ?? null;
  const passing = latest(track.passing, t)?.value;
  return {
    id: track.id,
    character: track.character,
    onStage: t >= track.enterAt && t < track.exitAt,
    x: at[0],
    z: at[1],
    facing,
    speed,
    clip: latest(track.clips, t)?.value ?? null,
    expression: passing ?? face,
    pitch,
    roll,
  };
}

/** Whether anybody can stand at a spot. */
type Floor = (x: number, z: number) => boolean;

/** Tipped this far a body is on the floor, and stays where it fell, radians. */
const FALLEN = 0.5;

function apartIn(
  tracks: readonly ActorTrack[],
  endMs: number,
  floor: Floor | undefined,
): ApartPlan {
  return keepApart(
    0,
    endMs / 1000,
    (t) =>
      tracks
        .map((track) => actorAt(track, t * 1000))
        .filter((actor) => actor.onStage)
        .map(({ id, character, x, z, facing, clip, pitch, roll }) => ({
          id,
          x,
          z,
          facing,
          head: headRoom(character, clip, false),
          held: Math.hypot(pitch, roll) > FALLEN,
        })),
    floor,
  );
}

/** Everything on stage at `t` milliseconds into the scene. */
export function poseAt(blocking: Blocking, t: number): StagePose {
  const actors = blocking.actors.map((track) => {
    const actor = actorAt(track, t);
    const aside = stepAside(blocking.apart, track.id, t / 1000);
    return { ...actor, x: actor.x + aside.x, z: actor.z + aside.z };
  });
  const caught = latest(blocking.catches, t)?.value ?? null;
  const on = actors.filter((a) => a.onStage);
  const held = caught === null ? undefined : on.find((a) => a.id === caught);
  const focus: Point =
    held !== undefined
      ? [held.x, held.z]
      : on.length === 0
        ? [0, 0]
        : [
            on.reduce((s, a) => s + a.x, 0) / on.length,
            on.reduce((s, a) => s + a.z, 0) / on.length,
          ];
  return {
    actors,
    bubbles: blocking.bubbles.filter((b) => b.from <= t && t < b.to),
    marks: blocking.marks.filter((m) => m.from <= t && t < m.to),
    props: blocking.props.filter((p) => p.from <= t && t < p.to),
    focus,
    caught: held === undefined ? null : caught,
  };
}

/** The stings that fall between two moments: each played once, as the clock passes it. */
export function stingsBetween(
  blocking: Blocking,
  from: number,
  to: number,
): readonly ComedySting[] {
  return blocking.stings.filter((s) => s.at >= from && s.at < to).map((s) => s.sting);
}
