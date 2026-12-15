/**
 * Lip flap: a raccoon's mouth moves with his voice.
 *
 * A voice is turned into an envelope, how loud it is sixty times a second,
 * and a talking raccoon's `Motion.talk` reads that envelope at the moment
 * he has got to. Two sources:
 *
 * - the game's babble (`audio/synth/voice.ts`), rendered quietly at a low
 *   rate just for its shape, so the mouth moves the same whether or not the
 *   sound is on (a frame capture has no sound at all);
 * - a film's voice takes, whose envelopes `pnpm voiceover lips` writes to
 *   `/assets/voiceover/lips.json`, fetched only by a film.
 *
 * Who is talking is kept here by actor id, against the page's clock.
 */

import { VOICES, type CharacterId, type SpeechTone, type VoiceMood } from '@roomate/content';
import { renderVoice } from '../../audio/synth/voice.ts';

/** Levels a second in an envelope. */
export const LIP_RATE = 60;

/** How loud a voice is, `LIP_RATE` times a second, 0 to 1. */
export interface VoiceEnvelope {
  readonly levels: Float32Array;
}

/** Shape-only render rate for the babble: syllables, not timbre. */
const SHAPE_RATE = 8000;
/** Below this share of the loudest, the mouth is shut: breath and room are not words. */
const GATE = 0.12;

/** The envelope of some samples: windowed loudness, scaled to the loudest, gated. */
export function envelopeOf(samples: Float32Array, sampleRate: number): VoiceEnvelope {
  const hop = sampleRate / LIP_RATE;
  const frames = Math.max(0, Math.floor(samples.length / hop));
  const levels = new Float32Array(frames);
  let loudest = 0;
  for (let f = 0; f < frames; f += 1) {
    const from = Math.floor(f * hop);
    const to = Math.min(samples.length, Math.floor((f + 1) * hop));
    let sum = 0;
    for (let i = from; i < to; i += 1) sum += (samples[i] ?? 0) ** 2;
    const rms = Math.sqrt(sum / Math.max(1, to - from));
    levels[f] = rms;
    loudest = Math.max(loudest, rms);
  }
  if (loudest <= 0) return { levels };
  for (let f = 0; f < frames; f += 1) {
    const share = (levels[f] ?? 0) / loudest;
    levels[f] = share < GATE ? 0 : Math.min(1, (share - GATE) / (1 - GATE));
  }
  return { levels };
}

/** The level `seconds` into an envelope: 0 before it starts and after it ends. */
export function levelAt(envelope: VoiceEnvelope, seconds: number): number {
  if (seconds < 0) return 0;
  const at = seconds * LIP_RATE;
  const i = Math.floor(at);
  const a = envelope.levels[i];
  if (a === undefined) return 0;
  const b = envelope.levels[i + 1] ?? 0;
  return a + (b - a) * (at - i);
}

export interface BabbleLine {
  readonly who: CharacterId;
  readonly text: string;
  readonly tone: SpeechTone;
  readonly mood: VoiceMood;
  readonly maxSeconds: number;
}

const babbleShapes = new Map<string, VoiceEnvelope>();
/** Shapes kept; the oldest is dropped past this. */
const SHAPE_CACHE = 32;

/** The mouth's shape for a line of babble: the same syllables the voice plays. */
export function babbleEnvelope(line: BabbleLine): VoiceEnvelope {
  const key = `${line.who}|${line.tone}|${line.mood}|${line.maxSeconds.toFixed(2)}|${line.text}`;
  const kept = babbleShapes.get(key);
  if (kept !== undefined) return kept;
  const samples = renderVoice(
    {
      text: line.text,
      tone: line.tone,
      voice: VOICES[line.who],
      mood: line.mood,
      maxSeconds: line.maxSeconds,
      speaker: line.who,
    },
    SHAPE_RATE,
  );
  const made = envelopeOf(samples, SHAPE_RATE);
  babbleShapes.set(key, made);
  if (babbleShapes.size > SHAPE_CACHE) {
    const oldest = babbleShapes.keys().next();
    if (oldest.done !== true) babbleShapes.delete(oldest.value);
  }
  return made;
}

/* ------------------------------------------------------------ who is talking */

interface Talking {
  readonly from: number;
  readonly envelope: VoiceEnvelope;
  /** A shout: the people listening jump at it. */
  readonly loud: boolean;
}

const talking = new Map<string, Talking>();

/** The page's clock, seconds. */
export function nowSeconds(): number {
  return performance.now() / 1000;
}

/** This actor starts saying something at `from` (page seconds), shaped by `envelope`. */
export function startTalking(
  actorId: string,
  envelope: VoiceEnvelope,
  from = nowSeconds(),
  loud = false,
): void {
  talking.set(actorId, { from, envelope, loud });
}

/** The line this actor is saying, if any: when it began and whether it is a shout. */
export function lineOf(actorId: string): { readonly from: number; readonly loud: boolean } | null {
  const line = talking.get(actorId);
  return line === undefined ? null : { from: line.from, loud: line.loud };
}

/** How loud this actor's voice is at `at` (page seconds), 0 when he is not talking. */
export function talkLevel(actorId: string, at = nowSeconds()): number {
  const line = talking.get(actorId);
  if (line === undefined) return 0;
  const into = at - line.from;
  if (into * LIP_RATE > line.envelope.levels.length + 1) {
    talking.delete(actorId);
    return 0;
  }
  return levelAt(line.envelope, into);
}

/** Who is talking now, loudest first: whom a listener should look at. */
export function talkers(at = nowSeconds()): readonly string[] {
  const out: { id: string; from: number }[] = [];
  for (const [id, line] of talking) {
    const into = at - line.from;
    if (into >= 0 && into * LIP_RATE <= line.envelope.levels.length)
      out.push({ id, from: line.from });
  }
  return out.sort((a, b) => b.from - a.from).map((one) => one.id);
}

/* ------------------------------------------------------------ voice takes */

/** Where the voice takes' envelopes are: written by `pnpm voiceover:lips`. */
const LIPS_URL = '/assets/voiceover/lips.json';

/** Every voice take's envelope by line id, for a film: fetched once, on first ask. */
let takeLips: Promise<ReadonlyMap<string, VoiceEnvelope>> | null = null;

export function voiceTakeLips(): Promise<ReadonlyMap<string, VoiceEnvelope>> {
  takeLips ??= fetch(LIPS_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`lips: ${String(response.status)}`);
      return response.json() as Promise<{ readonly takes: Readonly<Record<string, string>> }>;
    })
    .then((file) => {
      const out = new Map<string, VoiceEnvelope>();
      for (const [id, packed] of Object.entries(file.takes)) {
        const bytes = Uint8Array.from(atob(packed), (char) => char.charCodeAt(0));
        out.set(id, { levels: Float32Array.from(bytes, (byte) => byte / 255) });
      }
      return out;
    })
    .catch((error: unknown) => {
      takeLips = null;
      throw error;
    });
  return takeLips;
}
