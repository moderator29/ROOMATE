/**
 * The syllables a raccoon's line is made of: how many, how long, what each
 * one starts with and where the pauses are. No sound in it. The game moves a
 * mouth by them (`scene/face/lipFlap.ts`), and a film's babble is built on
 * the same ones (`voice.ts`).
 *
 * The same line from the same raccoon is always the same: the text is the
 * seed. Its length follows the text and never outruns the bubble.
 */

import {
  VOICE_LIMITS,
  VOICE_TONE,
  type SpeechTone,
  type VoiceDef,
  type VoiceMood,
} from '@roomate/content';
import { seedOf, seeded } from './dsp.ts';

export interface VoiceLine {
  readonly text: string;
  readonly tone: SpeechTone;
  readonly voice: VoiceDef;
  readonly mood: VoiceMood;
  /** The longest it may run, seconds: the bubble's time. */
  readonly maxSeconds: number;
  /** Who says it, so two raccoons saying the same words differ. */
  readonly speaker: string;
}

export type Formants = readonly [number, number, number];

const VOWELS: Readonly<Record<string, Formants>> = {
  a: [780, 1250, 2500],
  e: [520, 1800, 2550],
  i: [330, 2150, 2900],
  o: [520, 900, 2450],
  u: [360, 820, 2300],
};
const VOWEL_KEYS = ['a', 'a', 'o', 'e', 'i', 'u', 'a', 'o'] as const;

export type Onset =
  'b' | 'd' | 'g' | 'p' | 't' | 'k' | 'm' | 'n' | 'l' | 'w' | 'y' | 's' | 'h' | '';
const ONSETS: readonly Onset[] = [
  'b',
  'd',
  'g',
  'm',
  'n',
  'l',
  'w',
  'y',
  'h',
  't',
  'k',
  'p',
  's',
  '',
  'b',
  'm',
  'n',
  'l',
  'd',
  '',
];

export interface Syllable {
  readonly onset: Onset;
  readonly vowel: Formants;
  readonly seconds: number;
  /** Semitones off the voice's middle. */
  readonly pitch: number;
  /** Quiet after it, seconds: a comma, a full stop. */
  readonly pause: number;
  readonly stress: number;
}

/** Everything about a line that is left to chance, always the same for the same line. */
export function chanceOf(line: VoiceLine): () => number {
  return seeded(seedOf(`${line.speaker}|${line.tone}|${line.text}`));
}

/** The syllables of a line: how many from the text, what each one is from the seed. */
export function syllablesOf(line: VoiceLine, rand: () => number): Syllable[] {
  const words = line.text.split(/\s+/).filter((w) => w.length > 0);
  const tone = VOICE_TONE[line.tone];
  const pace = line.voice.pace * tone.pace * (line.mood === 'angry' ? 1.08 : 1);
  const out: Syllable[] = [];
  for (const word of words) {
    const letters = word.replace(/[^\p{L}\p{N}]/gu, '').length;
    const count = Math.max(1, Math.round(letters / VOICE_LIMITS.lettersPerSyllable));
    const end = word.slice(-1);
    for (let k = 0; k < count; k += 1) {
      const last = k === count - 1;
      const vowel = VOWELS[VOWEL_KEYS[Math.floor(rand() * VOWEL_KEYS.length)] ?? 'a'] ?? [
        780, 1250, 2500,
      ];
      out.push({
        onset: ONSETS[Math.floor(rand() * ONSETS.length)] ?? '',
        vowel,
        seconds: (0.78 + rand() * 0.5) / pace,
        pitch: (rand() - 0.5) * line.voice.range,
        pause: last ? (end === ',' ? 0.12 : '.!?'.includes(end) ? 0.2 : 0.02) : 0,
        stress: k === 0 ? 1 : 0.8 + rand() * 0.15,
      });
    }
  }
  while (out.length < VOICE_LIMITS.minSyllables) {
    out.push({
      onset: 'm',
      vowel: VOWELS['a'] ?? [780, 1250, 2500],
      seconds: 1 / pace,
      pitch: 0,
      pause: 0,
      stress: 0.9,
    });
  }
  /* Never past the bubble: first say it faster, then say less. */
  const room = Math.max(0.3, line.maxSeconds - VOICE_LIMITS.tailS);
  const total = (list: readonly Syllable[]): number =>
    list.reduce((sum, s, i) => sum + s.seconds + (i === list.length - 1 ? 0 : s.pause), 0);
  const squeeze = Math.min(1, Math.max(1 / 1.35, room / total(out)));
  let fitted = out.map((s) => ({ ...s, seconds: s.seconds * squeeze, pause: s.pause * squeeze }));
  while (fitted.length > VOICE_LIMITS.minSyllables && total(fitted) > room)
    fitted = fitted.slice(0, -1);
  return fitted;
}
