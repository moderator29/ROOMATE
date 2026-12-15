/**
 * Builds a pitch film's soundtrack offline and lays it into the film.
 *
 *   pnpm tsx tools/audio/film-sound.ts apartment|city|characters [--wav out.wav] [--no-mux]
 *     [--voiceover] [--list]
 *
 * The sound comes from the same scene timeline the game plays
 * (`apps/client/src/comedy/sound/timeline.ts`) and the same cue table
 * (`packages/content/src/comedy/soundCues.ts`), so each sound lands on the
 * frame its action does in the frame-stepped capture. Under it: the scene's
 * bed (`FILM_BEDS`: room or street ambience from the game's library) and
 * music built in code, ducked under the voices. The mix is brought to the
 * bed's loudness (about -16 LUFS) and muxed into the MP4 as AAC, the video
 * stream copied, never re-encoded.
 *
 * `--voiceover` puts the real voice-over (`tools/audio/voiceover.ts`) where
 * the babble was, for the apartment and the city: the films only. The game
 * keeps its babble.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CITY_FILM,
  CITY_GUSTS,
  CLIP_CUES,
  CUE_SOUNDS,
  FILM_BEDS,
  KITCHEN_3AM,
  STREET_SCENE,
  VOICES,
  type BedLayer,
  type CueHit,
  type CueSoundId,
  type FilmBed,
  type FilmId,
  type StageClip,
} from '../../packages/content/src/index.ts';
import { layBeats } from '../../packages/sim/src/index.ts';
import { blockScene, poseAt } from '../../apps/client/src/comedy/gate/blocking.ts';
import {
  directedSound,
  panOf,
  stagedSound,
  type CueMoment,
  type SoundMoment,
} from '../../apps/client/src/comedy/sound/timeline.ts';
import { Biquad, room } from '../../apps/client/src/audio/synth/dsp.ts';
import { renderSynth } from '../../apps/client/src/audio/synth/fx.ts';
import { renderMusic } from '../../apps/client/src/audio/synth/music.ts';
import { renderVoice } from '../../apps/client/src/audio/synth/voice.ts';
import { CAST, WHO, newDuets, runShowcase } from '../../apps/client/src/dev/showcaseScript.ts';
import type { Motion } from '../../apps/client/src/scene/motion.ts';
import { placeVoiceover, readPicks, type Placement } from './voiceover.ts';
import { readMono, writeWav } from './wav.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const AUDIO = join(ROOT, 'apps/client/public/assets/audio');
const FILMS = join(ROOT, 'docs/screens/style-frames');
const VOICEOVER = join(ROOT, 'assets/library/voiceover');
const PICKS = join(ROOT, 'tools/voiceover/picks.json');
const FFMPEG = '/usr/bin/ffmpeg';
const RATE = 48_000;
const FPS = 30;
/**
 * The capture steps the clock once before each frame is shot, so frame n
 * shows the scene at (n + 1) / fps: a sound at scene time t belongs one
 * frame earlier in the film.
 */
const FRAME_LEAD = 1 / FPS;

/** The voice-over's level on the voice bus: clearly over the bed and the music. */
const VOICEOVER_GAIN = 1.5;
/**
 * Real voices duck the bed and the music this much further than the babble
 * does: a line has to be understood, where the babble only had to be heard.
 */
const VOICEOVER_EXTRA_DUCK_DB = 4;

interface Film {
  readonly seconds: number;
  /** Seconds of film before the scene's clock starts. */
  readonly offset: number;
  readonly moments: readonly SoundMoment[];
  /** How loud a sound made by `who` at `t` is from the camera, 0 to 1. */
  readonly distance: (who: string | undefined, t: number) => number;
  /** Where `who` sits left to right, -1 to 1. */
  readonly pan: (who: string | undefined) => number;
}

/** A light pan per raccoon, so two voices are never in the same spot. */
function apartment(): Film {
  return {
    seconds: KITCHEN_3AM.seconds,
    offset: 0,
    moments: directedSound(KITCHEN_3AM, FILM_BEDS.apartment.surface),
    distance: () => 1,
    pan: panOf,
  };
}

/** Where the city film's lens is at `t`: the keys, straight between them. */
function lensAt(t: number): readonly [number, number, number] {
  const keys = CITY_FILM.keys;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const a = keys[i];
    const b = keys[i + 1];
    if (a !== undefined && b !== undefined && t <= b.t) {
      const u = Math.max(0, (t - a.t) / (b.t - a.t));
      return [
        a.pos[0] + (b.pos[0] - a.pos[0]) * u,
        a.pos[1] + (b.pos[1] - a.pos[1]) * u,
        a.pos[2] + (b.pos[2] - a.pos[2]) * u,
      ];
    }
  }
  return keys[keys.length - 1]?.pos ?? [0, 0, 0];
}

function city(): Film {
  const laid = layBeats(STREET_SCENE.beats, { cast: STREET_SCENE.roles, level: 0 });
  const blocking = blockScene(
    laid.directions,
    STREET_SCENE,
    { objects: [], rooms: [] },
    laid.endMs,
    STREET_SCENE.ice.slideM,
  );
  const offset = CITY_FILM.storyFromS;
  return {
    seconds: CITY_FILM.seconds,
    offset,
    moments: stagedSound(blocking, laid.directions, FILM_BEDS.city.surface),
    distance: (who, t) => {
      if (who === undefined) return 1;
      const actor = poseAt(blocking, (t - offset) * 1000).actors.find((a) => a.id === who);
      if (actor === undefined) return 1;
      const lens = lensAt(t);
      const metres = Math.hypot(actor.x - lens[0], 0.5 - lens[1], actor.z - lens[2]);
      return Math.min(1, Math.max(0.25, 5 / metres));
    },
    pan: panOf,
  };
}

/** The showcase, run frame by frame: a sound wherever a clip starts or a foot falls. */
function characters(): Film {
  const seconds = 30;
  const cast = Object.fromEntries(
    WHO.map((who): [string, Motion] => [who, { x: 0, z: 0, facing: 0, speed: 0, action: null }]),
  ) as Record<(typeof WHO)[number], Motion>;
  const duets = newDuets();
  const started = new Set<string>();
  const was = new Map<string, string | null>();
  const stride = new Map<string, number>();
  const moments: CueMoment[] = [];
  const dt = 1 / FPS;
  for (let frame = 1; frame <= seconds * FPS; frame += 1) {
    const t = frame * dt;
    runShowcase(t, dt, cast, duets, started);
    for (const who of WHO) {
      const m = cast[who];
      const playing = m.clip ?? m.action ?? null;
      if (playing !== (was.get(who) ?? null) && playing !== null) {
        const hits = clipCues(playing);
        hits.forEach((hit, i) =>
          moments.push({
            kind: 'cue',
            at: t + hit.at,
            sound: hit.sound,
            gain: hit.gain ?? 1,
            take: i,
            who: CAST[who],
          }),
        );
      }
      was.set(who, playing);
      const travelled = (stride.get(who) ?? 0) + m.speed * dt;
      if (m.speed > 0.15 && travelled >= 0.42) {
        moments.push({
          kind: 'cue',
          at: t,
          sound: 'stepWood',
          gain: 1,
          take: frame,
          who: CAST[who],
        });
        stride.set(who, 0);
      } else {
        stride.set(who, m.speed > 0.15 ? travelled : 0.3);
      }
    }
  }
  return { seconds, offset: 0, moments, distance: () => 0.9, pan: panOf };
}

/** A clip's cues by its name as the rig holds it. */
function clipCues(clip: string): readonly CueHit[] {
  return CLIP_CUES[clip as StageClip] ?? [];
}

/* ------------------------------------------------------------- sounds */

const decoded = new Map<string, Float32Array>();

/** A file from the game's library, decoded once, at a playback rate. */
function file(name: string, rate = 1): Float32Array {
  const key = `${name}@${String(rate)}`;
  const hit = decoded.get(key);
  if (hit !== undefined) return hit;
  const raw = readMono(join(AUDIO, `${name}.mp3`), RATE, FFMPEG);
  const out = rate === 1 ? raw : resample(raw, rate);
  decoded.set(key, out);
  return out;
}

/** Played faster or slower: higher and shorter, or lower and longer. */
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

function cueSamples(id: CueSoundId, take: number): Float32Array {
  const def = CUE_SOUNDS[id];
  if ('synth' in def) {
    const key = `synth:${def.synth}#${String(take % 4)}`;
    const hit = decoded.get(key);
    if (hit !== undefined) return hit;
    const made = renderSynth(def.synth, RATE, take);
    const out = def.rate === undefined ? made : resample(made, def.rate);
    decoded.set(key, out);
    return out;
  }
  const name = def.takes === undefined ? def.file : `${def.file}-${String((take % def.takes) + 1)}`;
  return file(name, def.rate ?? 1);
}

/* ---------------------------------------------------------------- mix */

class Stereo {
  readonly left: Float32Array;
  readonly right: Float32Array;
  constructor(frames: number) {
    this.left = new Float32Array(frames);
    this.right = new Float32Array(frames);
  }
  /** Adds mono samples at `seconds`, panned. */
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

/** A recording looped to fill the film, the seam crossfaded, left and right offset for width. */
function bedLayer(layer: BedLayer, frames: number, into: Stereo, music: Stereo | null): void {
  if (layer.music !== undefined) {
    const made = renderMusic(layer.music, frames / RATE, RATE);
    const target = music ?? into;
    target.add(made.left, 0, layer.gain, -1);
    target.add(made.right, 0, layer.gain, 1);
    return;
  }
  if (layer.file === undefined) return;
  let source = file(layer.file, layer.rate ?? 1);
  if (layer.lowpassHz !== undefined) {
    const low = new Biquad('lowpass', RATE, layer.lowpassHz);
    const filtered = new Float32Array(source.length);
    for (let i = 0; i < source.length; i += 1) filtered[i] = low.step(source[i] ?? 0);
    source = filtered;
  }
  const looped = (start: number): Float32Array => {
    const out = new Float32Array(frames);
    const fade = Math.min(Math.floor(RATE * 0.8), Math.floor(source.length / 4));
    const period = source.length - fade;
    for (let i = 0; i < frames; i += 1) {
      const x = (i + start) % period;
      let s = source[x] ?? 0;
      if (x < fade && i + start >= period) {
        const k = x / fade;
        s = s * k + (source[x + period] ?? 0) * (1 - k);
      }
      out[i] = s;
    }
    return out;
  };
  const offset = Math.floor((layer.offset ?? 0) * RATE);
  into.add(looped(offset), 0, layer.gain, -0.7);
  into.add(looped(offset + Math.floor(source.length * 0.37)), 0, layer.gain, 0.7);
}

/** How much of a voice is sounding: a smoothed level, 0 to 1. */
function voiceEnvelope(voice: Stereo): Float32Array {
  const out = new Float32Array(voice.left.length);
  const attack = 1 - Math.exp(-1 / (RATE * 0.04));
  const release = 1 - Math.exp(-1 / (RATE * 0.45));
  let level = 0;
  for (let i = 0; i < out.length; i += 1) {
    const x = Math.abs(voice.left[i] ?? 0) + Math.abs(voice.right[i] ?? 0);
    level += (x - level) * (x > level ? attack : release);
    out[i] = Math.min(1, level / 0.05);
  }
  return out;
}

function duck(bus: Stereo, envelope: Float32Array, db: number): void {
  const floor = 10 ** (-db / 20);
  for (let i = 0; i < envelope.length; i += 1) {
    const g = 1 - (1 - floor) * (envelope[i] ?? 0);
    bus.left[i] = (bus.left[i] ?? 0) * g;
    bus.right[i] = (bus.right[i] ?? 0) * g;
  }
}

function fadeEnds(bus: Stereo, inS: number, outS: number): void {
  const n = bus.left.length;
  for (let i = 0; i < n; i += 1) {
    const k = Math.min(1, i / (inS * RATE), (n - 1 - i) / (outS * RATE));
    bus.left[i] = (bus.left[i] ?? 0) * k;
    bus.right[i] = (bus.right[i] ?? 0) * k;
  }
}

function mixFilm(id: FilmId, film: Film, voiceover: readonly Placement[] | null): Stereo {
  const bed: FilmBed = FILM_BEDS[id];
  const frames = Math.round(film.seconds * RATE);
  const ambience = new Stereo(frames);
  const music = new Stereo(frames);
  const effects = new Stereo(frames);
  const voices = new Stereo(frames);
  for (const layer of bed.ambience) bedLayer(layer, frames, ambience, null);
  bedLayer(bed.music, frames, music, music);
  if (id === 'city') {
    CITY_GUSTS.forEach((at) =>
      ambience.add(file('wind-gust'), at, 0.35, at % 2 === 0 ? -0.4 : 0.4),
    );
  }
  for (const moment of film.moments) {
    const at = moment.at + film.offset - FRAME_LEAD;
    if (at < 0 || at >= film.seconds) continue;
    if (moment.kind === 'voice') {
      if (voiceover !== null) continue;
      const samples = renderVoice(
        {
          text: moment.text,
          tone: moment.tone,
          voice: VOICES[moment.who],
          mood: moment.mood,
          maxSeconds: moment.maxSeconds,
          speaker: moment.who,
        },
        RATE,
      );
      voices.add(samples, at, 0.9, film.pan(moment.who));
      continue;
    }
    const def = CUE_SOUNDS[moment.sound];
    const gain = def.gain * moment.gain * film.distance(moment.who, at + FRAME_LEAD);
    effects.add(cueSamples(moment.sound, moment.take), at, gain, film.pan(moment.who));
  }
  for (const line of voiceover ?? []) {
    voices.add(
      line.samples,
      line.at + film.offset - FRAME_LEAD,
      VOICEOVER_GAIN,
      film.pan(line.who),
    );
  }
  /* The room the scene is in, on the voices and the effects: glue, not echo. */
  const space =
    id === 'city' ? { size: 1.6, damp: 0.5, wet: 0.08 } : { size: 0.7, damp: 0.4, wet: 0.16 };
  for (const bus of [voices, effects]) {
    const l = room(bus.left, RATE, { ...space, seed: 2 });
    const r = room(bus.right, RATE, { ...space, seed: 5 });
    bus.left.set(l);
    bus.right.set(r);
  }
  const envelope = voiceEnvelope(voices);
  const deeper = voiceover === null ? 0 : VOICEOVER_EXTRA_DUCK_DB;
  duck(music, envelope, bed.duckDb + deeper);
  duck(ambience, envelope, bed.ambienceDuckDb + deeper);
  fadeEnds(ambience, 1.2, 1.5);
  fadeEnds(music, 2, 2.5);
  const out = new Stereo(frames);
  for (const bus of [ambience, music, effects, voices]) {
    for (let i = 0; i < frames; i += 1) {
      out.left[i] = (out.left[i] ?? 0) + (bus.left[i] ?? 0);
      out.right[i] = (out.right[i] ?? 0) + (bus.right[i] ?? 0);
    }
  }
  return out;
}

/* ------------------------------------------------------- loudness, mux */

/** ffmpeg's loudness reading of a file: integrated LUFS, true peak and the rest. */
function measure(path: string, lufs: number): Record<string, string> {
  const run = spawnSync(
    FFMPEG,
    [
      '-hide_banner',
      '-i',
      path,
      '-af',
      `loudnorm=I=${String(lufs)}:TP=-1.5:LRA=11:print_format=json`,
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

/** Two-pass loudness normalisation to `lufs`, true peak under -1.5 dBTP. */
function loudnorm(input: string, output: string, lufs: number): void {
  const first = measure(input, lufs);
  const filter = [
    `loudnorm=I=${String(lufs)}:TP=-1.5:LRA=11`,
    `measured_I=${first['input_i'] ?? '-23'}`,
    `measured_TP=${first['input_tp'] ?? '-2'}`,
    `measured_LRA=${first['input_lra'] ?? '7'}`,
    `measured_thresh=${first['input_thresh'] ?? '-33'}`,
    `offset=${first['target_offset'] ?? '0'}`,
    'linear=true',
  ].join(':');
  execFileSync(FFMPEG, [
    '-v',
    'error',
    '-y',
    '-i',
    input,
    '-af',
    `${filter},aresample=${String(RATE)}`,
    '-c:a',
    'pcm_f32le',
    output,
  ]);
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
    '192k',
    '-shortest',
    '-movflags',
    '+faststart',
    temp,
  ]);
  renameSync(temp, video);
}

/** Each line's start, length and slot, and any that runs past its slot or into the next. */
function report(placed: readonly Placement[], missing: readonly string[], offset: number): void {
  placed.forEach((line, i) => {
    const seconds = line.samples.length / RATE;
    const next = placed[i + 1];
    const notes = [
      seconds > line.slot + 0.05 ? `over its ${line.slot.toFixed(1)} s slot` : '',
      next !== undefined && line.at + seconds > next.at ? `runs into ${next.id}` : '',
    ].filter((note) => note !== '');
    console.log(
      `${line.id.padEnd(16)} ${(line.at + offset).toFixed(2)} s  ${seconds.toFixed(2)} s  ` +
        `${line.lag >= 0 ? '+' : ''}${line.lag.toFixed(2)} s after its cue` +
        (notes.length === 0 ? '' : `  <- ${notes.join(', ')}`),
    );
  });
  if (missing.length > 0) console.log(`no take yet: ${missing.join(', ')}`);
}

/* --------------------------------------------------------------- main */

const id = process.argv[2] as FilmId | undefined;
if (id === undefined || !(id in FILM_BEDS)) {
  console.error(
    'Usage: tsx tools/audio/film-sound.ts apartment|city|characters [--wav out.wav] [--no-mux]',
  );
  process.exit(1);
}
const args = process.argv.slice(3);
const wavAt = args.indexOf('--wav');
const film = id === 'apartment' ? apartment() : id === 'city' ? city() : characters();
const work = mkdtempSync(join(tmpdir(), 'roomate-sound-'));
try {
  const asked = args.includes('--voiceover') && id !== 'characters';
  const voiceover = asked
    ? placeVoiceover(id, film.moments, VOICEOVER, readPicks(PICKS), RATE, FFMPEG)
    : null;
  if (voiceover !== null) report(voiceover.placed, voiceover.missing, film.offset);
  const mixed = mixFilm(id, film, voiceover === null ? null : voiceover.placed);
  const raw = join(work, 'raw.wav');
  writeWav(raw, RATE, [mixed.left, mixed.right]);
  const named = wavAt === -1 ? undefined : args[wavAt + 1];
  const levelled = named ?? join(work, 'mix.wav');
  loudnorm(raw, levelled, FILM_BEDS[id].lufs);
  const level = measure(levelled, FILM_BEDS[id].lufs);
  const voices = film.moments.filter((m) => m.kind === 'voice').length;
  console.log(
    `${id}: ${String(film.moments.length - voices)} cues, ${String(voices)} lines, ` +
      `${level['input_i'] ?? '?'} LUFS, true peak ${level['input_tp'] ?? '?'} dBTP`,
  );
  if (args.includes('--list')) {
    for (const m of film.moments) {
      const at = (m.at + film.offset).toFixed(2);
      console.log(
        m.kind === 'voice'
          ? `${at} voice ${m.who} ${m.mood} "${m.text}"`
          : `${at} ${m.sound} ${m.who ?? ''}`,
      );
    }
  }
  if (!args.includes('--no-mux')) {
    mux(join(FILMS, `${id}.mp4`), levelled);
    console.log(`muxed into docs/screens/style-frames/${id}.mp4`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
