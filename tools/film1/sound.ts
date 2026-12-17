/**
 * Film 1's soundtrack, built offline and laid into the cut.
 *
 *   nice npx tsx tools/film1/sound.ts --video docs/films/film1-meet-the-roommates.mp4 [--wav out.wav]
 *
 * Everything is placed by the same data the picture is drawn from, so a
 * sound lands on its frame:
 *   - the voices: every `MEET_LINES` take, and the lines a delivered take
 *     declares (`tools/film1/takes-in.ts`), from `assets/library/voiceover`;
 *   - the flat's foley: each directed set's own sound timeline
 *     (`directedSound`), its scene seconds turned back into film seconds;
 *   - each place's ambience from the game's library, crossfaded at the cuts;
 *   - foley this tool places by hand for the sets with no directed scene
 *     (the crowd in the tunnel, the car, the till, the end card);
 *   - the key-turn click on every title card, the family's sound;
 *   - the score (`music.ts`), ducked under the voices, stopping dead when
 *     a raccoon is caught.
 * Mixed to -14 LUFS, true peak under -1 dBTP, and muxed as AAC with the
 * video copied.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CUE_SOUNDS,
  FILM_BEDS,
  MEET_FLAT,
  MEET_LINES,
  MEET_SECONDS,
  MEET_SETS,
  MEET_STARS,
  MEET_TAKE_SLOTS,
  MEET_TITLES,
  NIGHT_FREEZE_AT,
  NIGHT_HOLD_SECONDS,
  STAR_ARRIVES,
  TRIP_AT,
  meetSet,
  starStarts,
  type CueSoundId,
  type MeetSetId,
} from '../../packages/content/src/index.ts';
import { directedSound, panOf } from '../../apps/client/src/comedy/sound/timeline.ts';
import { room } from '../../apps/client/src/audio/synth/dsp.ts';
import { renderSynth } from '../../apps/client/src/audio/synth/fx.ts';
import { readMono, writeWav } from '../audio/wav.ts';
import { renderScore, type MusicPlan } from './music.ts';
import { readTake } from './takes-in.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const AUDIO = join(ROOT, 'apps/client/public/assets/audio');
const VOICEOVER = join(ROOT, 'assets/library/voiceover');
const FFMPEG = '/usr/bin/ffmpeg';
const RATE = 48_000;
const LUFS = -14;

/* ------------------------------------------------------------ buses */

class Stereo {
  readonly left: Float32Array;
  readonly right: Float32Array;
  constructor(frames: number) {
    this.left = new Float32Array(frames);
    this.right = new Float32Array(frames);
  }
  add(samples: Float32Array, seconds: number, gain: number, pan = 0): void {
    const start = Math.round(seconds * RATE);
    const l = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const r = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    for (let i = 0; i < samples.length; i += 1) {
      const j = start + i;
      if (j < 0) continue;
      if (j >= this.left.length) break;
      const s = samples[i] ?? 0;
      this.left[j] = (this.left[j] ?? 0) + s * l;
      this.right[j] = (this.right[j] ?? 0) + s * r;
    }
  }
}

const decoded = new Map<string, Float32Array>();

function decode(path: string): Float32Array {
  const hit = decoded.get(path);
  if (hit !== undefined) return hit;
  const out = readMono(path, RATE, FFMPEG);
  decoded.set(path, out);
  return out;
}

function sound(name: string): Float32Array {
  return decode(join(AUDIO, `${name}.mp3`));
}

function resample(samples: Float32Array, rate: number): Float32Array {
  const out = new Float32Array(Math.floor(samples.length / rate));
  for (let i = 0; i < out.length; i += 1) {
    const x = i * rate;
    const j = Math.floor(x);
    const f = x - j;
    out[i] = (samples[j] ?? 0) * (1 - f) + (samples[j + 1] ?? 0) * f;
  }
  return out;
}

function cue(id: CueSoundId, take: number): Float32Array {
  const def = CUE_SOUNDS[id];
  if ('synth' in def) {
    const made = renderSynth(def.synth, RATE, take);
    return def.rate === undefined ? made : resample(made, def.rate);
  }
  const name = def.takes === undefined ? def.file : `${def.file}-${String((take % def.takes) + 1)}`;
  const raw = sound(name);
  return def.rate === undefined ? raw : resample(raw, def.rate);
}

/** A recording looped through `[from, to)` with soft ends, at a gain. */
function bed(into: Stereo, name: string, from: number, to: number, gain: number, fade = 0.6): void {
  const source = sound(name);
  if (source.length === 0) return;
  const n = Math.round((to - from) * RATE);
  const start = Math.round(from * RATE);
  const xf = Math.min(Math.floor(RATE * 0.8), Math.floor(source.length / 4));
  const period = source.length - xf;
  const width = Math.floor(source.length * 0.37);
  for (let i = 0; i < n; i += 1) {
    const j = start + i;
    if (j < 0 || j >= into.left.length) continue;
    const k = Math.min(1, i / (fade * RATE), (n - 1 - i) / (fade * RATE));
    const at = (x: number): number => {
      const p = x % period;
      let s = source[p] ?? 0;
      if (p < xf && x >= period) {
        const w = p / xf;
        s = s * w + (source[p + period] ?? 0) * (1 - w);
      }
      return s;
    };
    into.left[j] = (into.left[j] ?? 0) + at(i) * gain * k;
    into.right[j] = (into.right[j] ?? 0) + at(i + width) * gain * k;
  }
}

/* ------------------------------------------------------------ the places */

/** Each set's ambience: the game's own beds for the place. */
const PLACES: Readonly<Record<MeetSetId, readonly (readonly [string, number])[]>> = {
  hook: [
    ['tone-night', 0.22],
    ['fridge-hum', 0.3],
  ],
  motto: [['tone-night', 0.08]],
  lineup: [
    ['walla-out-packed', 0.32],
    ['tone-venue', 0.12],
  ],
  select: [['tone-room', 0.12]],
  aerial: [
    ['tone-street', 0.3],
    ['wind-light', 0.22],
  ],
  morning: [
    ['tone-room', 0.28],
    ['tone-street', 0.08],
  ],
  night: [
    ['tone-night', 0.26],
    ['fridge-hum', 0.22],
  ],
  bedroom: [['tone-room', 0.24]],
  laundry: [['tone-room', 0.24]],
  landlord: [['tone-room', 0.24]],
  nextdoor: [['tone-next-door', 0.22]],
  nurseflat: [['tone-room', 0.2]],
  stairwell: [['tone-next-door', 0.22]],
  street: [
    ['tone-street', 0.32],
    ['tone-rain', 0.18],
  ],
  ride: [
    ['tone-street', 0.32],
    ['wind-light', 0.14],
  ],
  cab: [
    ['tone-street', 0.22],
    ['car-drive', 0.16],
  ],
  lobby: [['tone-atrium', 0.16]],
  lift: [['tone-room', 0.1]],
  friend: [['tone-next-door', 0.16]],
  studio: [
    ['tone-balcony', 0.14],
    ['tone-room', 0.14],
  ],
  mall: [
    ['tone-atrium', 0.3],
    ['walla-in-busy', 0.3],
  ],
  roof: [
    ['tone-balcony', 0.26],
    ['tone-rain', 0.12],
  ],
  evening: [
    ['tone-room', 0.26],
    ['tone-rain-glass', 0.1],
  ],
  endcard: [],
};

/* ------------------------------------------------------------ the score */

function score(): MusicPlan {
  const at = (id: MeetSetId): { from: number; to: number } => meetSet(id);
  const night = at('night');
  const full = { keys: 1, bass: 1, drums: 1, bells: 0.5 };
  const soft = { keys: 0.8, bass: 0.6, drums: 0, bells: 0.4 };
  const sections: MusicPlan['sections'] = [
    {
      from: at('motto').from + 0.4,
      to: at('motto').to,
      levels: { keys: 0.7, bass: 0, drums: 0, bells: 0.8 },
    },
    { from: at('lineup').from, to: at('lineup').to, levels: { ...full, bells: 0.7 } },
    {
      from: at('select').from,
      to: at('aerial').to,
      levels: { keys: 0.9, bass: 0.8, drums: 0.5, bells: 0.6 },
    },
    { from: at('morning').from, to: at('morning').to, levels: full },
    {
      from: night.from,
      to: night.to,
      levels: { keys: 0.7, bass: 0.7, drums: 0.25, bells: 0 },
      lowpass: 1400,
    },
    {
      from: at('bedroom').from,
      to: at('laundry').to,
      levels: { keys: 0.85, bass: 0.9, drums: 0.8, bells: 0.3 },
    },
    {
      from: at('landlord').from,
      to: at('landlord').to,
      levels: { keys: 0.5, bass: 0.8, drums: 0.3, bells: 0 },
      lowpass: 2200,
    },
    {
      from: at('nextdoor').from,
      to: at('studio').to,
      levels: { keys: 0.9, bass: 0.9, drums: 0.9, bells: 0.4 },
    },
    { from: at('mall').from, to: at('mall').to, levels: { ...full, bells: 0.6 } },
    { from: at('roof').from, to: at('roof').to, levels: soft },
    {
      from: at('evening').from,
      to: at('evening').to,
      levels: { keys: 0.85, bass: 0.7, drums: 0.4, bells: 0.3 },
    },
  ];
  /* The 3am catch: the music drops out on the freeze and is back as the answer lands. */
  const caught = night.from + NIGHT_FREEZE_AT;
  return {
    seconds: MEET_SECONDS,
    sections,
    stops: [
      { at: caught, back: caught + NIGHT_HOLD_SECONDS },
      /* The till says no. */
      { at: at('mall').from + 13.5, back: at('mall').from + 15.0 },
      /* The knock at the end of the laundry. */
      { at: at('laundry').to - 0.9, back: at('landlord').from + 1.2 },
    ],
    stings: [3.95 + 0.1, at('endcard').from + 0.3],
  };
}

/* ------------------------------------------------------------ placing */

interface Placed {
  readonly id: string;
  readonly at: number;
  readonly who: string;
}

/** Every voiced line in the cut: the film's own and the delivered takes'. */
function placedLines(): readonly Placed[] {
  const out: Placed[] = MEET_LINES.map((l) => ({ id: l.id, at: l.at, who: l.who }));
  for (const slot of MEET_TAKE_SLOTS) {
    const take = readTake(ROOT, slot);
    if (take === null) continue;
    const from = meetSet(slot).from;
    for (const line of take.lines) out.push({ id: line.id, at: from + line.at, who: line.id });
  }
  return out;
}

/** A directed set's sounds in film seconds: its scene clock turned back into the film's. */
function flatFoley(into: Stereo): void {
  for (const [id, def] of Object.entries(MEET_FLAT)) {
    if (def === undefined) continue;
    const set = meetSet(id as MeetSetId);
    const moments = directedSound(def.scene, FILM_BEDS.apartment.surface);
    /* The film second each scene second is first reached, sampled finely. */
    const map: { scene: number; film: number }[] = [];
    for (let s = 0; s <= set.to - set.from; s += 1 / 120) {
      map.push({ scene: def.sceneAt(s), film: set.from + s });
    }
    for (const moment of moments) {
      if (moment.kind !== 'cue') continue;
      const hit = map.find((m) => m.scene >= moment.at - 1e-4);
      if (hit === undefined) continue;
      const g = CUE_SOUNDS[moment.sound].gain * moment.gain;
      into.add(cue(moment.sound, moment.take), hit.film, g, panOf(moment.who));
    }
  }
}

/** The sets that have no directed scene: their foley placed by hand from the same data. */
function placedFoley(into: Stereo): void {
  const lineup = meetSet('lineup');
  const starts = starStarts();
  MEET_STARS.forEach((star, i) => {
    const from = lineup.from + (starts[i] ?? 0);
    /* The roar as he comes out, a pop of applause on the mark. */
    into.add(sound('applause'), from + 0.2, 0.32, i % 2 === 0 ? -0.3 : 0.3);
    into.add(sound('applause'), from + STAR_ARRIVES, 0.4, 0);
    if (star.trips === true) {
      into.add(sound('clatter'), from + TRIP_AT + 0.25, 0.6, 0.1);
      into.add(sound('neighbour-laugh'), from + TRIP_AT + 0.7, 0.4, -0.2);
    }
  });
  const ride = meetSet('ride');
  into.add(sound('car-door-open'), ride.from + 0.7, 0.5, 0.2);
  into.add(sound('car-door'), ride.from + 5.0, 0.6, 0.2);
  into.add(sound('car-start'), ride.from + 5.4, 0.5, 0.1);
  into.add(sound('car-pull-away'), ride.from + 6.4, 0.7, 0.3);
  into.add(sound('car-drive'), ride.from + 9.0, 0.4, 0);
  /* Plan B: the cab brakes in, his door bridges the cut, and the ride. */
  const cab = meetSet('cab');
  into.add(sound('car-pass'), cab.from + 0.6, 0.35, -0.4);
  into.add(sound('car-stop'), cab.from + 2.6, 0.5, -0.2);
  into.add(sound('car-door-open'), cab.from + 4.6, 0.45, 0.2);
  into.add(sound('car-door'), cab.from + 5.05, 0.5, 0);
  /* The lift, from the machine's own times (`LiftSet.tsx`): doors, hum, chime, doors. */
  const lift = meetSet('lift');
  into.add(sound('lift-door-close'), lift.from + 0.8, 0.45, 0);
  into.add(sound('lift-ride'), lift.from + 1.85, 0.4, 0);
  into.add(sound('lift-ding'), lift.from + 8.5, 0.4, 0);
  into.add(sound('lift-door-open'), lift.from + 9.8, 0.45, 0);
  const mall = meetSet('mall');
  into.add(sound('error'), mall.from + 13.5, 0.45, 0.3);
  into.add(sound('till'), mall.from + 19.6, 0.55, 0.3);
  into.add(sound('coin'), mall.from + 19.75, 0.4, 0.3);
  const select = meetSet('select');
  for (const t of [0.9, 1.7, 2.5, 3.35]) into.add(sound('switch'), select.from + t, 0.35, 0.3);
  /* The hook: the fridge opens in the dark, and the bite. */
  into.add(sound('fridge-open'), 0.25, 0.7, 0.1);
  const end = meetSet('endcard');
  into.add(sound('fridge-close'), end.from + 3.5, 0.45, 0.5);
}

/** The family's key-turn click on every title card. */
function titleClicks(into: Stereo): void {
  const titles: number[] = MEET_TITLES.map((t) => t.at);
  for (const slot of MEET_TAKE_SLOTS) {
    const take = readTake(ROOT, slot);
    if (take !== null && take.title !== null) titles.push(meetSet(slot).from + take.title.at);
  }
  for (const at of titles) into.add(sound('lock'), at - 0.05, 0.5, -0.4);
}

function takeCues(into: Stereo): void {
  for (const slot of MEET_TAKE_SLOTS) {
    const take = readTake(ROOT, slot);
    if (take === null) continue;
    const from = meetSet(slot).from;
    for (const c of take.cues) into.add(sound(c.sound), from + c.at, c.gain ?? 0.6, 0);
  }
}

/* ------------------------------------------------------------ the mix */

function envelope(voice: Stereo): Float32Array {
  const out = new Float32Array(voice.left.length);
  const attack = 1 - Math.exp(-1 / (RATE * 0.03));
  const release = 1 - Math.exp(-1 / (RATE * 0.5));
  let level = 0;
  for (let i = 0; i < out.length; i += 1) {
    const x = Math.abs(voice.left[i] ?? 0) + Math.abs(voice.right[i] ?? 0);
    level += (x - level) * (x > level ? attack : release);
    out[i] = Math.min(1, level / 0.04);
  }
  return out;
}

function duck(bus: Stereo, env: Float32Array, db: number): void {
  const floor = 10 ** (-db / 20);
  for (let i = 0; i < env.length; i += 1) {
    const g = 1 - (1 - floor) * (env[i] ?? 0);
    bus.left[i] = (bus.left[i] ?? 0) * g;
    bus.right[i] = (bus.right[i] ?? 0) * g;
  }
}

function mix(): Stereo {
  const frames = Math.round(MEET_SECONDS * RATE);
  const ambience = new Stereo(frames);
  const effects = new Stereo(frames);
  const voices = new Stereo(frames);
  const music = new Stereo(frames);
  for (const set of MEET_SETS) {
    for (const [name, gain] of PLACES[set.id]) bed(ambience, name, set.from, set.to, gain, 0.35);
  }
  flatFoley(effects);
  placedFoley(effects);
  titleClicks(effects);
  takeCues(effects);
  for (const line of placedLines()) {
    const path = join(VOICEOVER, `${line.id}.mp3`);
    if (!existsSync(path)) throw new Error(`No take for ${line.id}.`);
    voices.add(decode(path), line.at, 1.0, panOf(line.who) * 0.5);
  }
  const made = renderScore(score(), RATE);
  music.add(made.left, 0, 0.5, -1);
  music.add(made.right, 0, 0.5, 1);
  /* A small room on the voices and the foley: glue, not echo. */
  for (const bus of [voices, effects]) {
    bus.left.set(room(bus.left, RATE, { size: 0.6, damp: 0.45, wet: 0.1, seed: 2 }));
    bus.right.set(room(bus.right, RATE, { size: 0.6, damp: 0.45, wet: 0.1, seed: 5 }));
  }
  const env = envelope(voices);
  duck(music, env, 9);
  duck(ambience, env, 4);
  const out = new Stereo(frames);
  for (const [bus, gain] of [
    [ambience, 0.9],
    [music, 0.8],
    [effects, 1],
    [voices, 1.6],
  ] as const) {
    for (let i = 0; i < frames; i += 1) {
      out.left[i] = (out.left[i] ?? 0) + (bus.left[i] ?? 0) * gain;
      out.right[i] = (out.right[i] ?? 0) + (bus.right[i] ?? 0) * gain;
    }
  }
  const fadeOut = 1.2 * RATE;
  for (let i = 0; i < frames; i += 1) {
    const k = Math.min(1, (frames - 1 - i) / fadeOut);
    out.left[i] = (out.left[i] ?? 0) * k;
    out.right[i] = (out.right[i] ?? 0) * k;
  }
  return out;
}

/* ------------------------------------------------------------ loudness, mux */

function measure(path: string): Record<string, string> {
  const run = spawnSync(
    FFMPEG,
    [
      '-hide_banner',
      '-i',
      path,
      '-af',
      `loudnorm=I=${String(LUFS)}:TP=-1.0:LRA=11:print_format=json`,
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' },
  );
  const text = run.stderr;
  return JSON.parse(text.slice(text.lastIndexOf('{'), text.lastIndexOf('}') + 1)) as Record<
    string,
    string
  >;
}

/**
 * Brings the mix to the target loudness with one plain gain, then a gentle
 * peak limiter well under full scale so the true peak stays below -1 dBTP.
 * Measured each pass: the limiter takes a little off the loudness each time.
 */
function loudnorm(input: string, output: string): void {
  let gain = LUFS - Number(measure(input)['input_i'] ?? LUFS);
  for (let pass = 0; pass < 3; pass += 1) {
    execFileSync(FFMPEG, [
      '-v',
      'error',
      '-y',
      '-i',
      input,
      '-af',
      `volume=${gain.toFixed(2)}dB,alimiter=limit=0.78:attack=2:release=80:level=false,aresample=${String(RATE)}`,
      '-c:a',
      'pcm_f32le',
      output,
    ]);
    gain += LUFS - Number(measure(output)['input_i'] ?? LUFS);
  }
}

function mux(video: string, audio: string): void {
  const temp = `${video}.sound.mp4`;
  execFileSync(FFMPEG, [
    '-v',
    'error',
    '-y',
    '-i',
    video,
    '-i',
    audio,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '256k',
    '-shortest',
    '-movflags',
    '+faststart',
    temp,
  ]);
  renameSync(temp, video);
}

function option(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

function main(): void {
  const args = process.argv.slice(2);
  const video = option(args, 'video');
  const keep = option(args, 'wav');
  const work = mkdtempSync(join(tmpdir(), 'roomate-film1-sound-'));
  try {
    const raw = join(work, 'raw.wav');
    const levelled = keep ?? join(work, 'levelled.wav');
    const out = mix();
    writeWav(raw, RATE, [out.left, out.right]);
    loudnorm(raw, levelled);
    const after = measure(levelled);
    console.log(
      `mixed ${MEET_SECONDS.toFixed(1)} s: ${after['input_i'] ?? '?'} LUFS, ${after['input_tp'] ?? '?'} dBTP`,
    );
    if (video !== undefined) mux(video, levelled);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main();
