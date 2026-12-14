/**
 * Story mode's district cues (D-S2): one short piece of music per district,
 * written here as notes and rendered from real instrument samples.
 *
 * `docs/design/STORY-SOUND.md` layer 4 asks for a cue per district that can
 * be entered and left at any moment: no intro that must play, no ending that
 * must finish. So each cue is a chord progression played as a figure, a few
 * bars long, and the notes still ringing at the end are folded back over the
 * start, so the file loops with no seam.
 *
 * The music is ours (`SOUND.md` §10: "made by us, written and rendered with
 * our own tools"). The sounds it is played on are Meta's CC0 instrument
 * samples (github.com/facebookincubator/meta-open-sound, `systems/
 * instruments`): an upright piano, a nylon guitar and a steel guitar. No
 * melody here is anybody else's.
 *
 *   ROOMATE_INSTRUMENTS=/path/to/meta-open-sound/systems/instruments pnpm audio:cues
 *
 * Prints the `ASSETS.csv` rows; the file is edited by hand.
 */

import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../apps/client/public/assets/audio');
const ROOT = process.env['ROOMATE_INSTRUMENTS'] ?? '';
const RATE = 44_100;

type Instrument = 'piano' | 'nylon' | 'steel';

/** Each instrument's folder and the velocity layer its samples are taken from. */
const INSTRUMENTS: Readonly<Record<Instrument, { readonly dir: string; readonly layer: string }>> =
  {
    piano: { dir: 'meta-piano/ogg', layer: 'Vel02' },
    nylon: { dir: 'meta-nylon-guitar/ogg', layer: 'Vel01Finger' },
    steel: { dir: 'meta-steel-guitar/ogg', layer: 'Vel02' },
  };

/**
 * One cue. `chords` are the notes of each bar's chord, lowest first (sample
 * names: `C3`, `Fs4`). `figure` is the bar's pattern in eighths: which chord
 * tone sounds on each eighth, or null for a rest. `bass` doubles the root an
 * octave down on the first beat of each bar.
 */
interface Cue {
  readonly out: string;
  readonly instrument: Instrument;
  readonly bpm: number;
  readonly chords: readonly (readonly string[])[];
  readonly figure: readonly (number | null)[];
  /** Passes through the progression. */
  readonly passes: number;
  /** A second instrument doubling the top of each chord on beat one, softly. */
  readonly colour?: Instrument;
}

const CUES: readonly Cue[] = [
  // Market Row: bright steel strings, a busy figure, the market's morning.
  {
    out: 'story-cue-market-row',
    instrument: 'steel',
    bpm: 96,
    chords: [
      ['G2', 'D3', 'G3', 'B3', 'D4'],
      ['D3', 'A3', 'D4', 'Fs4', 'A4'],
      ['E2', 'B2', 'E3', 'G3', 'B3'],
      ['C3', 'G3', 'C4', 'E4', 'G4'],
    ],
    figure: [0, 2, 3, 4, 1, 3, 2, 4],
    passes: 2,
  },
  // Larkhill: nylon, gentle, open; a new estate on a quiet morning.
  {
    out: 'story-cue-larkhill',
    instrument: 'nylon',
    bpm: 84,
    chords: [
      ['C3', 'G3', 'C4', 'E4', 'G4'],
      ['A2', 'E3', 'A3', 'C4', 'E4'],
      ['F2', 'C3', 'F3', 'A3', 'C4'],
      ['G2', 'D3', 'G3', 'B3', 'D4'],
    ],
    figure: [0, null, 2, 3, 4, 3, 2, null],
    passes: 2,
  },
  // The Old Lanes: soft piano, seventh chords, an old street with stories in it.
  {
    out: 'story-cue-old-lanes',
    instrument: 'piano',
    bpm: 72,
    chords: [
      ['D3', 'A3', 'C4', 'F4'],
      ['G2', 'F3', 'B3', 'D4'],
      ['C3', 'G3', 'B3', 'E4'],
      ['A2', 'G3', 'C4', 'E4'],
    ],
    figure: [0, null, 1, 2, 3, null, 2, 1],
    passes: 1,
  },
  // Hillcrest: high, sparse piano with a guitar's shimmer; the city far below.
  {
    out: 'story-cue-hillcrest',
    instrument: 'piano',
    bpm: 64,
    chords: [
      ['F3', 'C4', 'E4', 'A4'],
      ['E3', 'B3', 'D4', 'G4'],
      ['D3', 'A3', 'C4', 'F4'],
      ['C3', 'G3', 'B3', 'E4'],
    ],
    figure: [0, null, null, 3, null, 2, null, null],
    passes: 1,
    colour: 'steel',
  },
  // Tower Quay: a driving eighth-note pulse, minor, glass and money.
  {
    out: 'story-cue-tower-quay',
    instrument: 'piano',
    bpm: 112,
    chords: [
      ['A2', 'E3', 'A3', 'C4', 'E4'],
      ['F2', 'C3', 'F3', 'A3', 'C4'],
      ['C3', 'G3', 'C4', 'E4', 'G4'],
      ['G2', 'D3', 'G3', 'B3', 'D4'],
    ],
    figure: [0, 2, 0, 3, 0, 2, 0, 4],
    passes: 2,
  },
  // Lampside: low nylon over a minor-ninth groove, the night starting.
  {
    out: 'story-cue-lampside',
    instrument: 'nylon',
    bpm: 90,
    chords: [
      ['E2', 'B2', 'D3', 'G3', 'Fs4'],
      ['C3', 'G3', 'B3', 'E4'],
      ['A2', 'E3', 'G3', 'C4'],
      ['B2', 'Fs3', 'A3', 'Ds4'],
    ],
    figure: [0, null, 3, 1, null, 2, 3, null],
    passes: 2,
    colour: 'piano',
  },
  // The Green: fingerpicked nylon in D, air and grass.
  {
    out: 'story-cue-the-green',
    instrument: 'nylon',
    bpm: 76,
    chords: [
      ['D3', 'A3', 'D4', 'Fs4', 'A4'],
      ['G2', 'D3', 'G3', 'B3', 'D4'],
      ['B2', 'Fs3', 'B3', 'D4', 'Fs4'],
      ['A2', 'E3', 'A3', 'Cs4', 'E4'],
    ],
    figure: [0, 2, 3, 4, 2, 3, 4, 3],
    passes: 1,
  },
];

function ffmpeg(args: readonly string[], input?: Buffer): Buffer {
  return execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], {
    input,
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

const sampleCache = new Map<string, Float32Array>();

/** The sample file for a note: any string that carries it, at the instrument's layer. */
function sampleFor(instrument: Instrument, note: string): Float32Array {
  const key = `${instrument}:${note}`;
  const cached = sampleCache.get(key);
  if (cached !== undefined) return cached;
  const { dir, layer } = INSTRUMENTS[instrument];
  const folder = join(ROOT, dir);
  const file = readdirSync(folder).find((name) => name.endsWith(`_${layer}_${note}_01.ogg`));
  if (file === undefined) throw new Error(`no ${instrument} sample for ${note} at ${layer}`);
  const raw = ffmpeg([
    '-i',
    join(folder, file),
    '-ac',
    '1',
    '-ar',
    String(RATE),
    '-f',
    'f32le',
    '-',
  ]);
  const samples = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  sampleCache.set(key, samples);
  return samples;
}

/** Add a sample into the mix at a time, with a gain, cut after `hold` seconds with a fade. */
function place(
  mix: Float32Array,
  sample: Float32Array,
  at: number,
  gain: number,
  hold: number,
): void {
  const start = Math.round(at * RATE);
  const length = Math.min(sample.length, Math.round(hold * RATE));
  const fade = Math.round(0.25 * RATE);
  for (let i = 0; i < length && start + i < mix.length; i += 1) {
    const tail = i > length - fade ? (length - i) / fade : 1;
    mix[start + i] = (mix[start + i] ?? 0) + (sample[i] ?? 0) * gain * tail;
  }
}

function render(cue: Cue): Float32Array {
  const eighth = 30 / cue.bpm;
  const bar = eighth * 8;
  const bars = cue.chords.length * cue.passes;
  const length = bars * bar;
  const ring = 4;
  const mix = new Float32Array(Math.round((length + ring) * RATE));
  for (let b = 0; b < bars; b += 1) {
    const chord = cue.chords[b % cue.chords.length] ?? [];
    const second = cue.passes > 1 && b >= cue.chords.length;
    const root = chord[0];
    if (root !== undefined) place(mix, sampleFor(cue.instrument, root), b * bar, 0.55, bar * 1.2);
    cue.figure.forEach((tone, step) => {
      if (tone === null) return;
      const note = chord[Math.min(tone, chord.length - 1)];
      if (note === undefined) return;
      // The second pass leans in a little: the same figure, a touch louder.
      const gain = (step % 2 === 0 ? 0.42 : 0.32) * (second ? 1.12 : 1);
      place(mix, sampleFor(cue.instrument, note), b * bar + step * eighth, gain, bar);
    });
    const top = chord[chord.length - 1];
    if (cue.colour !== undefined && top !== undefined) {
      place(mix, sampleFor(cue.colour, top), b * bar, 0.22, bar * 1.5);
    }
  }
  // Fold what rings past the end back over the start: a seamless loop.
  const total = Math.round(length * RATE);
  const out = mix.slice(0, total);
  for (let i = total; i < mix.length; i += 1)
    out[i - total] = (out[i - total] ?? 0) + (mix[i] ?? 0);
  return out;
}

function encode(samples: Float32Array, name: string): number {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  const scale = peak > 0 ? 0.7 / peak : 1;
  const shaped = samples.map((s) => s * scale);
  const output = join(OUT, `${name}.mp3`);
  ffmpeg(
    [
      '-f',
      'f32le',
      '-ar',
      String(RATE),
      '-ac',
      '1',
      '-i',
      '-',
      '-b:a',
      '64k',
      '-codec:a',
      'libmp3lame',
      output,
    ],
    Buffer.from(shaped.buffer),
  );
  return statSync(output).size;
}

function main(): void {
  if (ROOT === '') throw new Error('set ROOMATE_INSTRUMENTS to the instruments folder');
  const today = new Date().toISOString().slice(0, 10);
  const rows = CUES.map((cue) => {
    const bytes = encode(render(cue), cue.out);
    const played = [cue.instrument, cue.colour].filter((x) => x !== undefined).join(' and ');
    return [
      `apps/client/public/assets/audio/${cue.out}.mp3`,
      `ROOMATE original (written in tools/audio/make-cues.ts; played on Meta Open Sound ${played} samples CC0 https://github.com/facebookincubator/meta-open-sound)`,
      'Owned by ROOMATE',
      'EBEN STUDIO for ROOMATE',
      'tools/audio/make-cues.ts (ffmpeg libmp3lame)',
      today,
      `${String(bytes)} bytes; Lane 29 story cue`,
    ].join(',');
  });
  process.stdout.write(`${rows.join('\n')}\n`);
}

main();
