/**
 * Plays the comedy's sound in the game: the cues from the one cue table
 * (`CUE_SOUNDS` in `packages/content`), through the sound engine's world bus.
 * Raccoons are read, not heard: a line moves the speaker's mouth and makes
 * no sound (DECISIONS, 21 December 2026).
 *
 * Nothing here is fetched at first load. A cue from the game's library is
 * asked for through the engine's buffer bank the first time a scene warms
 * it, and plays from then on; a cue built in code (`audio/synth/fx.ts`) is
 * rendered here, once, and kept. While the context is locked (before the first tap, or in a frame
 * capture) every call is a quiet no-op.
 *
 * Only the scene makes these sounds. No control calls this module.
 */

import {
  CUE_SOUNDS,
  type CharacterId,
  type CueSoundId,
  type SpeechTone,
  type VoiceMood,
} from '@roomate/content';
import { bufferAt, playBuffer, soundContext } from '../../audio/engine/engine.ts';
import { SYNTH_TAKES, renderSynth } from '../../audio/synth/fx.ts';
import { babbleEnvelope, nowSeconds, startTalking } from '../../scene/face/lipFlap.ts';
import { taskEach } from '../../perf/taskEach.ts';
import type { CueMoment, SoundMoment } from './timeline.ts';

const AUDIO_BASE = '/assets/audio';

const synthBuffers = new Map<string, AudioBuffer>();

function toBuffer(context: AudioContext, samples: Float32Array, rate: number): AudioBuffer {
  const buffer = context.createBuffer(1, samples.length, rate);
  /* Safe: the renderers allocate plain (never shared) buffers; the DOM type only wants that said. */
  buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);
  return buffer;
}

/** The url of one take of a library cue. */
export function cueUrl(file: string, takes: number | undefined, take: number): string {
  return takes === undefined
    ? `${AUDIO_BASE}/${file}.mp3`
    : `${AUDIO_BASE}/${file}-${String((take % takes) + 1)}.mp3`;
}

/** A cue's buffer, ready to play, or null while it is still on its way. */
function cueBuffer(context: AudioContext, sound: CueSoundId, take: number): AudioBuffer | null {
  const def = CUE_SOUNDS[sound];
  if ('file' in def) return bufferAt(cueUrl(def.file, def.takes, take));
  const key = `${def.synth}#${String(take % SYNTH_TAKES)}`;
  const kept = synthBuffers.get(key);
  if (kept !== undefined) return kept;
  const made = toBuffer(
    context,
    renderSynth(def.synth, context.sampleRate, take),
    context.sampleRate,
  );
  synthBuffers.set(key, made);
  return made;
}

/**
 * Ask for every sound a list of moments will need, so each is in by its
 * moment: one a task, because those built in code take real time to render.
 * One wanted before its turn is made on the spot by `cueBuffer`.
 */
export function warmMoments(moments: readonly SoundMoment[]): void {
  const context = soundContext();
  if (context === null) return;
  const wanted = new Map<string, () => void>();
  for (const moment of moments) {
    if (moment.kind !== 'cue') continue;
    const key = `${moment.sound}#${String(moment.take)}`;
    if (!wanted.has(key)) wanted.set(key, () => void cueBuffer(context, moment.sound, moment.take));
  }
  taskEach([...wanted.values()]);
}

export interface CueShot {
  readonly take?: number;
  readonly gain?: number;
  readonly pan?: number;
  readonly delaySeconds?: number;
}

/** One cue from the table, now or shortly. False when it could not play yet. */
export function playCue(sound: CueSoundId, shot: CueShot = {}): boolean {
  const context = soundContext();
  if (context === null) return false;
  const buffer = cueBuffer(context, sound, shot.take ?? 0);
  if (buffer === null) return false;
  const def = CUE_SOUNDS[sound];
  return playBuffer(buffer, {
    bus: 'world',
    gain: def.gain * (shot.gain ?? 1),
    rate: 'file' in def ? (def.rate ?? 1) : 1,
    pan: shot.pan ?? 0,
    delaySeconds: shot.delaySeconds ?? 0,
  });
}

/* ------------------------------------------------------------ voices */

export interface SpokenLine {
  readonly who: CharacterId;
  readonly text: string;
  readonly tone: SpeechTone;
  readonly mood: VoiceMood;
  /** How long the bubble is up: the babble never runs past it. */
  readonly maxSeconds: number;
  readonly delaySeconds?: number;
  /** Whose mouth moves to it: the speaker's actor id, when it is not his character id. */
  readonly actorId?: string;
}

/** Moves a raccoon's mouth to one bubble's syllables. Silent (`lipFlap.ts`). */
export function speak(line: SpokenLine): void {
  startTalking(
    line.actorId ?? line.who,
    babbleEnvelope(line),
    nowSeconds() + (line.delaySeconds ?? 0),
    line.tone === 'shout',
  );
}

/** One moment of a scene's timeline, at a gain (how near it is) and a pan. */
export function playMoment(moment: SoundMoment, gain = 1, pan = 0, delaySeconds = 0): boolean {
  if (moment.kind === 'voice') {
    speak({ ...moment, delaySeconds });
    return false;
  }
  return cueMoment(moment, gain, pan, delaySeconds);
}

function cueMoment(moment: CueMoment, gain: number, pan: number, delay: number): boolean {
  return playCue(moment.sound, {
    take: moment.take,
    gain: moment.gain * gain,
    pan,
    delaySeconds: delay,
  });
}
