/**
 * A scene's sound, as a list of moments: every cue and every line of babble,
 * each at its second on the scene's clock. One pure function per kind of
 * scene, read twice: by the game, which plays each moment as its clock
 * passes it (`useSceneSound.ts`), and by the film tool, which mixes them
 * into the pitch films' soundtracks (`tools/audio/film-sound.ts`). So the
 * film sounds exactly as the game does, to the frame.
 */

import {
  CLIP_CUES,
  GESTURE_CUES,
  PROP_CUES,
  SCENE_STEPS,
  SCENE_STEP_SOUND,
  STING_CUES,
  type CharacterId,
  type CueHit,
  type CueSoundId,
  type DirectedScene,
  type Expression,
  type PlanPoint,
  type SceneFloor,
  type SpeechTone,
  type StageClip,
  type StageDirection,
  type VoiceMood,
} from '@roomate/content';
import { seedOf } from '../../audio/synth/dsp.ts';
import { poseAt, type Blocking as StagedBlocking } from '../gate/blocking.ts';

export interface CueMoment {
  readonly kind: 'cue';
  /** Seconds on the scene's clock. */
  readonly at: number;
  readonly sound: CueSoundId;
  readonly gain: number;
  /** Which take, for a sound with several: steps alternate. */
  readonly take: number;
  /** Who made it, when somebody did: the film tool hears it from where he stands. */
  readonly who?: string;
  /** Fired by a clip starting, rather than by a prop or a foot. */
  readonly fromClip?: true;
}

export interface VoiceMoment {
  readonly kind: 'voice';
  readonly at: number;
  readonly who: CharacterId;
  readonly text: string;
  readonly tone: SpeechTone;
  readonly mood: VoiceMood;
  /** How long the bubble is up: the babble never runs past it. */
  readonly maxSeconds: number;
}

export type SoundMoment = CueMoment | VoiceMoment;

/** Where a raccoon is heard across the stereo field: his own place, a little off centre. */
export function panOf(who: string | undefined): number {
  if (who === undefined) return 0;
  return ((seedOf(who) % 1000) / 1000 - 0.5) * 0.5;
}

/** The feeling a line is said with, from its words and the face he says them with. */
export function moodOf(text: string, tone: SpeechTone, face: Expression | null): VoiceMood {
  if (tone === 'shout' || face === 'angry' || face === 'frustrated') return 'angry';
  const end = text.trim().slice(-1);
  if (end === '?' || end === '!' || face === 'surprised') return 'rising';
  if (face === 'guilty' || face === 'sad' || face === 'embarrassed') return 'falling';
  return 'neutral';
}

function hits(
  list: readonly CueHit[] | undefined,
  at: number,
  extra: Partial<Pick<CueMoment, 'who' | 'fromClip'>> = {},
): CueMoment[] {
  /* Two raccoons doing the same thing are never in step to the millisecond, nor on one take. */
  const seed = extra.who === undefined ? 0 : seedOf(extra.who);
  const lag = extra.fromClip === true ? (seed % 5) * 0.014 : 0;
  return (list ?? []).map((hit, i) => ({
    kind: 'cue',
    at: at + hit.at + lag,
    sound: hit.sound,
    gain: hit.gain ?? 1,
    take: i + (seed % 3),
    ...extra,
  }));
}

function pathLength(path: readonly PlanPoint[]): number {
  let length = 0;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    if (a !== undefined && b !== undefined) length += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return length;
}

/** Footsteps over a walk: one a stride, evenly through it, alternate takes. */
function steps(
  who: string,
  from: number,
  to: number,
  metres: number,
  floor: SceneFloor,
  sneaking: boolean,
): CueMoment[] {
  const seconds = to - from;
  if (seconds <= 0 || metres / seconds < SCENE_STEPS.minSpeed) return [];
  const stride = sneaking ? SCENE_STEPS.sneakStrideM : SCENE_STEPS.strideM;
  const count = Math.max(1, Math.floor(metres / stride));
  const sound = sneaking ? SCENE_STEPS.sneakSound : SCENE_STEP_SOUND[floor];
  const out: CueMoment[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push({
      kind: 'cue',
      at: from + ((i + 0.5) / count) * seconds,
      sound,
      gain: sneaking ? SCENE_STEPS.sneakGain * 2 : 1,
      take: i,
      who,
    });
  }
  return out;
}

const byTime = (a: SoundMoment, b: SoundMoment): number => a.at - b.at;

/** Sounds a mouth makes: they stop while that mouth is talking. */
const MOUTH: ReadonlySet<CueSoundId> = new Set(['munch', 'hmm']);

/** In order, and nobody chews through his own line. */
function finish(moments: SoundMoment[], idOf: (who: string) => string | undefined): SoundMoment[] {
  const lines = moments.filter((m): m is VoiceMoment => m.kind === 'voice');
  return moments
    .filter(
      (m) =>
        m.kind === 'voice' ||
        !MOUTH.has(m.sound) ||
        !lines.some(
          (line) =>
            line.who === idOf(m.who ?? '') &&
            m.at >= line.at - 0.1 &&
            m.at <= line.at + line.maxSeconds,
        ),
    )
    .sort(byTime);
}

/** A directed scene (the flat at 3am), on its own clock in seconds. */
export function directedSound(scene: DirectedScene, floor: SceneFloor): SoundMoment[] {
  const out: SoundMoment[] = [];
  for (const member of scene.cast) {
    let clip: StageClip | null = null;
    let action: StageClip | null = null;
    let until = -1;
    for (const beat of member.blocking) {
      const touching = Math.abs(beat.from - until) < 1e-3;
      const nextClip = beat.clip ?? null;
      if (nextClip !== null && (!touching || nextClip !== clip)) {
        out.push(...hits(CLIP_CUES[nextClip], beat.from, { who: member.id, fromClip: true }));
      }
      const nextAction = beat.action ?? null;
      if (nextAction !== null && (!touching || nextAction !== action)) {
        out.push(...hits(CLIP_CUES[nextAction], beat.from, { who: member.id }));
      }
      if (beat.gesture !== undefined) {
        out.push(...hits(GESTURE_CUES[beat.gesture], beat.from, { who: member.id }));
      }
      if (beat.path !== undefined) {
        out.push(
          ...steps(
            member.id,
            beat.from,
            beat.to,
            pathLength(beat.path),
            floor,
            beat.clip === 'sneak',
          ),
        );
      }
      clip = nextClip;
      action = nextAction;
      until = beat.to;
    }
  }
  for (const line of scene.lines) {
    const beat = scene.cast
      .find((member) => member.id === line.who)
      ?.blocking.find((b) => b.from <= line.from + 1e-3 && line.from < b.to);
    out.push({
      kind: 'voice',
      at: line.from + 0.05,
      who: line.who,
      text: line.text,
      tone: line.tone,
      mood: moodOf(line.text, line.tone, beat?.expression ?? null),
      maxSeconds: line.to - line.from,
    });
  }
  for (const door of scene.doors) {
    out.push(...hits(PROP_CUES.fridgeOpen, door.opens), ...hits(PROP_CUES.fridgeClose, door.shuts));
  }
  for (const prop of scene.props) {
    if (prop.takenAt !== undefined) out.push(...hits(PROP_CUES.sliceTaken, prop.takenAt));
  }
  out.push(...hits(scene.cues, 0));
  return finish(out, (who) => who);
}

/** The engine's tone of voice in the bubble's words. */
function toneOf(tone: string): SpeechTone {
  return tone === 'shout' || tone === 'whisper' || tone === 'think' ? tone : 'say';
}

/**
 * A staged scene (the street story, the gate scene), from its blocking and
 * the directions it was blocked from. Seconds, from the scene's own zero.
 */
export function stagedSound(
  blocking: StagedBlocking,
  directions: readonly StageDirection[],
  floor: SceneFloor,
): SoundMoment[] {
  const out: SoundMoment[] = [];
  /* A slip or a fall the stage tips the body for is heard from its beats below, not its clip. */
  const tipped = new Set(
    directions.flatMap((d) => (d.beat === 'slip' || d.beat === 'fall' ? [d.who] : [])),
  );
  for (const actor of blocking.actors) {
    let last: StageClip | null = null;
    let until = -1;
    for (const span of actor.clips) {
      const touching = Math.abs(span.from - until) < 1;
      const heardElsewhere = span.value === 'slip-fall' && tipped.has(actor.id);
      if ((!touching || span.value !== last) && !heardElsewhere) {
        out.push(
          ...hits(CLIP_CUES[span.value], span.from / 1000, { who: actor.id, fromClip: true }),
        );
      }
      last = span.value;
      until = span.to;
    }
    for (const leg of actor.legs) {
      if (leg.slide === true) continue;
      out.push(...steps(actor.id, leg.t0 / 1000, leg.t1 / 1000, leg.length, floor, false));
    }
  }
  for (const bubble of blocking.bubbles) {
    const pose = poseAt(blocking, bubble.from + 50);
    const face = pose.actors.find((a) => a.id === bubble.who)?.expression ?? null;
    const character = blocking.actors.find((a) => a.id === bubble.who)?.character;
    if (character === undefined) continue;
    const tone = toneOf(bubble.tone);
    out.push({
      kind: 'voice',
      at: bubble.from / 1000 + 0.05,
      who: character,
      text: bubble.line,
      tone,
      mood: moodOf(bubble.line, tone, face),
      maxSeconds: (bubble.to - bubble.from) / 1000,
    });
  }
  for (const sting of blocking.stings) out.push(...hits(STING_CUES[sting.sting], sting.at / 1000));
  for (const direction of directions) {
    if (direction.beat === 'slip') {
      out.push(...hits(PROP_CUES.slipOnIce, direction.atMs / 1000, { who: direction.who }));
    }
    if (direction.beat === 'fall') {
      const landed = (direction.atMs + direction.ms * 0.45) / 1000;
      out.push(...hits(PROP_CUES.fallInSnow, landed, { who: direction.who }));
    }
  }
  return finish(out, (who) => blocking.actors.find((a) => a.id === who)?.character);
}
