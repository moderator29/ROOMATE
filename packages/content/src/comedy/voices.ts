/**
 * How each raccoon sounds when he talks: a babble of made-up syllables, no
 * real words, built in code (`apps/client/src/audio/synth/voice.ts`). Every
 * raccoon has his own pitch, timbre and pace, so you can tell who is
 * talking with your eyes shut.
 *
 * - `pitchHz`: the voice's middle; `range`: how far it wanders, semitones.
 * - `pace`: syllables a second; `drawl`: how much of a syllable is vowel.
 * - `bright`: formants moved up (above 1) or down: a small or a big head.
 * - `breath`: air in the voice, 0 to 1. `punch`: how hard a syllable starts.
 * - `nasal`: a hum through the nose, 0 to 1.
 */

import type { CharacterId } from '../characters.js';
import type { SpeechTone } from '../speech.js';

export interface VoiceDef {
  readonly pitchHz: number;
  readonly range: number;
  readonly pace: number;
  readonly drawl: number;
  readonly bright: number;
  readonly breath: number;
  readonly punch: number;
  readonly nasal: number;
}

export const VOICES: Readonly<Record<CharacterId, VoiceDef>> = {
  /** Deep, short and punchy: every line a rep. */
  gymbro: {
    pitchHz: 98,
    range: 3,
    pace: 6.2,
    drawl: 0.45,
    bright: 0.82,
    breath: 0.12,
    punch: 1,
    nasal: 0.05,
  },
  /** Lazy, drawling, in no hurry to finish. */
  freeloader: {
    pitchHz: 150,
    range: 5,
    pace: 3.6,
    drawl: 0.85,
    bright: 0.97,
    breath: 0.3,
    punch: 0.3,
    nasal: 0.35,
  },
  /** Clipped and tired: the one who reads the meter. */
  billpayer: {
    pitchHz: 128,
    range: 2,
    pace: 5.6,
    drawl: 0.4,
    bright: 0.95,
    breath: 0.22,
    punch: 0.65,
    nasal: 0.1,
  },
  /** Grand and slow: he has never been interrupted. */
  boss: {
    pitchHz: 112,
    range: 4,
    pace: 4.4,
    drawl: 0.6,
    bright: 0.88,
    breath: 0.1,
    punch: 0.7,
    nasal: 0.15,
  },
  /** Brisk and certain. */
  bosslady: {
    pitchHz: 215,
    range: 4,
    pace: 5.8,
    drawl: 0.45,
    bright: 1.12,
    breath: 0.12,
    punch: 0.8,
    nasal: 0.1,
  },
  /** Fast, up and down like the chart. */
  cryptodegen: {
    pitchHz: 165,
    range: 7,
    pace: 7,
    drawl: 0.35,
    bright: 1.02,
    breath: 0.15,
    punch: 0.6,
    nasal: 0.3,
  },
  /** Soft and low, as if everybody else is asleep. */
  nightowl: {
    pitchHz: 175,
    range: 3,
    pace: 4.2,
    drawl: 0.7,
    bright: 1.05,
    breath: 0.45,
    punch: 0.25,
    nasal: 0.2,
  },
  /** Slow, dry, a cough in it. */
  landlord: {
    pitchHz: 104,
    range: 2,
    pace: 3.9,
    drawl: 0.55,
    bright: 0.86,
    breath: 0.35,
    punch: 0.5,
    nasal: 0.25,
  },
  /** Quick: he has another drop. */
  rider: {
    pitchHz: 160,
    range: 4,
    pace: 7.2,
    drawl: 0.35,
    bright: 1.02,
    breath: 0.2,
    punch: 0.65,
    nasal: 0.1,
  },
  shopkeeper: {
    pitchHz: 140,
    range: 5,
    pace: 5.2,
    drawl: 0.55,
    bright: 0.96,
    breath: 0.15,
    punch: 0.5,
    nasal: 0.2,
  },
  /** Loud and warm. */
  cook: {
    pitchHz: 118,
    range: 6,
    pace: 5.4,
    drawl: 0.55,
    bright: 0.9,
    breath: 0.15,
    punch: 0.85,
    nasal: 0.1,
  },
  server: {
    pitchHz: 205,
    range: 5,
    pace: 5.6,
    drawl: 0.5,
    bright: 1.1,
    breath: 0.15,
    punch: 0.55,
    nasal: 0.1,
  },
  caretaker: {
    pitchHz: 108,
    range: 2,
    pace: 3.8,
    drawl: 0.6,
    bright: 0.88,
    breath: 0.3,
    punch: 0.4,
    nasal: 0.3,
  },
  meterreader: {
    pitchHz: 135,
    range: 5,
    pace: 6.4,
    drawl: 0.45,
    bright: 0.98,
    breath: 0.15,
    punch: 0.55,
    nasal: 0.35,
  },
  /** Kind and tired. */
  nurse: {
    pitchHz: 195,
    range: 3,
    pace: 4.6,
    drawl: 0.6,
    bright: 1.08,
    breath: 0.35,
    punch: 0.35,
    nasal: 0.1,
  },
  student: {
    pitchHz: 170,
    range: 6,
    pace: 6,
    drawl: 0.5,
    bright: 1.04,
    breath: 0.2,
    punch: 0.5,
    nasal: 0.2,
  },
  /** Bright and up at the end of everything. */
  influencer: {
    pitchHz: 230,
    range: 8,
    pace: 6.2,
    drawl: 0.5,
    bright: 1.16,
    breath: 0.2,
    punch: 0.6,
    nasal: 0.25,
  },
  /** Sing-song. */
  musician: {
    pitchHz: 145,
    range: 9,
    pace: 4.8,
    drawl: 0.75,
    bright: 1,
    breath: 0.25,
    punch: 0.4,
    nasal: 0.15,
  },
  techbro: {
    pitchHz: 132,
    range: 4,
    pace: 6.8,
    drawl: 0.4,
    bright: 0.98,
    breath: 0.12,
    punch: 0.6,
    nasal: 0.3,
  },
  /** Measured and nasal. */
  banker: {
    pitchHz: 118,
    range: 2,
    pace: 4.6,
    drawl: 0.5,
    bright: 0.92,
    breath: 0.1,
    punch: 0.55,
    nasal: 0.45,
  },
};

/** How a line's tone changes the voice. A thought is a soft hum, not a babble. */
export const VOICE_TONE: Readonly<
  Record<
    SpeechTone,
    {
      readonly gain: number;
      /** Semitones up. */
      readonly pitch: number;
      /** Times the pace. */
      readonly pace: number;
      readonly breath: number;
    }
  >
> = {
  say: { gain: 1, pitch: 0, pace: 1, breath: 0 },
  shout: { gain: 1.55, pitch: 3, pace: 1.12, breath: 0 },
  whisper: { gain: 0.45, pitch: -1, pace: 0.95, breath: 0.6 },
  think: { gain: 0.5, pitch: -2, pace: 0.8, breath: 0.2 },
};

/** The feeling under a line, from the face he says it with. */
export type VoiceMood = 'neutral' | 'rising' | 'falling' | 'angry';

export const VOICE_LIMITS = {
  /** Letters of text per syllable of babble. */
  lettersPerSyllable: 2.6,
  minSyllables: 2,
  /** A line's babble never runs past its bubble, less this, seconds. */
  tailS: 0.25,
  /** Semitones a question or a surprise climbs at the end, and guilt falls. */
  contourSemitones: 5,
} as const;
