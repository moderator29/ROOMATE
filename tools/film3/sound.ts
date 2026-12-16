/**
 * Film 3's soundtrack, built offline and laid into the picture:
 *
 *   npx tsx tools/film3/sound.ts --picture film3-picture.mp4 --out film3-take-off.mp4 [--wav mix.wav]
 *
 * - The voice-over: each of the script's lines (`TAKE_OFF_LINES`), the
 *   picked take cleaned and levelled the way every film's is
 *   (`tools/audio/voiceover.ts`), a breath after its caption lands.
 * - The airport's own voices: the hall's announcements and the tower's
 *   radio (`airportRadio.ts`, the takes the game plays), through a tannoy
 *   and a radio, in gaps between the lines.
 * - The raccoons' extras: the strain, the tail, the munch, the snore, the
 *   whoop, the hiss of a tomato landing in snow.
 * - Ambience for each place (the home city in sleet: rain with the hush of snow) and foley on the picture's moments, from the
 *   game's own sound library (`apps/client/public/assets/audio`).
 * - The music, built here in code: one sunny, plucked theme with a light
 *   kit, quiet at home, lifting once at the cut from snow to sunlight, and
 *   stopping dead for the punchline. Ducked under every voice.
 *
 * The mix is brought to -14 LUFS with true peaks under -1 dBTP (ffmpeg's
 * loudnorm, two passes) and muxed as AAC 192k; the picture is copied.
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TAKE_OFF_LINES,
  TAKE_OFF_SECONDS,
  TAKE_OFF_TITLES,
  takeOffLineSeconds,
} from '../../packages/content/src/index.ts';
import { Biquad, decay, room, seedOf, seeded } from '../../apps/client/src/audio/synth/dsp.ts';
import { renderMusic } from '../../apps/client/src/audio/synth/music.ts';
import { CLEAN, VOICEOVER_LEAD, cleanTake } from '../audio/voiceover.ts';
import { readMono, writeWav } from '../audio/wav.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const AUDIO = join(ROOT, 'apps/client/public/assets/audio');
const VOICEOVER = join(ROOT, 'assets/library/voiceover');
const FFMPEG = '/usr/bin/ffmpeg';
const RATE = 48_000;
const LENGTH = Math.round(TAKE_OFF_SECONDS * RATE);

type Track = Float32Array;
const track = (): Track => new Float32Array(LENGTH);

/** Adds `source` into `into` at `seconds`, times `gain`. */
function lay(into: Track, source: Float32Array, seconds: number, gain = 1): void {
  const start = Math.round(seconds * RATE);
  for (let i = 0; i < source.length; i += 1) {
    const j = start + i;
    if (j < 0 || j >= into.length) continue;
    into[j] = (into[j] ?? 0) + (source[i] ?? 0) * gain;
  }
}

/* ---------------------------------------------------------------- library */

const cache = new Map<string, Float32Array>();

function sound(name: string, filter?: string): Float32Array {
  const key = `${name}|${filter ?? ''}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const samples = readMono(join(AUDIO, `${name}.mp3`), RATE, FFMPEG, filter);
  cache.set(key, samples);
  return samples;
}

/** A loop laid end to end with short crossfades from `from` to `to`, faded at both ends. */
function bed(into: Track, name: string, from: number, to: number, gain: number, fade = 0.4): void {
  const loop = sound(name);
  const cross = Math.round(0.25 * RATE);
  const step = loop.length - cross;
  const start = Math.round(from * RATE);
  const end = Math.min(LENGTH, Math.round(to * RATE));
  const fadeN = Math.round(fade * RATE);
  for (let at = start; at < end; at += step) {
    for (let i = 0; i < loop.length && at + i < end; i += 1) {
      const j = at + i;
      const inEdge = at === start ? 1 : Math.min(1, i / cross);
      const outEdge = Math.min(1, (loop.length - i) / cross);
      const ends = Math.min(1, (j - start) / fadeN, (end - j) / fadeN);
      into[j] = (into[j] ?? 0) + (loop[i] ?? 0) * gain * inEdge * outEdge * Math.max(0, ends);
    }
  }
}

/* ------------------------------------------------------------------ voices */

interface Spoken {
  readonly from: number;
  readonly to: number;
}

/** The script's lines on the voice track; returns when each is heard. */
function voiceOver(voice: Track): Spoken[] {
  const heard: Spoken[] = [];
  for (const line of TAKE_OFF_LINES) {
    const take = cleanTake(VOICEOVER, line.id, RATE, FFMPEG);
    if (take === null) throw new Error(`No take for ${line.id}.`);
    const at = line.at + VOICEOVER_LEAD;
    lay(voice, take, at);
    heard.push({
      from: at,
      to: Math.max(at + take.length / RATE, line.at + takeOffLineSeconds(line)),
    });
  }
  return heard;
}

/** A raccoon's extra (a strain, a munch), levelled under the lines. */
function extra(voice: Track, id: string, at: number, gain = 0.8): void {
  const take = cleanTake(VOICEOVER, id, RATE, FFMPEG, gain);
  if (take === null) throw new Error(`No take for ${id}.`);
  lay(voice, take, at);
}

/** How much of an airport voice must be clear of the lines, seconds. */
const OPENING = 1.6;

/** The hall's tannoy: narrow, a touch of the hall's echo. */
const TANNOY = `${CLEAN},highpass=f=280,lowpass=f=3600,aecho=0.8:0.55:70|140:0.28|0.14`;
/** The tower on the radio: narrower still, a little grit. */
const RADIO = `${CLEAN},highpass=f=450,lowpass=f=2900,acompressor=threshold=-30dB:ratio=6:makeup=4`;

function airportVoice(into: Track, id: string, at: number, filter: string, gain: number): Spoken {
  const samples = readMono(join(VOICEOVER, `${id}.mp3`), RATE, FFMPEG, filter);
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  lay(into, samples, at, gain / Math.max(1e-6, peak));
  return { from: at, to: at + samples.length / RATE };
}

/* ------------------------------------------------------------------- music */

const BPM = 104;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const midi = (n: number): number => 440 * 2 ** ((n - 69) / 12);

/** I, V, vi, IV in C, two bars each: sunny and plain. */
const CHORDS: readonly (readonly number[])[] = [
  [60, 64, 67],
  [59, 62, 67],
  [57, 60, 64],
  [53, 57, 60],
];
const BASS = [36, 43, 45, 41];
/** The tune, one note a beat (0 a rest), over the four chords' eight bars. */
const TUNE = [
  76, 0, 74, 72, 67, 0, 72, 74, 74, 0, 72, 71, 67, 0, 0, 0, 72, 0, 71, 69, 64, 0, 69, 71, 72, 0, 71,
  69, 65, 0, 0, 0,
];

/**
 * How full the music is at film second `t`: 0 silent, 1 marimba and shaker,
 * 2 with bass, 3 with the kit, 4 the lift (the tune, up a tone).
 */
function intensity(t: number): number {
  if (t < 2.9) return 0;
  if (t < 6) return 0.6;
  if (t < 26) return 1;
  if (t < 59.2) return 2;
  if (t < 66.2) return 3;
  if (t < 101.2) return 2;
  if (t < 116.2) return 1;
  if (t < 126.4) return 2.5;
  /* The train out to the coast: the groove, under the yoghurt row. */
  if (t < 138.6) return 2;
  /* The lift: snow to sunlight. */
  if (t < 167.6) return 4;
  /* The stop: "Bro. You are a tomato." Nothing but the sea. */
  if (t < 171.8) return 0;
  if (t < 181.6) return 1;
  /* Home: the game's own winter music box takes over (`renderMusic('winter')`). */
  if (t < 192.15) return 0;
  /* The case bursts: the music stops a beat, then the end card's chord. */
  if (t < 194.0) return 0;
  return 1;
}

/** The return home, film seconds: the music box until the case bursts. */
const HOME_FROM = 181.6;
const HOME_TO = 192.15;
/** The music box against the film's own theme: it is rendered hot. */
const HOME_GAIN = 0.2;

/** Up a whole tone for the lift. */
const transposeAt = (t: number): number => (t >= 138.6 && t < 167.6 ? 2 : 0);

function marimba(into: Track, hz: number, at: number, gain: number): void {
  const start = Math.round(at * RATE);
  const n = Math.round(0.9 * RATE);
  for (let k = 0; k < n; k += 1) {
    const j = start + k;
    if (j < 0 || j >= into.length) continue;
    const t = k / RATE;
    const v =
      Math.sin(2 * Math.PI * hz * t) * decay(t, 0.42) +
      0.3 * Math.sin(2 * Math.PI * hz * 3.98 * t) * decay(t, 0.05) +
      0.12 * Math.sin(2 * Math.PI * hz * 10.1 * t) * decay(t, 0.015);
    into[j] = (into[j] ?? 0) + v * Math.min(1, t / 0.002) * gain;
  }
}

function bassNote(into: Track, hz: number, at: number, seconds: number, gain: number): void {
  const start = Math.round(at * RATE);
  const n = Math.round(seconds * RATE);
  for (let k = 0; k < n; k += 1) {
    const j = start + k;
    if (j < 0 || j >= into.length) continue;
    const t = k / RATE;
    const env = Math.min(1, t / 0.01) * decay(t, seconds * 0.9) * Math.min(1, (seconds - t) / 0.05);
    into[j] =
      (into[j] ?? 0) +
      (Math.sin(2 * Math.PI * hz * t) + 0.25 * Math.sin(4 * Math.PI * hz * t)) * env * gain;
  }
}

function noiseHit(
  into: Track,
  at: number,
  seconds: number,
  gain: number,
  kind: 'highpass' | 'bandpass',
  hz: number,
  seed: string,
): void {
  const rand = seeded(seedOf(seed));
  const f = new Biquad(kind, RATE, hz, kind === 'bandpass' ? 1.2 : 0.707);
  const start = Math.round(at * RATE);
  const n = Math.round(seconds * 4 * RATE);
  for (let k = 0; k < n; k += 1) {
    const j = start + k;
    if (j < 0 || j >= into.length) continue;
    const t = k / RATE;
    into[j] = (into[j] ?? 0) + f.step(rand() * 2 - 1) * decay(t, seconds) * gain;
  }
}

function kick(into: Track, at: number, gain: number): void {
  const start = Math.round(at * RATE);
  const n = Math.round(0.4 * RATE);
  let phase = 0;
  for (let k = 0; k < n; k += 1) {
    const j = start + k;
    if (j < 0 || j >= into.length) continue;
    const t = k / RATE;
    const hz = 45 + 85 * Math.exp(-t / 0.04);
    phase += (2 * Math.PI * hz) / RATE;
    into[j] = (into[j] ?? 0) + Math.sin(phase) * decay(t, 0.16) * gain;
  }
}

/** A soft held chord for the motto and the end card: detuned sines, slow in and out. */
function pad(
  into: Track,
  notes: readonly number[],
  at: number,
  seconds: number,
  gain: number,
): void {
  const start = Math.round(at * RATE);
  const n = Math.round(seconds * RATE);
  for (let k = 0; k < n; k += 1) {
    const j = start + k;
    if (j < 0 || j >= into.length) continue;
    const t = k / RATE;
    const env = Math.min(1, t / 0.8) * Math.min(1, (seconds - t) / 1.2);
    let v = 0;
    for (const note of notes) {
      const hz = midi(note);
      v += Math.sin(2 * Math.PI * hz * t) + 0.6 * Math.sin(2 * Math.PI * hz * 1.003 * t);
    }
    into[j] = (into[j] ?? 0) + (v / notes.length) * env * gain;
  }
}

function music(left: Track, right: Track): void {
  const bars = Math.ceil(TAKE_OFF_SECONDS / BAR);
  for (let b = 0; b < bars; b += 1) {
    const chordAt = Math.floor(b / 2) % CHORDS.length;
    for (let beat = 0; beat < 4; beat += 1) {
      for (let half = 0; half < 2; half += 1) {
        const at = b * BAR + beat * BEAT + half * (BEAT / 2);
        const level = intensity(at);
        if (level <= 0) continue;
        /* Never across a stop: nothing that would ring into it. */
        if (intensity(at + 0.25) <= 0) continue;
        const up = transposeAt(at);
        const chord = (CHORDS[chordAt] ?? []).map((n) => n + up);
        /* The marimba: the chord picked across the beat, left and right. */
        const pick = chord[(beat * 2 + half) % chord.length] ?? 60;
        const into = (beat + half) % 2 === 0 ? left : right;
        const other = into === left ? right : left;
        marimba(into, midi(pick + 12), at, 0.07 * Math.min(1, level));
        marimba(other, midi(pick + 12), at, 0.03 * Math.min(1, level));
        if (level >= 1) {
          noiseHit(
            left,
            at,
            0.025,
            0.018 * (half === 1 ? 1 : 0.6),
            'highpass',
            7000,
            `sh${String(at)}`,
          );
          noiseHit(
            right,
            at + 0.008,
            0.025,
            0.018 * (half === 1 ? 1 : 0.6),
            'highpass',
            7000,
            `sr${String(at)}`,
          );
        }
        if (half === 0 && level >= 2 && (beat === 0 || beat === 2)) {
          const root = (BASS[chordAt] ?? 36) + up;
          bassNote(left, midi(root + (beat === 2 ? 7 : 0)), at, BEAT * 1.8, 0.16);
          bassNote(right, midi(root + (beat === 2 ? 7 : 0)), at, BEAT * 1.8, 0.16);
        }
        if (half === 0 && level >= 3) {
          if (beat === 0 || beat === 2) {
            kick(left, at, 0.32);
            kick(right, at, 0.32);
          } else {
            noiseHit(left, at, 0.07, 0.07, 'bandpass', 1500, `cl${String(at)}`);
            noiseHit(right, at + 0.004, 0.07, 0.07, 'bandpass', 1700, `cr${String(at)}`);
          }
        }
        if (half === 0 && level >= 4) {
          const note = TUNE[(b % 8) * 4 + beat] ?? 0;
          if (note > 0) {
            marimba(left, midi(note + up + 12), at, 0.06);
            marimba(right, midi(note + up + 12), at + 0.012, 0.06);
          }
        }
      }
    }
  }
  /* Back in the sleet: the music box the game plays on the snowy Row, faded in on the cut. */
  const home = renderMusic('winter', HOME_TO - HOME_FROM, RATE);
  const homeL = new Float32Array(home.left.length);
  const homeR = new Float32Array(home.right.length);
  for (let i = 0; i < home.left.length; i += 1) {
    const t = i / RATE;
    const edge = Math.min(1, t / 0.8, (HOME_TO - HOME_FROM - t) / 0.25);
    homeL[i] = (home.left[i] ?? 0) * edge * HOME_GAIN;
    homeR[i] = (home.right[i] ?? 0) * edge * HOME_GAIN;
  }
  lay(left, homeL, HOME_FROM);
  lay(right, homeR, HOME_FROM);
  /* Held chords: under the motto, and the end card's last word. */
  pad(left, [60, 64, 67, 72], 2.9, 3.6, 0.05);
  pad(right, [60, 64, 67, 72], 2.9, 3.6, 0.05);
  pad(left, [48, 60, 64, 67, 72], 194.0, 6.0, 0.07);
  pad(right, [48, 60, 64, 67, 76], 194.0, 6.0, 0.07);
  marimba(left, midi(84), 194.05, 0.08);
  marimba(right, midi(79), 194.1, 0.06);
}

/* -------------------------------------------------------------- ambience */

function ambience(amb: Track): void {
  bed(amb, 'tone-room', 0, 26.2, 0.5);
  bed(amb, 'fridge-hum', 6, 26.2, 0.25);
  /* Sleet: rain on the flat's glass, then rain and the hush of snow on the Row. */
  bed(amb, 'tone-rain-glass', 0, 26.2, 0.35);
  bed(amb, 'tone-rain', 25.8, 59.4, 0.4);
  bed(amb, 'tone-snow-hush', 25.8, 41.6, 0.4);
  bed(amb, 'tone-rain', 181.4, 194.2, 0.45);
  bed(amb, 'tone-snow-hush', 181.4, 194.2, 0.4);
  bed(amb, 'tone-street', 25.8, 41.6, 0.55);
  bed(amb, 'wind-light', 25.8, 41.6, 0.35);
  bed(amb, 'car-drive', 41.0, 59.4, 0.45);
  bed(amb, 'tone-runway', 59.0, 66.6, 0.7);
  bed(amb, 'walla-in-busy', 66.0, 101.4, 0.55);
  bed(amb, 'ac-hum', 101.0, 116.4, 0.5);
  bed(amb, 'train-cabin', 101.0, 116.4, 0.3);
  bed(amb, 'tone-runway', 116.0, 126.6, 0.8);
  bed(amb, 'tone-waves', 138.4, 176.8, 0.7);
  bed(amb, 'gulls', 138.4, 176.8, 0.35);
  bed(amb, 'walla-out-sparse', 138.4, 176.8, 0.3);
  /* The train out: the platform, then the carriage at speed. */
  bed(amb, 'walla-out-sparse', 126.2, 128.7, 0.35);
  bed(amb, 'train-cabin', 128.3, 136.7, 0.4);
  bed(amb, 'train-run', 130.0, 136.0, 0.45);
  bed(amb, 'walla-out-sparse', 136.4, 138.8, 0.35);
  bed(amb, 'ac-hum', 176.4, 181.8, 0.5);
  bed(amb, 'tone-street', 181.4, 194.2, 0.55);
  bed(amb, 'wind-light', 181.4, 194.2, 0.4);
}

function foley(fx: Track): void {
  /* The hook: the bounces on the lid, the burst. */
  for (const at of [0.25, 0.62, 0.99, 1.36]) lay(fx, sound('cloth'), at, 0.5);
  lay(fx, sound('clatter'), 1.55, 0.7);
  lay(fx, sound('zip'), 1.5, 0.5);
  /* Packing: the zip that will not. */
  lay(fx, sound('zip'), 17.2, 0.45);
  lay(fx, sound('zip'), 18.7, 0.45);
  /*
   * The kerb, on the game's trip (`tripAt`, laid so the last door shuts at
   * 34.45 s): each door as its rider reaches it, each shut behind him, the
   * tail, five belt clicks, the key.
   */
  for (const at of [27.37, 28.07, 28.77, 29.47]) lay(fx, sound('car-door-open'), at, 0.5);
  for (const at of [31.62, 32.32, 33.02]) lay(fx, sound('car-door'), at, 0.55);
  lay(fx, sound('car-door'), 34.42, 0.75);
  lay(fx, sound('car-door-open'), 36.05, 0.4);
  lay(fx, sound('car-door'), 36.5, 0.6);
  for (const at of [36.7, 36.95, 37.2, 37.45, 37.7]) lay(fx, sound('latch'), at, 0.4);
  lay(fx, sound('car-start'), 38.95, 0.5);
  lay(fx, sound('car-pull-away'), 41.3, 0.45);
  /* The satnav gives up. */
  lay(fx, sound('notice-chime'), 51.7, 0.35);
  /* The airport: the boards, the desk, the X-ray, the gate. */
  lay(fx, sound('board-flap'), 66.5, 0.5);
  lay(fx, sound('board-flap'), 68.4, 0.35);
  lay(fx, sound('switch'), 73.4, 0.6);
  lay(fx, sound('ticket-print'), 74.2, 0.45);
  lay(fx, sound('monitor-beep'), 79.5, 0.5);
  lay(fx, sound('monitor-beep'), 79.75, 0.5);
  lay(fx, sound('switch'), 95.9, 0.6);
  lay(fx, sound('notice-chime'), 96.0, 0.35);
  /* The cabin: the chime, the bin, the blind war. */
  lay(fx, sound('call-chime'), 105.95, 0.4);
  /* Boarding: the crew's hello at the door, the belt's click. */
  lay(fx, sound('latch'), 105.69, 0.55);
  for (const at of [112.45, 114.55, 115.45]) lay(fx, sound('blind'), at, 0.7);
  /* The photo presses. */
  for (const at of [153.8, 154.7, 155.5, 156.3, 157.1, 157.8]) lay(fx, sound('switch'), at, 0.55);
  /* The tram at the halt: its bell, then away. */
  /* The train: the chime and the doors, the sit, the brakes, the doors behind him. */
  lay(fx, sound('train-door-chime'), 126.45, 0.4);
  lay(fx, sound('slide-open'), 126.65, 0.45);
  lay(fx, sound('sit'), 128.65, 0.5);
  lay(fx, sound('train-brakes'), 135.7, 0.45);
  lay(fx, sound('train-door-chime'), 137.8, 0.3);
  lay(fx, sound('bus-bell'), 161.0, 0.4);
  lay(fx, sound('tram-pass'), 161.6, 0.5);
  /* Home: a tomato into the snow, the case on the step, again. */
  lay(fx, sound('cloth'), 185.3, 0.7);
  lay(fx, sound('splash', 'lowpass=f=900'), 185.32, 0.35);
  lay(fx, sound('cloth'), 191.4, 0.5);
  lay(fx, sound('clatter'), 192.15, 0.75);
  lay(fx, sound('zip'), 192.1, 0.5);
  /* A key turning on every title. */
  for (const title of TAKE_OFF_TITLES) lay(fx, sound('lock'), title.at, 0.45);
  lay(fx, sound('lock'), 2.9, 0.4);
  lay(fx, sound('lock'), 194.0, 0.4);
}

/* -------------------------------------------------------------------- mix */

/** The music bus, against the voices: about ten decibels under a line before the duck. */
const MUSIC = 2.4;

/** How much of the voice is speaking at each sample, smoothed: what the ducking follows. */
function envelope(voice: Track): Float32Array {
  const out = new Float32Array(voice.length);
  const attack = Math.exp(-1 / (0.04 * RATE));
  const release = Math.exp(-1 / (0.35 * RATE));
  let e = 0;
  for (let i = 0; i < voice.length; i += 1) {
    const x = Math.min(1, Math.abs(voice[i] ?? 0) * 8);
    e = x > e ? attack * e + (1 - attack) * x : release * e + (1 - release) * x;
    out[i] = e;
  }
  return out;
}

function loudnorm(input: string, output: string, picture: string): void {
  const target = 'I=-14:TP=-1.5:LRA=11';
  const measured = execFileSync(
    'bash',
    [
      '-c',
      `${FFMPEG} -hide_banner -i "${input}" -af loudnorm=${target}:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p'`,
    ],
    { encoding: 'utf8' },
  );
  const m = JSON.parse(measured) as Record<string, string>;
  const second = [
    target,
    `measured_I=${m['input_i'] ?? '-14'}`,
    `measured_TP=${m['input_tp'] ?? '-1'}`,
    `measured_LRA=${m['input_lra'] ?? '7'}`,
    `measured_thresh=${m['input_thresh'] ?? '-24'}`,
    `offset=${m['target_offset'] ?? '0'}`,
    'linear=true',
  ].join(':');
  execFileSync(FFMPEG, [
    '-v',
    'error',
    '-y',
    '-i',
    picture,
    '-i',
    input,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-af',
    `loudnorm=${second},aresample=48000`,
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-shortest',
    '-movflags',
    '+faststart',
    output,
  ]);
}

function main(): void {
  const args = process.argv.slice(2);
  const option = (name: string): string | undefined => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const picture = option('picture');
  const out = option('out');
  if (picture === undefined || out === undefined) {
    throw new Error('Usage: sound.ts --picture <picture.mp4> --out <film.mp4> [--wav mix.wav]');
  }

  const voice = track();
  const heard = voiceOver(voice);
  extra(voice, 'gymbro-strain', 0.15, 0.7);
  extra(voice, 'freeloader-ow', 34.5, 0.9);
  extra(voice, 'freeloader-munch', 84.6, 0.6);
  extra(voice, 'nightowl-snore', 86.3, 0.6);
  extra(voice, 'boss-whoo', 122.7, 0.8);
  extra(voice, 'boss-laugh', 172.5, 0.6);
  extra(voice, 'freeloader-hiss', 185.35, 0.8);
  extra(voice, 'billpayer-sigh', 193.15, 0.7);

  /* The airport's own voices, each in a gap between the lines. */
  const pa = track();
  const busy = (from: number, to: number): boolean =>
    heard.some((h) => h.from < to + 0.2 && h.to > from - 0.2);
  const tryAt = (id: string, at: number, filter: string, gain: number): void => {
    /* Its opening words in the clear; the rest may run on under a line, ducked. */
    /* The first clear moment within three seconds of its mark. */
    for (let late = 0; late <= 3; late += 0.25) {
      if (!busy(at + late, at + late + OPENING)) {
        airportVoice(pa, id, at + late, filter, gain);
        return;
      }
    }
    console.log(`skipped ${id} at ${String(at)}: a line is speaking`);
  };
  tryAt('ATC-06', 59.5, RADIO, 0.32);
  tryAt('ANN-05', 66.25, TANNOY, 0.2);
  /* After the X-ray found the sandwich. */
  tryAt('ANN-07', 86.05, TANNOY, 0.24);
  /* The film's own calls: the gate boarding Flight 3B, then the cabin crew before take-off. */
  tryAt('F3-PA-gate', 101.4, TANNOY, 0.24);
  tryAt('F3-PA-crew', 116.0, TANNOY, 0.22);
  tryAt('ATC-07', 123.25, RADIO, 0.3);
  const paHeard = envelope(pa);

  const amb = track();
  ambience(amb);
  const fx = track();
  foley(fx);
  const left = track();
  const right = track();
  music(left, right);

  const duck = envelope(voice);
  const mixL = track();
  const mixR = track();
  const wetL = room(left, RATE, { size: 0.6, damp: 0.4, wet: 0.18, seed: 3 });
  const wetR = room(right, RATE, { size: 0.6, damp: 0.4, wet: 0.18, seed: 5 });
  for (let i = 0; i < LENGTH; i += 1) {
    const d = duck[i] ?? 0;
    const p = paHeard[i] ?? 0;
    const musicGain = 1 - 0.62 * d - 0.3 * p;
    const ambGain = 1 - 0.45 * d - 0.25 * p;
    const v = (voice[i] ?? 0) + (pa[i] ?? 0) * (1 - 0.7 * d);
    const a = (amb[i] ?? 0) * 0.24 * ambGain;
    const f = (fx[i] ?? 0) * 0.5;
    mixL[i] = v + a + f + (wetL[i] ?? 0) * MUSIC * musicGain;
    mixR[i] = v + a + f + (wetR[i] ?? 0) * MUSIC * musicGain;
  }

  const dir = mkdtempSync(join(tmpdir(), 'roomate-film3-sound-'));
  try {
    const wav = option('wav') ?? join(dir, 'mix.wav');
    writeWav(resolve(wav), RATE, [mixL, mixR]);
    loudnorm(resolve(wav), resolve(out), resolve(picture));
    console.log(`wrote ${out}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

main();
