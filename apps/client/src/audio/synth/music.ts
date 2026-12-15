/**
 * The films' music, built in code: soft and slow, made to sit under voices.
 *
 * - `night`: a warm electric piano on a lazy four-chord loop, a soft bass
 *   and a few melody notes. 3am in the flat.
 * - `winter`: a music box picking out the chords over a slow string pad.
 *   Snow on the Row.
 *
 * Same seed, same music. Returned as a stereo pair, with its own small room.
 */

import { Biquad, decay, room, saw, seedOf, seeded } from './dsp.ts';

export type MusicKind = 'night' | 'winter';

const A4 = 440;
const midi = (n: number): number => A4 * 2 ** ((n - 69) / 12);

interface Score {
  readonly bpm: number;
  /** Each chord, as MIDI notes, for two bars. */
  readonly chords: readonly (readonly number[])[];
  readonly bass: readonly number[];
  /** Notes the melody may use. */
  readonly scale: readonly number[];
}

const SCORES: Readonly<Record<MusicKind, Score>> = {
  night: {
    bpm: 66,
    chords: [
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [50, 53, 57, 60],
      [48, 52, 55, 59],
    ],
    bass: [41, 40, 38, 36],
    scale: [72, 74, 76, 79, 81, 84],
  },
  winter: {
    bpm: 72,
    chords: [
      [57, 60, 64, 69],
      [53, 57, 60, 65],
      [48, 52, 55, 60],
      [55, 59, 62, 67],
    ],
    bass: [45, 41, 36, 43],
    scale: [76, 79, 81, 84, 86, 88],
  },
};

/** A Rhodes-like note: a bell at the attack melting into a warm sine. */
function piano(
  out: Float32Array,
  rate: number,
  hz: number,
  at: number,
  seconds: number,
  gain: number,
): void {
  const start = Math.floor(at * rate);
  const length = Math.floor(seconds * rate);
  for (let k = 0; k < length && start + k < out.length; k += 1) {
    const t = k / rate;
    const index = 1.6 * decay(t, 0.5);
    const mod = Math.sin(2 * Math.PI * hz * 2 * t) * index;
    const v =
      Math.sin(2 * Math.PI * hz * t + mod) +
      0.12 * Math.sin(2 * Math.PI * hz * 3 * t) * decay(t, 0.3);
    const env =
      Math.min(1, t / 0.006) * decay(t, seconds * 0.9) * Math.min(1, (seconds - t) / 0.08);
    const j = start + k;
    out[j] = (out[j] ?? 0) + v * env * gain;
  }
}

/** A music-box tine: bright, quick to fade, a faint inharmonic shimmer. */
function tine(out: Float32Array, rate: number, hz: number, at: number, gain: number): void {
  const start = Math.floor(at * rate);
  const length = Math.floor(1.6 * rate);
  for (let k = 0; k < length && start + k < out.length; k += 1) {
    const t = k / rate;
    const v =
      Math.sin(2 * Math.PI * hz * t) * decay(t, 1.4) +
      0.25 * Math.sin(2 * Math.PI * hz * 4.2 * t) * decay(t, 0.25) +
      0.1 * Math.sin(2 * Math.PI * hz * 6.8 * t) * decay(t, 0.12);
    const j = start + k;
    out[j] = (out[j] ?? 0) + v * Math.min(1, t / 0.002) * gain;
  }
}

/** A slow pad: two detuned saws per note through a dark filter. */
function pad(
  out: Float32Array,
  rate: number,
  notes: readonly number[],
  at: number,
  seconds: number,
  gain: number,
): void {
  const start = Math.floor(at * rate);
  const length = Math.floor(seconds * rate);
  const low = new Biquad('lowpass', rate, 900, 0.6);
  const phases = notes.flatMap(() => [0, 0.37]);
  for (let k = 0; k < length && start + k < out.length; k += 1) {
    const t = k / rate;
    let v = 0;
    notes.forEach((n, i) => {
      for (let d = 0; d < 2; d += 1) {
        const hz = midi(n) * (d === 0 ? 0.997 : 1.003);
        const step = hz / rate;
        const p = ((phases[i * 2 + d] ?? 0) + step) % 1;
        phases[i * 2 + d] = p;
        v += saw(p, step);
      }
    });
    const env = Math.min(1, t / 1.2) * Math.min(1, (seconds - t) / 1.2);
    const j = start + k;
    out[j] = (out[j] ?? 0) + low.step(v / notes.length) * env * gain;
  }
}

function bassNote(
  out: Float32Array,
  rate: number,
  hz: number,
  at: number,
  seconds: number,
  gain: number,
): void {
  const start = Math.floor(at * rate);
  const length = Math.floor(seconds * rate);
  for (let k = 0; k < length && start + k < out.length; k += 1) {
    const t = k / rate;
    const env = Math.min(1, t / 0.02) * decay(t, seconds * 1.2) * Math.min(1, (seconds - t) / 0.1);
    const j = start + k;
    out[j] =
      (out[j] ?? 0) +
      (Math.sin(2 * Math.PI * hz * t) + 0.2 * Math.sin(4 * Math.PI * hz * t)) * env * gain;
  }
}

/** The music, `seconds` long, as left and right. */
export function renderMusic(
  kind: MusicKind,
  seconds: number,
  rate: number,
): { readonly left: Float32Array; readonly right: Float32Array } {
  const score = SCORES[kind];
  const rand = seeded(seedOf(`music:${kind}`));
  const beat = 60 / score.bpm;
  const bar = beat * 4;
  const left = new Float32Array(Math.round(seconds * rate));
  const right = new Float32Array(left.length);
  const bars = Math.ceil(seconds / bar) + 1;
  for (let b = 0; b < bars; b += 1) {
    const chord = score.chords[Math.floor(b / 2) % score.chords.length] ?? [];
    const root = score.bass[Math.floor(b / 2) % score.bass.length] ?? 40;
    const t0 = b * bar;
    if (kind === 'night') {
      /* The chord on one, a softer echo of it on three. */
      chord.forEach((n, i) => {
        const into = i % 2 === 0 ? left : right;
        piano(into, rate, midi(n), t0 + i * 0.012, bar * 0.95, 0.16);
        piano(
          i % 2 === 0 ? right : left,
          rate,
          midi(n),
          t0 + beat * 2.5 + i * 0.01,
          beat * 1.4,
          0.06,
        );
      });
      bassNote(left, rate, midi(root), t0, bar * 0.9, 0.22);
      bassNote(right, rate, midi(root), t0, bar * 0.9, 0.22);
      /* A few melody notes, never busy. */
      for (let n = 0; n < 4; n += 1) {
        if (rand() < 0.45) {
          const note = score.scale[Math.floor(rand() * score.scale.length)] ?? 72;
          const when = t0 + n * beat + (rand() < 0.5 ? beat / 2 : 0);
          piano(n % 2 === 0 ? right : left, rate, midi(note), when, beat * 1.6, 0.09);
        }
      }
    } else {
      if (b % 2 === 0) {
        pad(left, rate, chord, t0, bar * 2.05, 0.11);
        pad(
          right,
          rate,
          chord.map((n) => n + 12),
          t0,
          bar * 2.05,
          0.05,
        );
        bassNote(left, rate, midi(root), t0, bar * 2, 0.12);
        bassNote(right, rate, midi(root), t0, bar * 2, 0.12);
      }
      /* The music box: the chord picked up and down in eighths. */
      const picks = [
        ...chord.map((n) => n + 12),
        ...chord
          .slice(1, -1)
          .reverse()
          .map((n) => n + 12),
      ];
      for (let e = 0; e < 8; e += 1) {
        if (e % 4 === 3 && rand() < 0.4) continue;
        const note = picks[e % picks.length] ?? 72;
        tine(e % 2 === 0 ? left : right, rate, midi(note), t0 + e * (beat / 2), 0.1);
      }
      if (rand() < 0.5) {
        const note = score.scale[Math.floor(rand() * score.scale.length)] ?? 84;
        tine(left, rate, midi(note), t0 + beat * 3, 0.07);
        tine(right, rate, midi(note), t0 + beat * 3, 0.07);
      }
    }
  }
  const space = { size: kind === 'night' ? 1 : 1.3, damp: 0.35, wet: 0.45 };
  const outL = room(left, rate, { ...space, seed: 1 });
  const outR = room(right, rate, { ...space, seed: 4 });
  /* In and out gently. */
  const fade = Math.floor(rate * 2.5);
  for (let i = 0; i < fade && i < outL.length; i += 1) {
    const k = i / fade;
    outL[i] = (outL[i] ?? 0) * k;
    outR[i] = (outR[i] ?? 0) * k;
    const j = outL.length - 1 - i;
    outL[j] = (outL[j] ?? 0) * k;
    outR[j] = (outR[j] ?? 0) * k;
  }
  let peak = 0;
  for (let i = 0; i < outL.length; i += 1)
    peak = Math.max(peak, Math.abs(outL[i] ?? 0), Math.abs(outR[i] ?? 0));
  const k = peak > 0 ? 0.8 / peak : 1;
  for (let i = 0; i < outL.length; i += 1) {
    outL[i] = (outL[i] ?? 0) * k;
    outR[i] = (outR[i] ?? 0) * k;
  }
  return { left: outL, right: outR };
}
