/**
 * Raccoon babble: a line of made-up syllables in one raccoon's voice. No
 * real words. A glottal buzz is shaped by three moving formants (the
 * vowels), with puffs and hisses for the consonants, on a pitch line that
 * wanders inside his range and bends with his mood: up at a question or a
 * surprise, down when he is guilty, harder and higher when he is angry.
 *
 * The same line from the same raccoon always sounds the same: the text is
 * the seed. Its length follows the text and never outruns the bubble.
 */

import { VOICE_LIMITS, VOICE_TONE, type VoiceMood } from '@roomate/content';
import { Biquad, edges, saw } from './dsp.ts';
import { chanceOf, syllablesOf, type Formants, type Onset, type VoiceLine } from './syllables.ts';

const GLIDE: Readonly<Partial<Record<Onset, Formants>>> = {
  l: [360, 1300, 2700],
  w: [300, 700, 2200],
  y: [280, 2200, 2900],
  m: [260, 1000, 2400],
  n: [260, 1700, 2500],
};
const BURST_HZ: Readonly<Partial<Record<Onset, number>>> = {
  b: 900,
  p: 900,
  d: 3000,
  t: 3200,
  g: 1800,
  k: 2000,
};

/** The mood's bend on the pitch, semitones, at a point `u` through the line. */
function contour(mood: VoiceMood, u: number): number {
  const c = VOICE_LIMITS.contourSemitones;
  if (mood === 'rising') return u > 0.6 ? c * ((u - 0.6) / 0.4) ** 1.5 : 0;
  if (mood === 'falling') return u > 0.45 ? -c * ((u - 0.45) / 0.55) : 0;
  if (mood === 'angry') return 2 + Math.sin(u * 9) * 0.8;
  return -1.5 * u;
}

/** A thought: a hum with the mouth shut, rising or falling with the mood. */
function hum(line: VoiceLine, rate: number, rand: () => number): Float32Array {
  const seconds = Math.min(0.85, Math.max(0.35, line.maxSeconds - VOICE_LIMITS.tailS));
  const out = new Float32Array(Math.round(seconds * rate));
  const nose = new Biquad('lowpass', rate, 520, 1.3);
  const ring = new Biquad('bandpass', rate, 250, 2.2);
  const base = line.voice.pitchHz * 2 ** ((VOICE_TONE.think.pitch + (rand() - 0.5)) / 12);
  let phase = 0;
  for (let i = 0; i < out.length; i += 1) {
    const u = i / out.length;
    const hz = base * 2 ** (contour(line.mood, u) / 12 + 0.04 * Math.sin(Math.PI * u));
    const step = hz / rate;
    phase = (phase + step) % 1;
    const v = saw(phase, step);
    const env = Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.3);
    out[i] = (nose.step(v) + ring.step(v) * 0.7) * env;
  }
  return out;
}

/** One line of babble, as samples. Its level is fixed here, so every voice sits the same. */
export function renderVoice(line: VoiceLine, rate: number): Float32Array {
  const rand = chanceOf(line);
  const tone = VOICE_TONE[line.tone];
  const raw = line.tone === 'think' ? hum(line, rate, rand) : babble(line, rate, rand);
  /* To a fixed loudness, then the tone's: a shout is louder, a whisper softer. */
  let sum = 0;
  for (const s of raw) sum += s * s;
  const rms = Math.sqrt(sum / Math.max(1, raw.length));
  const angry = line.mood === 'angry' ? 1.25 : 1;
  const k = rms > 1e-9 ? (0.16 / rms) * tone.gain * angry : 0;
  for (let i = 0; i < raw.length; i += 1) raw[i] = Math.tanh((raw[i] ?? 0) * k * 1.4) / 1.4;
  return edges(raw, rate, 6);
}

function babble(line: VoiceLine, rate: number, rand: () => number): Float32Array {
  const voice = line.voice;
  const tone = VOICE_TONE[line.tone];
  const syllables = syllablesOf(line, rand);
  const seconds = syllables.reduce((sum, s) => sum + s.seconds + s.pause, 0) + 0.08;
  const out = new Float32Array(Math.round(seconds * rate));
  const bright = voice.bright * (line.mood === 'angry' ? 1.06 : 1);
  const bands = [
    new Biquad('bandpass', rate, 700, 6),
    new Biquad('bandpass', rate, 1200, 9),
    new Biquad('bandpass', rate, 2500, 12),
  ];
  const body = new Biquad('lowpass', rate, 900);
  const hiss = new Biquad('bandpass', rate, 5500, 2);
  const burst = new Biquad('bandpass', rate, 2000, 1.5);
  const breath = Math.min(1, voice.breath + tone.breath);
  const punch = Math.min(1, voice.punch + (line.mood === 'angry' ? 0.3 : 0));
  const base = voice.pitchHz * 2 ** (tone.pitch / 12);
  const total = syllables.length;
  let phase = 0;
  let hz = base;
  const formants: [number, number, number] = [700, 1200, 2500];
  let at = 0;
  syllables.forEach((syl, index) => {
    const length = Math.round(syl.seconds * rate);
    const onsetS = Math.min(syl.seconds * 0.45, (1 - voice.drawl) * 0.4 * syl.seconds + 0.02);
    const closure = BURST_HZ[syl.onset] === undefined ? 0 : 0.018;
    const from = GLIDE[syl.onset];
    if (BURST_HZ[syl.onset] !== undefined) burst.tune(BURST_HZ[syl.onset] ?? 2000, 1.5);
    const attack = 0.004 + (1 - punch) * 0.03;
    for (let k = 0; k < length && at + k < out.length; k += 1) {
      const t = k / rate;
      const u = (index + k / length) / total;
      /* The pitch glides to its target: never a step. */
      const target = base * 2 ** ((syl.pitch + contour(line.mood, u)) / 12);
      hz += (target - hz) * 0.0025;
      const vibrato = 1 + 0.006 * Math.sin((2 * Math.PI * 5.2 * (at + k)) / rate);
      const step = (hz * vibrato) / rate;
      phase = (phase + step) % 1;
      /* Where the mouth is: the onset's shape, gliding into the vowel. */
      const into = Math.min(1, Math.max(0, (t - closure) / Math.max(0.01, onsetS)));
      const want: Formants =
        from === undefined
          ? syl.vowel
          : [
              from[0] + (syl.vowel[0] - from[0]) * into,
              from[1] + (syl.vowel[1] - from[1]) * into,
              from[2] + (syl.vowel[2] - from[2]) * into,
            ];
      if (k % 48 === 0) {
        for (let f = 0; f < 3; f += 1) {
          formants[f] = (formants[f] ?? 0) + ((want[f] ?? 0) * bright - (formants[f] ?? 0)) * 0.35;
          bands[f]?.tune(formants[f] ?? 1000, [6, 9, 12][f] ?? 8);
        }
      }
      /* How open: shut for a plosive, half for a nasal, then the vowel and its fall. */
      const nasal = syl.onset === 'm' || syl.onset === 'n';
      let open = t < closure ? 0.04 : Math.min(1, (t - closure) / attack);
      if (nasal && t < onsetS) open *= 0.5;
      const release = Math.max(0, (t - syl.seconds * 0.72) / (syl.seconds * 0.28));
      open *= 1 - 0.85 * Math.min(1, release);
      const source = saw(phase, step) * (1 - breath * 0.5) + (rand() * 2 - 1) * breath * 0.6;
      let v =
        ((bands[0]?.step(source) ?? 0) +
          (bands[1]?.step(source) ?? 0) * 0.7 +
          (bands[2]?.step(source) ?? 0) * 0.35) *
          2.2 +
        body.step(source) * (0.25 + voice.nasal * (nasal ? 0.8 : 0.3));
      v *= open * syl.stress;
      if (BURST_HZ[syl.onset] !== undefined && t >= closure && t < closure + 0.014) {
        v += burst.step(rand() * 2 - 1) * (0.6 + punch * 0.8) * (1 - (t - closure) / 0.014);
      }
      if (syl.onset === 's' && t < 0.06)
        v += hiss.step(rand() * 2 - 1) * 0.5 * Math.sin((Math.PI * t) / 0.06);
      if (syl.onset === 'h' && t < 0.045) v += (rand() * 2 - 1) * 0.12;
      out[at + k] = v;
    }
    at += length + Math.round(syl.pause * rate);
  });
  return out;
}
