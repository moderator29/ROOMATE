/**
 * A film's sound, laid by the same frames as its picture: each piece's beds
 * and one-offs, the voices at the second their mouths open, and the music
 * under them, which steps back while anybody speaks. Finished at -14 LUFS
 * with no peak over -1 dBTP, and measured again on the finished file.
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { renderMusic } from '../../apps/client/src/audio/synth/music.ts';
import { cleanTake } from '../audio/voiceover.ts';
import { readMono, writeWav } from '../audio/wav.ts';
import type { FilmEdit, Piece } from './edit.ts';
import { FPS, type SoundCue } from './shot.ts';
import { FFMPEG } from './verdict.ts';

export const RATE = 48_000;
const LIBRARY = 'assets/library/voiceover';
const VOICES = resolve(LIBRARY);
const AUDIO = resolve('apps/client/public/assets/audio');

/** What music and beds keep of themselves under a voice. */
const MUSIC_UNDER = 0.32;
const BED_UNDER = 0.6;
/** Seconds the music takes to step back, and to come back. */
const DOWN = 0.12;
const UP = 0.5;
/** Seconds a bed crosses over at a hard cut: too short to hear as a fade, long enough not to click. */
const EDGE = 0.06;
const LOUDNESS = -14;
const PEAK = -1;

const db = (gain = 0): number => 10 ** (gain / 20);

/** A sound by its name: a voice by its id, a game sound by its name, or a file from the root. */
function read(cue: { readonly file: string; readonly voice?: boolean }): Float32Array {
  if (cue.voice === true && (!cue.file.includes('/') || cue.file.startsWith(LIBRARY))) {
    /* The same cleaning and level the mouths were measured on (`pnpm voiceover:lips`). */
    const take = cleanTake(VOICES, basename(cue.file, '.mp3'), RATE, FFMPEG);
    if (take === null) throw new Error(`No voice take ${cue.file} in ${VOICES}`);
    return take;
  }
  const path = [resolve(cue.file), join(AUDIO, `${cue.file}.mp3`)].find((p) => existsSync(p));
  if (path === undefined) throw new Error(`No sound called ${cue.file}`);
  return readMono(path, RATE, FFMPEG);
}

/** How far the music is pushed down, 0 not at all to 1 all the way, by the voices alone. */
export function ducking(voice: Float32Array, rate: number): Float32Array {
  const out = new Float32Array(voice.length);
  const hold = Math.round(rate * 0.18);
  let quiet = hold;
  let at = 0;
  for (let i = 0; i < voice.length; i += 1) {
    quiet = Math.abs(voice[i] ?? 0) > 0.02 ? 0 : quiet + 1;
    const want = quiet < hold ? 1 : 0;
    at += (want - at) / (rate * (want > at ? DOWN : UP) * 0.35);
    out[i] = at;
  }
  return out;
}

export interface Laid {
  readonly left: Float32Array;
  readonly right: Float32Array;
  /** Cues that found no room before the film ended, or were cut off by it. */
  readonly said: readonly string[];
}

export function lay(edit: FilmEdit, list: readonly Piece[], end: number, frames: number): Laid {
  const n = Math.round((frames / FPS) * RATE);
  const voice = new Float32Array(n);
  const beds = new Float32Array(n);
  const once = new Float32Array(n);
  const said: string[] = [];
  const cache = new Map<string, Float32Array>();
  const get = (cue: { readonly file: string; readonly voice?: boolean }): Float32Array => {
    const key = `${cue.file} ${String(cue.voice === true)}`;
    const found = cache.get(key) ?? read(cue);
    cache.set(key, found);
    return found;
  };
  /* `skip` is seconds of the take before the piece starts; `start` and `span` the piece's own. */
  const place = (cues: readonly SoundCue[], start: number, span: number, skip: number): void => {
    for (const cue of cues) {
      const clip = get(cue);
      const gain = db(cue.gain);
      if (cue.bed === true) {
        const first = Math.round(Math.max(start, start + cue.t - skip) * RATE);
        const last = Math.min(n, Math.round((start + span + EDGE) * RATE));
        const edge = EDGE * RATE;
        for (let i = first; i < last; i += 1) {
          const from = i - first + Math.round(Math.max(0, skip - cue.t) * RATE);
          const fade = Math.min(1, (i - first) / edge, (last - i) / edge);
          beds[i] = (beds[i] ?? 0) + (clip[from % clip.length] ?? 0) * gain * fade;
        }
        continue;
      }
      const at = start + cue.t - skip;
      /* A one-off belongs to the piece its moment is in; a voice may run on over the join. */
      if (cue.t < skip - 1e-6 || at >= start + span) continue;
      const to = cue.voice === true ? voice : once;
      const from = Math.round(at * RATE);
      if (from + clip.length > n) said.push(`${cue.file} is cut off by the end of the film`);
      if (cue.voice === true && clash(voice, from, clip.length))
        said.push(`${cue.file} at ${at.toFixed(2)} s speaks over the voice before it`);
      for (let i = 0; i < clip.length && from + i < n; i += 1)
        to[from + i] = (to[from + i] ?? 0) + (clip[i] ?? 0) * gain;
    }
  };
  for (const piece of list) {
    const { cut, shot } = piece;
    const start = piece.at / FPS;
    const span = piece.length / FPS;
    if (cut.mute !== true && cut.print === undefined)
      place(shot.sounds ?? [], start, span, piece.from / FPS);
    place(cut.sounds ?? [], start, span, 0);
  }
  place(edit.end.sounds ?? [], end / FPS, edit.end.seconds, 0);

  const down = ducking(voice, RATE);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const under = 1 - (1 - BED_UNDER) * (down[i] ?? 0);
    /* The beds lean a little apart: the same place, heard with two ears. */
    const late = beds[Math.max(0, i - 420)] ?? 0;
    const mid = (voice[i] ?? 0) + (once[i] ?? 0);
    left[i] = mid + (beds[i] ?? 0) * under;
    right[i] = mid + (0.55 * (beds[i] ?? 0) + 0.45 * late) * under;
  }
  for (const track of edit.music) {
    const until = Math.min(track.until ?? n / RATE, n / RATE);
    const from = Math.round(track.t * RATE);
    const length = Math.round((until - track.t) * RATE);
    const skip = Math.round((track.from ?? 0) * RATE);
    const [l, r] = track.file.startsWith('synth:')
      ? synth(track.file.slice(6), (length + skip) / RATE)
      : stereo(track.file);
    for (let i = 0; i < length && from + i < n; i += 1) {
      const t = i / RATE;
      const fade = Math.min(1, (t + 0.02) / 0.4, (length / RATE - t) / 1.4);
      const gain = db(track.gain) * fade * (1 - (1 - MUSIC_UNDER) * (down[from + i] ?? 0));
      left[from + i] = (left[from + i] ?? 0) + (l[(i + skip) % l.length] ?? 0) * gain;
      right[from + i] = (right[from + i] ?? 0) + (r[(i + skip) % r.length] ?? 0) * gain;
    }
  }
  return { left, right, said };
}

/** Whether somebody is already speaking for more than a breath of this stretch. */
function clash(voice: Float32Array, from: number, length: number): boolean {
  let loud = 0;
  for (let i = from; i < from + length && i < voice.length; i += 1)
    if (Math.abs(voice[i] ?? 0) > 0.03) loud += 1;
  return loud > RATE * 0.05;
}

function synth(theme: string, seconds: number): readonly [Float32Array, Float32Array] {
  if (theme !== 'night') throw new Error(`The game has no written music called ${theme} for films`);
  const { left, right } = renderMusic(theme, seconds, RATE);
  return [left, right];
}

function stereo(file: string): readonly [Float32Array, Float32Array] {
  const path = [resolve(file), join(AUDIO, `${file}.mp3`)].find((p) => existsSync(p));
  if (path === undefined) throw new Error(`No music called ${file}`);
  /* Asked for as two channels first: a tune recorded in one has no left to take, and came out silent. */
  const side = (c: number): Float32Array =>
    readMono(path, RATE, FFMPEG, `aformat=channel_layouts=stereo,pan=mono|c0=c${String(c)}`);
  return [side(0), side(1)];
}

interface Heard {
  readonly loudness: number;
  readonly peak: number;
}

/** What a finished file measures, by the broadcast rule (EBU R128). */
export function hear(file: string): Heard {
  const said = execFileSync(
    'sh',
    ['-c', `${FFMPEG} -hide_banner -i "$1" -af ebur128=peak=true -f null - 2>&1`, 'sh', file],
    { encoding: 'utf8', maxBuffer: 1 << 28 },
  );
  const end = said.slice(said.lastIndexOf('Summary:'));
  return {
    loudness: Number(/I:\s+(-?[\d.]+) LUFS/.exec(end)?.[1]),
    peak: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(end)?.[1]),
  };
}

/** Lays picture and sound together at the film's loudness; says what the finished file measures. */
export function finish(picture: string, laid: Laid, wav: string, out: string): Heard {
  writeWav(wav, RATE, [laid.left, laid.right]);
  let gain = LOUDNESS - hear(wav).loudness;
  /* The limiter takes the tops off, which takes a little loudness: put it back, twice at most. */
  for (let pass = 0; ; pass += 1) {
    execFileSync(FFMPEG, [
      ...['-v', 'error', '-y', '-i', picture, '-i', wav, '-map', '0:v:0', '-map', '1:a:0'],
      ...['-c:v', 'copy', '-af'],
      `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=${db(PEAK - 0.8).toFixed(4)}:attack=4:release=90:level=disabled,aresample=${String(RATE)}`,
      ...['-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out],
    ]);
    const heard = hear(out);
    if (Math.abs(heard.loudness - LOUDNESS) <= 0.3 || pass === 2) return heard;
    gain += LOUDNESS - heard.loudness;
  }
}
