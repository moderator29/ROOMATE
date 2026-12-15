/**
 * Plays the comedy's sound in the game: the cues from the one cue table
 * (`CUE_SOUNDS` in `packages/content`) and the raccoons' babble, through the
 * sound engine's world and voice buses.
 *
 * Nothing here is fetched at first load. A cue from the game's library is
 * asked for through the engine's buffer bank the first time a scene warms
 * it, and plays from then on; a cue built in code (`audio/synth/fx.ts`) and
 * every voice line (`audio/synth/voice.ts`) are rendered here, once, and
 * kept. While the context is locked (before the first tap, or in a frame
 * capture) every call is a quiet no-op.
 *
 * Only the scene makes these sounds. No control calls this module.
 */

import {
  CUE_SOUNDS,
  VOICES,
  type CharacterId,
  type CueSoundId,
  type SpeechTone,
  type VoiceMood,
} from '@roomate/content';
import { bufferAt, duckForVoice, playBuffer, soundContext } from '../../audio/engine/engine.ts';
import { SYNTH_TAKES, renderSynth } from '../../audio/synth/fx.ts';
import { renderVoice } from '../../audio/synth/voice.ts';
import { babbleEnvelope, nowSeconds, startTalking } from '../../scene/face/lipFlap.ts';
import type { CueMoment, SoundMoment, VoiceMoment } from './timeline.ts';

const AUDIO_BASE = '/assets/audio';

/** Babble lives under 8 kHz, so it is rendered at half rate: half the work on a phone. */
const VOICE_RATE = 24000;

/** Lines kept rendered; the oldest is dropped past this. */
const VOICE_CACHE = 24;

/** The voice bus level a line is placed at, as the films place it. */
const VOICE_GAIN = 0.9;

const synthBuffers = new Map<string, AudioBuffer>();
const voiceBuffers = new Map<string, AudioBuffer>();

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

/** Ask for every library file a list of moments will need, so each is in by its moment. */
export function warmMoments(moments: readonly SoundMoment[]): void {
  const context = soundContext();
  if (context === null) return;
  const asked = new Set<string>();
  for (const moment of moments) {
    if (moment.kind !== 'cue') continue;
    const key = `${moment.sound}#${String(moment.take)}`;
    if (asked.has(key)) continue;
    asked.add(key);
    cueBuffer(context, moment.sound, moment.take);
  }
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

let speaking = 0;

/** Holds the music and the beds down for as long as anybody is talking. */
function holdDuck(seconds: number): void {
  speaking += 1;
  if (speaking === 1) duckForVoice(true);
  window.setTimeout(() => {
    speaking = Math.max(0, speaking - 1);
    if (speaking === 0) duckForVoice(false);
  }, seconds * 1000);
}

export interface SpokenLine {
  readonly who: CharacterId;
  readonly text: string;
  readonly tone: SpeechTone;
  readonly mood: VoiceMood;
  /** How long the bubble is up: the babble never runs past it. */
  readonly maxSeconds: number;
  readonly gain?: number;
  readonly pan?: number;
  readonly delaySeconds?: number;
  /** Whose mouth moves to it: the speaker's actor id, when it is not his character id. */
  readonly actorId?: string;
}

/**
 * A raccoon's babble for one bubble, in his own voice. False when sound is
 * off. His mouth moves to it either way (`lipFlap.ts`).
 */
export function speak(line: SpokenLine): boolean {
  startTalking(
    line.actorId ?? line.who,
    babbleEnvelope(line),
    nowSeconds() + (line.delaySeconds ?? 0),
    line.tone === 'shout',
  );
  const context = soundContext();
  if (context === null) return false;
  const key = `${line.who}|${line.tone}|${line.mood}|${line.maxSeconds.toFixed(2)}|${line.text}`;
  let buffer = voiceBuffers.get(key);
  if (buffer === undefined) {
    const samples = renderVoice(
      {
        text: line.text,
        tone: line.tone,
        voice: VOICES[line.who],
        mood: line.mood,
        maxSeconds: line.maxSeconds,
        speaker: line.who,
      },
      VOICE_RATE,
    );
    if (samples.length === 0) return false;
    buffer = toBuffer(context, samples, VOICE_RATE);
    voiceBuffers.set(key, buffer);
    if (voiceBuffers.size > VOICE_CACHE) {
      const oldest = voiceBuffers.keys().next();
      if (oldest.done !== true) voiceBuffers.delete(oldest.value);
    }
  }
  const played = playBuffer(buffer, {
    bus: 'voice',
    gain: VOICE_GAIN * (line.gain ?? 1),
    pan: line.pan ?? 0,
    delaySeconds: line.delaySeconds ?? 0,
  });
  if (played) holdDuck((line.delaySeconds ?? 0) + buffer.duration);
  return played;
}

/** One moment of a scene's timeline, at a gain (how near it is) and a pan. */
export function playMoment(moment: SoundMoment, gain = 1, pan = 0, delaySeconds = 0): boolean {
  if (moment.kind === 'voice') return speakMoment(moment, gain, pan, delaySeconds);
  return cueMoment(moment, gain, pan, delaySeconds);
}

function speakMoment(moment: VoiceMoment, gain: number, pan: number, delay: number): boolean {
  return speak({ ...moment, gain, pan, delaySeconds: delay });
}

function cueMoment(moment: CueMoment, gain: number, pan: number, delay: number): boolean {
  return playCue(moment.sound, {
    take: moment.take,
    gain: moment.gain * gain,
    pan,
    delaySeconds: delay,
  });
}
