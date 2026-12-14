/**
 * Lane 29's sound library: the recordings the catalogue added on
 * 14 December, built from their sources in one command.
 *
 * `docs/design/SOUND-CATALOGUE.md` says what every sound is for, where it
 * plays and how often. This script is how the new files in it were made,
 * so any of them can be rebuilt from its source rather than trusted as a
 * binary nobody can explain.
 *
 * Two kinds of source:
 *
 * - **Freesound, CC0 1.0, per file.** The licence is read on the sound's own
 *   page (again whenever the last read is over a day old) before anything
 *   is downloaded: the page must carry the
 *   CC0 deed link and no other Creative Commons link. A page that does not
 *   is refused and the script stops. The download is the page's high-quality
 *   preview, which is more than the 32-48 kbps the game ships.
 * - **Oculus Audio Pack 01, CC BY 4.0**, from Meta's mirror
 *   (github.com/facebookincubator/meta-open-sound), already credited in
 *   `CREDITS.md` for the first set. Pass the checkout's folder in
 *   `ROOMATE_OCULUS_OGG`.
 *
 * Footsteps are cut out of longer walks automatically: the envelope finds
 * each footfall, the takes nearest the middle of the loudness range are
 * kept (never the scuff, never the stamp), and each is trimmed, faded and
 * peak-normalised so three takes sit at one level.
 *
 *   ROOMATE_OCULUS_OGG=/path/to/oculus-audio-pack/ogg pnpm audio:library
 *
 * `-- --only=tone-larkhill,walla` builds only the files whose names start so.
 *
 * It prints the `ASSETS.csv` rows rather than writing them: that file is
 * edited by hand, and a generated row that silently replaced a human one
 * would lose provenance.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../apps/client/public/assets/audio');
const CACHE = process.env['ROOMATE_LIBRARY_CACHE'] ?? join(HERE, '.library-cache');
const OCULUS = process.env['ROOMATE_OCULUS_OGG'] ?? '';

/** How long a licence read on a page stands before it is read again. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** The rate everything is decoded at for cutting. The game ships 32 kHz mono. */
const RATE = 32_000;

type Source =
  | { readonly kind: 'freesound'; readonly user: string; readonly id: number }
  | { readonly kind: 'oculus'; readonly file: string };

interface Base {
  readonly out: string;
  readonly source: Source;
  /** Low-pass corner in hertz: through a wall, or a softer floor. */
  readonly muffle?: number;
  /** Linear gain after normalising, where a file must sit under its class. */
  readonly gain?: number;
}

/** A looping bed: a slice whose end is cross-faded into its own start. */
interface LoopJob extends Base {
  readonly type: 'loop';
  readonly start: number;
  readonly seconds: number;
  readonly crossfade: number;
}

/** A one-shot: trimmed, faded at both ends, peak-normalised. */
interface ShotJob extends Base {
  readonly type: 'shot';
  readonly start?: number;
  readonly seconds?: number;
}

/** Three footfalls cut out of one walk: `${out}-1.mp3` to `${out}-3.mp3`. */
interface StepsJob extends Base {
  readonly type: 'steps';
  /** Only look at this stretch of the walk, where the surface is clean. */
  readonly from?: number;
  readonly to?: number;
}

type Job = LoopJob | ShotJob | StepsJob;

const FS = (user: string, id: number): Source => ({ kind: 'freesound', user, id });
const OC = (file: string): Source => ({ kind: 'oculus', file });

/** Every file this lane added, in the catalogue's order. */
const JOBS: readonly Job[] = [
  // --- Barefoot by surface. Raccoons are barefoot unless they put shoes on.
  { out: 'pad-board', type: 'steps', source: FS('Yuval', 205835) },
  { out: 'pad-rug', type: 'steps', source: FS('Yuval', 205835), muffle: 900, gain: 0.7 },
  { out: 'pad-tile', type: 'steps', source: FS('SpliceSound', 338106) },
  { out: 'pad-stone', type: 'steps', source: FS('tothrec2', 596538) },
  { out: 'pad-grass', type: 'steps', source: FS('bruno.auzet', 720441), from: 4, to: 70 },

  // --- Doors and the lift: what a crossing sounds like.
  { out: 'glass-door-open', type: 'shot', source: OC('DOORGlas_GlassDoorOpen_OS_01') },
  { out: 'glass-door-close', type: 'shot', source: OC('DOORGlas_GlassDoorClose_OS_01') },
  { out: 'front-door-knob', type: 'shot', source: OC('DOORHdwr_FrontDoorKnob_OS_01') },
  { out: 'door-unlock', type: 'shot', source: OC('MECHLock_DoorUnlockKey_OS_01') },
  {
    out: 'garage-door',
    type: 'shot',
    source: OC('DOORMetl_GarageDoorOpen_OS_01'),
    seconds: 6,
  },
  { out: 'lift-door-open', type: 'shot', source: OC('TRNDoor_TrainDoorsOpen_OS_01'), gain: 0.8 },
  {
    out: 'lift-door-close',
    type: 'shot',
    source: OC('TRNDoor_TrainDoorsClose_OS_01'),
    gain: 0.8,
  },

  // --- Home appliances.
  {
    out: 'fan-loop',
    type: 'loop',
    source: OC('MACHFan_Fan_LOOP_01'),
    start: 1,
    seconds: 12,
    crossfade: 1.5,
  },
  { out: 'fan-on', type: 'shot', source: OC('MACHFan_FanStart_OS_01'), seconds: 3 },
  { out: 'fan-off', type: 'shot', source: OC('MACHFan_FanOff_OS_01'), seconds: 4 },
  {
    out: 'ac-hum',
    type: 'loop',
    source: OC('MACHHvac_HVAC_LOOP_01'),
    start: 2,
    seconds: 14,
    crossfade: 2,
  },
  { out: 'ac-on', type: 'shot', source: OC('MACHHvac_HVACOn_OS_01'), seconds: 4 },
  { out: 'ac-off', type: 'shot', source: OC('MACHHvac_HVACOff_OS_01'), seconds: 3 },

  // --- Weather: wind in two strengths, and thunder outside and through a wall.
  {
    out: 'wind-light',
    type: 'loop',
    source: FS('dhallcomposer', 697217),
    start: 4,
    seconds: 16,
    crossfade: 2.5,
  },
  {
    out: 'wind-strong',
    type: 'loop',
    source: FS('florianreichelt', 459981),
    start: 6,
    seconds: 16,
    crossfade: 2.5,
  },
  { out: 'thunder', type: 'shot', source: FS('lennyboy', 244053), seconds: 12 },
  { out: 'thunder-indoor', type: 'shot', source: FS('lennyboy', 244053), seconds: 12, muffle: 420 },

  // --- Night beds per district: each district's night is its own recording.
  {
    out: 'tone-row-night',
    type: 'loop',
    source: FS('leonelmail', 427841),
    start: 20,
    seconds: 18,
    crossfade: 3,
  },
  {
    out: 'tone-square-night',
    type: 'loop',
    source: OC('AMBForst_Night_LOOP_01'),
    start: 6,
    seconds: 16,
    crossfade: 2.5,
  },

  // Every other district: a different recording each, never a reused one.
  {
    out: 'tone-larkhill-night',
    type: 'loop',
    source: FS('robmerkle', 162317),
    start: 19,
    seconds: 18,
    crossfade: 2.5,
  },
  {
    out: 'tone-old-lanes-night',
    type: 'loop',
    source: FS('Eigeus', 584048),
    start: 7,
    seconds: 18,
    crossfade: 2.5,
  },
  {
    out: 'tone-hillcrest-night',
    type: 'loop',
    source: FS('SukritSen', 482687),
    start: 40,
    seconds: 18,
    crossfade: 2.5,
  },
  {
    out: 'tone-tower-quay-night',
    type: 'loop',
    source: FS('softwalls', 385104),
    start: 129,
    seconds: 18,
    crossfade: 2.5,
  },
  {
    out: 'tone-lampside-night',
    type: 'loop',
    source: FS('vonfleisch', 270881),
    start: 61,
    seconds: 18,
    crossfade: 2.5,
  },
  {
    out: 'tone-green-night',
    type: 'loop',
    source: FS('kyles', 451946),
    start: 50,
    seconds: 18,
    crossfade: 2.5,
  },

  // --- Crowd walla by density. Low-passed so no word can be made out.
  {
    out: 'walla-out-sparse',
    type: 'loop',
    source: FS('hobonski', 703644),
    start: 4,
    seconds: 18,
    crossfade: 2.5,
    muffle: 1000,
  },
  {
    out: 'walla-out-busy',
    type: 'loop',
    source: FS('brunoboselli', 634880),
    start: 5,
    seconds: 18,
    crossfade: 2.5,
    muffle: 3000,
  },
  {
    out: 'walla-out-packed',
    type: 'loop',
    source: FS('kyles', 405308),
    start: 5,
    seconds: 18,
    crossfade: 2.5,
    muffle: 2500,
  },
  {
    out: 'walla-in-sparse',
    type: 'loop',
    source: FS('moxobna', 46310),
    start: 128,
    seconds: 18,
    crossfade: 2.5,
    muffle: 1400,
  },
  {
    out: 'walla-in-busy',
    type: 'loop',
    source: FS('Breviceps', 465699),
    start: 2,
    seconds: 18,
    crossfade: 2.5,
    muffle: 3000,
  },
  {
    out: 'walla-in-packed',
    type: 'loop',
    source: FS('florianreichelt', 451733),
    start: 17,
    seconds: 18,
    crossfade: 2.5,
    muffle: 3000,
  },

  // --- Brand venues by category: the kitchen, the café, the shop floor.
  {
    out: 'tone-restaurant-kitchen',
    type: 'loop',
    source: FS('CHallSmith', 870512),
    start: 2,
    seconds: 14,
    crossfade: 2,
  },
  {
    out: 'griddle-sizzle',
    type: 'loop',
    source: FS('cynthia_1968', 342638),
    start: 18,
    seconds: 12,
    crossfade: 2,
  },
  {
    out: 'wok-flame',
    type: 'loop',
    source: FS('martian', 194636),
    start: 23,
    seconds: 12,
    crossfade: 2,
  },
  {
    out: 'fryer-basket',
    type: 'shot',
    source: FS('kyles', 637625),
    start: 0,
    seconds: 5,
  },
  {
    out: 'espresso-machine',
    type: 'loop',
    source: FS('BageBoy', 402845),
    start: 23,
    seconds: 12,
    crossfade: 2,
  },
  {
    out: 'tone-cafe',
    type: 'loop',
    source: FS('evsecrets', 332271),
    start: 118,
    seconds: 16,
    crossfade: 2.5,
    muffle: 3000,
  },
  {
    out: 'tone-supermarket',
    type: 'loop',
    source: FS('rocketchicken', 421858),
    start: 28,
    seconds: 16,
    crossfade: 2.5,
    muffle: 3000,
  },
  {
    out: 'tone-pharmacy',
    type: 'loop',
    source: FS('Elizabethmoimane', 766036),
    start: 8,
    seconds: 16,
    crossfade: 2.5,
    muffle: 3000,
  },
  {
    out: 'tone-bakery',
    type: 'loop',
    source: FS('nicotep', 745877),
    start: 80,
    seconds: 14,
    crossfade: 2,
  },

  // --- Vehicle engine sets: idle and drive loops, pull-away and pass-by.
  {
    out: 'car-idle',
    type: 'loop',
    source: OC('VEHCar_CarEngineSlow_LOOP_01'),
    start: 0,
    seconds: 3.4,
    crossfade: 0.6,
  },
  {
    out: 'car-drive',
    type: 'loop',
    source: OC('VEHCar_CarEngineHigh_LOOP_01'),
    start: 0,
    seconds: 3.2,
    crossfade: 0.6,
  },
  {
    out: 'car-pull-away',
    type: 'shot',
    source: FS('amthomas101', 175836),
    start: 15,
    seconds: 11,
  },
  {
    out: 'bike-idle',
    type: 'loop',
    source: FS('lmbubec', 119455),
    start: 2,
    seconds: 12,
    crossfade: 1.5,
  },
  {
    out: 'bike-drive',
    type: 'loop',
    source: FS('brucehep', 724078),
    start: 8,
    seconds: 12,
    crossfade: 1.5,
  },
  {
    out: 'bike-pull-away',
    type: 'shot',
    source: FS('TheNashvilleJason', 420464),
    start: 7,
    seconds: 12,
  },
  {
    out: 'bike-pass',
    type: 'shot',
    source: FS('JPBILLINGSLEYJR', 484486),
    start: 1,
    seconds: 13,
  },
  {
    out: 'bus-idle',
    type: 'loop',
    source: FS('bikesnbassboi', 540398),
    start: 2,
    seconds: 14,
    crossfade: 2,
  },
  {
    out: 'bus-pull-away',
    type: 'shot',
    source: FS('lauramellis', 263111),
    start: 14,
    seconds: 18,
  },
  {
    out: 'bus-pass',
    type: 'shot',
    source: FS('Ryding', 110130),
    start: 6,
    seconds: 22,
  },

  // --- The rest of the city: the shore, the airport, the ring road, after rain.
  {
    out: 'tone-waves',
    type: 'loop',
    source: OC('WATRWave_OceanWaves_LOOP_01'),
    start: 5,
    seconds: 16,
    crossfade: 2.5,
  },
  {
    out: 'tone-lapping',
    type: 'loop',
    source: OC('WATRLap_WaterLapping_LOOP_01'),
    start: 5,
    seconds: 14,
    crossfade: 2,
  },
  { out: 'gulls', type: 'shot', source: FS('Snapper4298', 166703), seconds: 7 },
  {
    out: 'tone-runway',
    type: 'loop',
    source: FS('clif_creates', 251977),
    start: 5,
    seconds: 16,
    crossfade: 2.5,
  },
  {
    out: 'tone-ring-road',
    type: 'loop',
    source: FS('brunoboselli', 871591),
    start: 61,
    seconds: 16,
    crossfade: 2.5,
  },
  {
    out: 'tone-drips',
    type: 'loop',
    source: FS('xkeril', 628404),
    start: 102,
    seconds: 14,
    crossfade: 2,
  },
  // --- District day beds: each district's day its own recording, as its night is.
  {
    out: 'tone-larkhill-day',
    type: 'loop',
    source: FS('mshahen', 614273),
    start: 2,
    seconds: 18,
    crossfade: 2.5,
  },
  {
    out: 'tone-hillcrest-day',
    type: 'loop',
    source: FS('Matmorfus', 204711),
    start: 105,
    seconds: 18,
    crossfade: 2.5,
  },
  {
    out: 'tone-lampside-day',
    type: 'loop',
    source: FS('khenshom', 481079),
    start: 75,
    seconds: 18,
    crossfade: 2.5,
  },

  // --- Getting into a car and out of it.
  { out: 'car-door-open', type: 'shot', source: OC('VEHDoor_CarDoorOpen_OS_01') },
  { out: 'car-start', type: 'shot', source: OC('VEHCar_CarStartRunStop_OS_01'), seconds: 3.2 },
  {
    out: 'car-stop',
    type: 'shot',
    source: OC('VEHCar_CarStartRunStop_OS_01'),
    start: 8,
    seconds: 2.6,
  },

  // --- Fairlight Square: the trees and the fountain.
  {
    out: 'tone-garden',
    type: 'loop',
    source: OC('WINDVege_LightWindTreesBirds_LOOP_01'),
    start: 10,
    seconds: 16,
    crossfade: 2.5,
  },
  {
    out: 'tone-fountain',
    type: 'loop',
    source: OC('WATRFall_Waterfall_LOOP_01'),
    start: 6,
    seconds: 12,
    crossfade: 2,
    muffle: 5_000,
  },
];

function run(command: string, args: readonly string[], input?: Buffer): Buffer {
  return execFileSync(command, args, {
    input,
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

function ffmpeg(args: readonly string[], input?: Buffer): Buffer {
  return run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], input);
}

/** The licence and author of a Freesound page, refused unless CC0. */
interface Cleared {
  readonly path: string;
  readonly page: string;
  readonly author: string;
  readonly licence: 'CC0-1.0' | 'CC-BY-4.0';
}

function clearFreesound(user: string, id: number): Cleared {
  mkdirSync(CACHE, { recursive: true });
  const page = `https://freesound.org/people/${encodeURIComponent(user)}/sounds/${String(id)}/`;
  // A page read today is not read again: Freesound refuses a burst of page
  // reads, and a licence read on its own page this morning is still read.
  const cached = join(CACHE, `${String(id)}.html`);
  const fresh = existsSync(cached) && Date.now() - statSync(cached).mtimeMs < DAY_MS;
  if (!fresh) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2_500);
    writeFileSync(
      cached,
      run('curl', [
        '-sfL',
        '--retry',
        '8',
        '--retry-delay',
        '10',
        '--retry-all-errors',
        '-m',
        '60',
        page,
      ]),
    );
  }
  const html = readFileSync(cached, 'utf8');
  const deeds = new Set(
    html.match(/creativecommons\.org\/(?:licenses|publicdomain)\/[a-z0-9./-]+/g),
  );
  const cc0 = [...deeds].every((deed) => deed.startsWith('creativecommons.org/publicdomain/zero/'));
  if (deeds.size === 0 || !cc0) {
    throw new Error(`refused: ${page} is not CC0 (${[...deeds].join(', ') || 'no licence'})`);
  }
  const preview = html.match(/https:\/\/cdn\.freesound\.org\/previews\/[^"]+-hq\.mp3/)?.[0];
  if (preview === undefined) throw new Error(`no preview on ${page}`);
  const path = join(CACHE, `${String(id)}.mp3`);
  if (!existsSync(path))
    writeFileSync(
      path,
      run('curl', ['-sfL', '--retry', '8', '--retry-delay', '10', '-m', '120', preview]),
    );
  return { path, page, author: user, licence: 'CC0-1.0' };
}

function clear(source: Source): Cleared {
  if (source.kind === 'freesound') return clearFreesound(source.user, source.id);
  const path = join(OCULUS, `${source.file}.ogg`);
  if (!existsSync(path)) throw new Error(`missing source: ${path} (set ROOMATE_OCULUS_OGG)`);
  return {
    path,
    page: `https://github.com/facebookincubator/meta-open-sound (${source.file}.ogg)`,
    author: 'Oculus VR, LLC',
    licence: 'CC-BY-4.0',
  };
}

/** Decode a file to mono float samples at `RATE`. */
function decode(path: string, filters: readonly string[] = []): Float32Array {
  const raw = ffmpeg([
    '-i',
    path,
    ...(filters.length > 0 ? ['-af', filters.join(',')] : []),
    '-ac',
    '1',
    '-ar',
    String(RATE),
    '-f',
    'f32le',
    '-',
  ]);
  return new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
}

/** Encode float samples to the shipped MP3, peak-normalised, with edge fades. */
function encode(samples: Float32Array, out: string, bitrate: string, gain: number): number {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  // Every new file peaks at -3.5 dBFS, as the recorded foley already does, so
  // a level in `AUDIO_LEVELS` means the same thing for old files and new.
  const scale = peak > 0 ? (0.668 / peak) * gain : gain;
  const shaped = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) shaped[i] = (samples[i] ?? 0) * scale;
  const output = join(OUT, `${out}.mp3`);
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
      '-af',
      'afade=t=in:st=0:d=0.006,areverse,afade=t=in:st=0:d=0.006,areverse',
      '-ar',
      String(RATE),
      '-b:a',
      bitrate,
      '-codec:a',
      'libmp3lame',
      output,
    ],
    Buffer.from(shaped.buffer),
  );
  return statSync(output).size;
}

function seconds(n: number): number {
  return Math.round(n * RATE);
}

/**
 * End-into-start cross-fade, so a slice loops with no seam.
 *
 * The loop is [head mixed with what came after the cut] then [the rest].
 * At the wrap the rest's last sample is followed by the audio that really
 * came next in the recording (the "after", at full level), and as the head
 * fades in the "after" fades out: no seam at either join.
 */
function loop(all: Float32Array, job: LoopJob): Float32Array {
  const start = seconds(job.start);
  const body = seconds(job.seconds);
  const x = seconds(job.crossfade);
  if (start + body + x > all.length) throw new Error(`${job.out}: source too short`);
  const out = new Float32Array(body);
  for (let i = 0; i < x; i += 1) {
    const k = i / x;
    out[i] = (all[start + i] ?? 0) * k + (all[start + body + i] ?? 0) * (1 - k);
  }
  out.set(all.subarray(start + x, start + body), x);
  return out;
}

/** Footfall onsets: where the 10 ms envelope jumps out of a quiet stretch. */
function onsets(samples: Float32Array): { at: number; peak: number }[] {
  const hop = seconds(0.01);
  const env: number[] = [];
  for (let i = 0; i + hop <= samples.length; i += hop) {
    let sum = 0;
    for (let j = i; j < i + hop; j += 1) sum += (samples[j] ?? 0) ** 2;
    env.push(Math.sqrt(sum / hop));
  }
  const sorted = [...env].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.3)] ?? 0;
  const loud = sorted[Math.floor(sorted.length * 0.98)] ?? 0;
  const threshold = floor + (loud - floor) * 0.3;
  const found: { at: number; peak: number }[] = [];
  let quiet = 0;
  for (let i = 0; i < env.length; i += 1) {
    const level = env[i] ?? 0;
    if (level < threshold) {
      quiet += 1;
      continue;
    }
    // 180 ms of quiet before it, so a step is never the tail of the last one.
    if (quiet >= 18) {
      let peak = 0;
      for (let j = i; j < Math.min(env.length, i + 20); j += 1) peak = Math.max(peak, env[j] ?? 0);
      found.push({ at: i * hop, peak });
    }
    quiet = 0;
  }
  return found;
}

/** Three takes from the middle of the loudness range. */
function steps(all: Float32Array, job: StepsJob): Float32Array[] {
  const from = seconds(job.from ?? 0);
  const to = job.to === undefined ? all.length : seconds(job.to);
  const stretch = all.slice(from, to);
  const found = onsets(stretch).sort((a, b) => a.peak - b.peak);
  if (found.length < 6) throw new Error(`${job.out}: only ${String(found.length)} footfalls found`);
  const middle = Math.floor(found.length / 2);
  const chosen = [found[middle - 1], found[middle], found[middle + 1]];
  return chosen.map((step) => {
    if (step === undefined) throw new Error(`${job.out}: missing take`);
    const start = Math.max(0, step.at - seconds(0.015));
    const take = stretch.slice(start, start + seconds(0.3));
    const fade = seconds(0.08);
    for (let i = 0; i < fade; i += 1) {
      const at = take.length - fade + i;
      take[at] = (take[at] ?? 0) * (1 - i / fade);
    }
    return take;
  });
}

function csv(fields: readonly string[]): string {
  return fields.map((field) => (field.includes(',') ? `"${field}"` : field)).join(',');
}

function main(): void {
  mkdirSync(OUT, { recursive: true });
  const rows: string[] = [];
  let total = 0;
  const today = new Date().toISOString().slice(0, 10);
  const only = process.argv.find((arg) => arg.startsWith('--only='))?.slice('--only='.length);
  const wanted = only === undefined ? null : only.split(',');
  for (const job of JOBS) {
    if (wanted !== null && !wanted.some((prefix) => job.out.startsWith(prefix))) continue;
    const source = clear(job.source);
    const filters = job.muffle === undefined ? [] : [`lowpass=f=${String(job.muffle)}`];
    const all = decode(source.path, filters);
    const gain = job.gain ?? 1;
    const outputs: [string, Float32Array, string][] = [];
    if (job.type === 'steps') {
      steps(all, job).forEach((take, i) => {
        outputs.push([`${job.out}-${String(i + 1)}`, take, '48k']);
      });
    } else if (job.type === 'loop') {
      outputs.push([job.out, loop(all, job), '32k']);
    } else {
      const start = seconds(job.start ?? 0);
      const end = job.seconds === undefined ? all.length : start + seconds(job.seconds);
      outputs.push([job.out, all.slice(start, end), '48k']);
    }
    for (const [name, samples, bitrate] of outputs) {
      const bytes = encode(samples, name, bitrate, gain);
      total += bytes;
      rows.push(
        csv([
          `apps/client/public/assets/audio/${name}.mp3`,
          source.page,
          source.licence,
          source.author,
          'ffmpeg libmp3lame via tools/audio/import-library.ts',
          today,
          `${String(bytes)} bytes; Lane 29 sound catalogue`,
        ]),
      );
    }
  }
  process.stdout.write(
    `${rows.join('\n')}\n\n${String(rows.length)} files, ${(total / 1024).toFixed(0)} KB\n`,
  );
}

/** `--check` only reads each source's licence, and encodes nothing. */
if (process.argv.includes('--check')) {
  for (const job of JOBS) clear(job.source);
  process.stdout.write('every source cleared\n');
} else {
  main();
}
