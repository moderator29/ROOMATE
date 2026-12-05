/**
 * The ROOMATE sound set, synthesised.
 *
 * No usable CC0 file could be fetched in this environment (kenney.nl serves
 * its packs behind a session-signed link), so every sound here is generated
 * from first principles and belongs to ROOMATE: short, matte, and in keeping
 * with a cartoon flat. Run with `pnpm audio:sounds`; ffmpeg encodes the WAVs
 * to mono MP3, which plays everywhere including Safari on iPhone.
 *
 * Deterministic: the noise uses a seeded generator, so a rerun produces the
 * same files and the repository does not churn.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../apps/client/public/assets/audio');
const TEMP = join(HERE, '.wav');
const RATE = 22_050;

/** A tiny deterministic noise source, so a rerun is byte-identical. */
function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

type Shape = (t: number, random: () => number) => number;

function render(seconds: number, shape: Shape, seed: number): Float32Array {
  const random = makeRandom(seed);
  const samples = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = shape(i / RATE, random);
  }
  return samples;
}

/** Fade the first and last few milliseconds, so nothing clicks. */
function deClick(samples: Float32Array, ms = 4): Float32Array {
  const n = Math.min(Math.round((ms / 1000) * RATE), Math.floor(samples.length / 2));
  for (let i = 0; i < n; i += 1) {
    const k = i / n;
    samples[i] = (samples[i] ?? 0) * k;
    samples[samples.length - 1 - i] = (samples[samples.length - 1 - i] ?? 0) * k;
  }
  return samples;
}

function normalise(samples: Float32Array, peak = 0.82): Float32Array {
  let max = 0;
  for (const value of samples) max = Math.max(max, Math.abs(value));
  if (max === 0) return samples;
  const gain = peak / max;
  for (let i = 0; i < samples.length; i += 1) samples[i] = (samples[i] ?? 0) * gain;
  return samples;
}

function toWav(samples: Float32Array): Buffer {
  const body = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    body.writeInt16LE(Math.round(clamped * 32_767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + body.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(body.length, 40);
  return Buffer.concat([header, body]);
}

const decay = (t: number, rate: number): number => Math.exp(-t * rate);
const sine = (t: number, hz: number): number => Math.sin(2 * Math.PI * hz * t);

interface Recipe {
  readonly id: string;
  readonly seconds: number;
  readonly seed: number;
  readonly bitrate: string;
  readonly shape: Shape;
}

const RECIPES: readonly Recipe[] = [
  {
    id: 'tap',
    seconds: 0.09,
    seed: 11,
    bitrate: '64k',
    shape: (t, random) =>
      (sine(t, 1180) * 0.7 + (random() * 2 - 1) * 0.3) * decay(t, 55) * (t < 0.002 ? t / 0.002 : 1),
  },
  {
    id: 'success',
    seconds: 0.5,
    seed: 22,
    bitrate: '72k',
    shape: (t) => {
      const first = sine(t, 660) * decay(t, 7) * (t < 0.26 ? 1 : 0);
      const second = t > 0.12 ? sine(t - 0.12, 990) * decay(t - 0.12, 6) : 0;
      return (first + second) * 0.5;
    },
  },
  {
    id: 'error',
    seconds: 0.32,
    seed: 33,
    bitrate: '64k',
    shape: (t, random) => {
      const pitch = 165 - t * 190;
      return (sine(t, Math.max(60, pitch)) * 0.8 + (random() * 2 - 1) * 0.12) * decay(t, 11);
    },
  },
  {
    id: 'emote',
    seconds: 0.22,
    seed: 44,
    bitrate: '64k',
    shape: (t) => {
      // A rising blip: the "!" above the head, in sound.
      const pitch = 520 + t * 3400;
      return sine(t, pitch) * decay(t, 16) * 0.9;
    },
  },
  {
    id: 'fridge-open',
    seconds: 0.62,
    seed: 55,
    bitrate: '72k',
    shape: (t, random) => {
      const clunk = sine(t, 96) * decay(t, 22) * 0.8;
      // The seal letting go: filtered noise that opens up, then settles.
      const air = (random() * 2 - 1) * Math.min(1, t * 6) * decay(t, 4.2) * 0.22;
      const hum = sine(t, 118) * 0.06 * Math.min(1, t * 2);
      return clunk + air + hum;
    },
  },
  {
    id: 'fridge-close',
    seconds: 0.45,
    seed: 66,
    bitrate: '72k',
    shape: (t, random) => {
      const thud = sine(t, Math.max(52, 150 - t * 260)) * decay(t, 14) * 0.9;
      const rattle = t > 0.08 ? (random() * 2 - 1) * decay(t - 0.08, 26) * 0.16 : 0;
      return thud + rattle;
    },
  },
  {
    id: 'step-walk',
    seconds: 0.13,
    seed: 77,
    bitrate: '56k',
    shape: (t, random) => {
      const body = sine(t, 150) * decay(t, 34) * 0.5;
      const scuff = (random() * 2 - 1) * decay(t, 48) * 0.5;
      return body + scuff;
    },
  },
  {
    id: 'step-run',
    seconds: 0.15,
    seed: 88,
    bitrate: '56k',
    shape: (t, random) => {
      const body = sine(t, 128) * decay(t, 26) * 0.7;
      const scuff = (random() * 2 - 1) * decay(t, 38) * 0.6;
      return body + scuff;
    },
  },
  {
    id: 'room-tone',
    seconds: 8,
    seed: 99,
    bitrate: '48k',
    shape: (t, random) => {
      // A soft daytime bed: two slow detuned pads, a breath of air, and a
      // gentle sway. Every frequency divides into 8 s, so the loop is seamless.
      const sway = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 8);
      const padA = sine(t, 55) * 0.36;
      const padB = sine(t, 82.5) * 0.22 * sway;
      const padC = sine(t, 110) * 0.12 * (1 - sway);
      const air = (random() * 2 - 1) * 0.02;
      return (padA + padB + padC + air) * 0.5;
    },
  },
];

function main(): void {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(TEMP, { recursive: true });

  const report: string[] = [];
  for (const recipe of RECIPES) {
    const samples = normalise(deClick(render(recipe.seconds, recipe.shape, recipe.seed)));
    const wav = join(TEMP, `${recipe.id}.wav`);
    const mp3 = join(OUT, `${recipe.id}.mp3`);
    writeFileSync(wav, toWav(samples));
    execFileSync('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      wav,
      '-codec:a',
      'libmp3lame',
      '-b:a',
      recipe.bitrate,
      '-ac',
      '1',
      mp3,
    ]);
    report.push(`${recipe.id}.mp3`);
  }

  rmSync(TEMP, { recursive: true, force: true });
  console.warn(`Wrote ${report.length} sounds to ${OUT}`);
}

main();
