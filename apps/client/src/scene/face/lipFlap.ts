/**
 * Lip flap: a raccoon's mouth moves with his voice.
 *
 * A line is turned into an envelope, how loud it is sixty times a second,
 * and a talking raccoon's `Motion.talk` reads that envelope at the moment
 * he has got to. Two sources:
 *
 * - the words in a bubble, as syllables (`audio/synth/syllables.ts`): a
 *   raccoon in the game is read, not heard, so no voice is made for him, only
 *   how far his mouth is open;
 * - a film's voice takes, whose envelopes `pnpm voiceover lips` writes to
 *   `/assets/voiceover/lips.json`, fetched only by a film.
 *
 * Who is talking is kept here by actor id, against the page's clock.
 */

import {
  VOICE_LIMITS,
  VOICES,
  type CharacterId,
  type SpeechTone,
  type VoiceMood,
} from '@roomate/content';
import { chanceOf, syllablesOf, type Onset, type VoiceLine } from '../../audio/synth/syllables.ts';

/** Levels a second in an envelope. */
export const LIP_RATE = 60;

/** How loud a voice is, `LIP_RATE` times a second, 0 to 1. */
export interface VoiceEnvelope {
  readonly levels: Float32Array;
}

/** Below this share of the loudest, the mouth is shut: breath and room are not words. */
const GATE = 0.12;

/** A letter the lips or the tongue stop first: the mouth is shut for this long before it opens. */
const STOPPED: ReadonlySet<Onset> = new Set<Onset>(['b', 'd', 'g', 'p', 't', 'k']);
const STOP_S = 0.018;
/** Hummed through a mouth half open. */
const HUMMED: ReadonlySet<Onset> = new Set<Onset>(['m', 'n']);
/** A syllable starts to close this far through it, and closes to this much. */
const CLOSES_FROM = 0.72;
const CLOSES_TO = 0.15;
/**
 * How far he opens on a vowel, by its first formant (`syllables.ts`): what the
 * voice he used to have was measured to do to his mouth, so it moves as it
 * did. And a mouth is never held dead still on one.
 */
const WIDEST = 0.86;
const WIDE_PER_HZ = 0.00034;
const LIVELY = 0.07;
const LIVELY_HZ = 13;

/** How far his mouth is open through a line, from its syllables alone. */
export function mouthOf(line: VoiceLine): VoiceEnvelope {
  if (line.tone === 'think') return hummed(line);
  const punch = Math.min(1, line.voice.punch + (line.mood === 'angry' ? 0.3 : 0));
  const attack = 0.004 + (1 - punch) * 0.03;
  const syllables = syllablesOf(line, chanceOf(line));
  const seconds = syllables.reduce((sum, one) => sum + one.seconds + one.pause, 0) + 0.08;
  const levels = new Float32Array(Math.floor(seconds * LIP_RATE));
  let from = 0;
  for (const { onset, vowel, seconds: long, pause, stress } of syllables) {
    const wide = WIDEST - (vowel[0] - 330) * WIDE_PER_HZ;
    const stop = STOPPED.has(onset) ? STOP_S : 0;
    const onsetS = Math.min(long * 0.45, (1 - line.voice.drawl) * 0.4 * long + 0.02);
    for (
      let f = Math.ceil(from * LIP_RATE);
      f < Math.min(levels.length, (from + long) * LIP_RATE);
      f += 1
    ) {
      /* The middle of the frame it stands for. */
      const t = f / LIP_RATE - from + 0.5 / LIP_RATE;
      const opens = t < stop ? 0.04 : Math.min(1, (t - stop) / attack);
      const hum = HUMMED.has(onset) && t < onsetS ? 0.5 : 1;
      const past = Math.min(1, Math.max(0, (t / long - CLOSES_FROM) / (1 - CLOSES_FROM)));
      const life = 1 + LIVELY * Math.sin(2 * Math.PI * LIVELY_HZ * (from + t));
      levels[f] = opens * hum * stress * wide * life * (1 - (1 - CLOSES_TO) * past);
    }
    from += long + pause;
  }
  return { levels: levels.map(gated) };
}

/** A thought: a hum with the mouth shut, in and out once. */
function hummed({ maxSeconds }: VoiceLine): VoiceEnvelope {
  const seconds = Math.min(0.85, Math.max(0.35, maxSeconds - VOICE_LIMITS.tailS));
  const levels = Float32Array.from({ length: Math.floor(seconds * LIP_RATE) }, (_, f) => {
    const u = (f + 0.5) / (seconds * LIP_RATE);
    return gated(Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.3));
  });
  return { levels };
}

const gated = (level: number): number =>
  level < GATE ? 0 : Math.min(1, (level - GATE) / (1 - GATE));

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

/** The mouth's shape for a line of babble: open on each syllable, shut between the words. */
export function babbleEnvelope(line: BabbleLine): VoiceEnvelope {
  const key = `${line.who}|${line.tone}|${line.mood}|${line.maxSeconds.toFixed(2)}|${line.text}`;
  const kept = babbleShapes.get(key);
  if (kept !== undefined) return kept;
  const made = mouthOf({
    text: line.text,
    tone: line.tone,
    voice: VOICES[line.who],
    mood: line.mood,
    maxSeconds: line.maxSeconds,
    speaker: line.who,
  });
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
