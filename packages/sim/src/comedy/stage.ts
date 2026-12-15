/**
 * Turns a bit's beats into stage directions: roles become actor ids, each
 * beat gets its moment and its length, and a line is picked for how many
 * times this has happened before. `docs/design/COMEDY-BEATS.md` is the
 * contract.
 *
 * A beat whose actor was not cast (the optional witness, out at work) is
 * dropped rather than staged on nobody.
 */

import {
  BEAT_MS,
  type ActorRef,
  type BitBeat,
  type BitRole,
  type Spot,
  type SpotDef,
  type StageDirection,
} from '@roomate/content';

export interface Cue {
  readonly cast: Readonly<Partial<Record<BitRole, string>>>;
  /** Who `self` is, in a reaction. */
  readonly self?: string;
  /** Which line of an escalating `say`. */
  readonly level: number;
}

function actor(ref: ActorRef, cue: Cue): string | undefined {
  return ref === 'self' ? cue.self : cue.cast[ref];
}

function spot(def: SpotDef, cue: Cue): Spot | undefined {
  if (def.kind !== 'role') return def;
  const id = actor(def.role, cue);
  return id === undefined ? undefined : { kind: 'actor', id };
}

type Timing = { readonly atMs: number; readonly ms: number };

/** One beat as a direction, or undefined when somebody in it was not cast. */
function direct(beat: BitBeat, cue: Cue, t: Timing): StageDirection | undefined {
  switch (beat.beat) {
    case 'prop': {
      const at = spot(beat.at, cue);
      return at === undefined
        ? undefined
        : { ...t, beat: 'prop', action: beat.action, prop: beat.prop, at };
    }
    case 'sting':
      return { ...t, beat: 'sting', sting: beat.sting };
    case 'wait':
      return { ...t, beat: 'wait' };
    case 'catchCam': {
      const on = actor(beat.on, cue);
      return on === undefined ? undefined : { ...t, beat: 'catchCam', on };
    }
    default:
      break;
  }
  const who = actor(beat.who, cue);
  if (who === undefined) return undefined;
  switch (beat.beat) {
    case 'move': {
      const to = spot(beat.to, cue);
      return to === undefined ? undefined : { ...t, beat: 'move', who, to, pace: beat.pace };
    }
    case 'enter': {
      const from = spot(beat.from, cue);
      return from === undefined ? undefined : { ...t, beat: 'enter', who, from };
    }
    case 'exit': {
      const to = spot(beat.to, cue);
      return to === undefined
        ? undefined
        : { ...t, beat: 'exit', who, to, quick: beat.quick ?? false };
    }
    case 'look': {
      const at = spot(beat.at, cue);
      return at === undefined ? undefined : { ...t, beat: 'look', who, at };
    }
    case 'use':
      return { ...t, beat: 'use', who, objectKind: beat.objectKind, verb: beat.verb };
    case 'eat':
      return { ...t, beat: 'eat', who, item: beat.item };
    case 'freeze':
      return { ...t, beat: 'freeze', who };
    case 'hide':
      return { ...t, beat: 'hide', who, item: beat.item };
    case 'gesture': {
      if (beat.at === undefined) return { ...t, beat: 'gesture', who, gesture: beat.gesture };
      const at = spot(beat.at, cue);
      return at === undefined
        ? undefined
        : { ...t, beat: 'gesture', who, gesture: beat.gesture, at };
    }
    case 'say': {
      const line = beat.lines[Math.min(cue.level, beat.lines.length - 1)];
      return line === undefined
        ? undefined
        : { ...t, beat: 'say', who, line, tone: beat.tone ?? 'calm' };
    }
    case 'emote':
      return { ...t, beat: 'emote', who, mark: beat.mark };
    case 'face':
      return { ...t, beat: 'face', who, face: beat.face };
    case 'slip':
      return { ...t, beat: 'slip', who };
    case 'fall': {
      if (beat.onto === undefined) return { ...t, beat: 'fall', who };
      const onto = spot(beat.onto, cue);
      return onto === undefined ? undefined : { ...t, beat: 'fall', who, onto };
    }
    case 'getUp':
      return { ...t, beat: 'getUp', who, casual: beat.casual };
    case 'chase': {
      const after = actor(beat.after, cue);
      return after === undefined ? undefined : { ...t, beat: 'chase', who, after };
    }
  }
}

/**
 * Lays beats out in time from `startMs`. Returns the directions and the
 * moment the last one ends, so the next block can follow on.
 */
export function layBeats(
  beats: readonly BitBeat[],
  cue: Cue,
  startMs = 0,
): { readonly directions: readonly StageDirection[]; readonly endMs: number } {
  const directions: StageDirection[] = [];
  let cursor = startMs;
  let lastStart = startMs;
  let end = startMs;
  for (const beat of beats) {
    const ms = beat.ms ?? BEAT_MS[beat.beat];
    const atMs = beat.with === true ? lastStart : cursor;
    const staged = direct(beat, cue, { atMs, ms });
    if (staged === undefined) continue;
    directions.push(staged);
    lastStart = atMs;
    end = Math.max(end, atMs + ms);
    cursor = end;
  }
  return { directions, endMs: end };
}
