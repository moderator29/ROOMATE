/**
 * The pitch films' real voice-over, laid in place of the babble
 * (`film-sound.ts --voiceover`).
 *
 * Each line is the chosen take under `assets/library/voiceover/<id>.mp3`
 * (`tools/voiceover/picks.json` says which take and why). It is cleaned the
 * same way every time: the silence either side trimmed, the rumble under
 * 90 Hz taken off, a gentle compressor, then levelled so every raccoon sits
 * at the same height in the mix. A line starts as its bubble appears; an
 * extra (the Gym Bro's oof, the gasp, the munch, the laugh) lands on the cue
 * it belongs to.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CueMoment, SoundMoment } from '../../apps/client/src/comedy/sound/timeline.ts';
import { EXTRAS, LINES, takeOf, type FilmName, type ScriptExtra } from '../voiceover/script.ts';
import { readMono } from './wav.ts';

/** Rumble off, the silence either side trimmed, a gentle compressor. */
export const CLEAN = [
  'highpass=f=90',
  'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.02:detection=peak',
  'areverse',
  'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.06:detection=peak',
  'areverse',
  'acompressor=threshold=-24dB:ratio=3:attack=5:release=120:makeup=1',
].join(',');

/** Which take was picked for each line, 1-based, and why (`tools/voiceover/picks.json`). */
export interface Pick {
  readonly take: number;
  readonly why: string;
}

export function readPicks(path: string): Readonly<Record<string, Pick>> {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Record<string, Pick>) : {};
}

/** Speech level every line is brought to, RMS over its voiced frames. */
const SPEECH_RMS = 0.12;
/** A whisper stays a whisper; an extra sits under the lines. */
const WHISPER = 0.7;
const EXTRA = 0.8;
/** The voice starts a breath after the bubble lands, never before it. */
export const VOICEOVER_LEAD = 0.08;

export interface Placement {
  readonly id: string;
  readonly who: string;
  /** Scene seconds. */
  readonly at: number;
  readonly samples: Float32Array;
  /** The slot the script gives it, seconds. */
  readonly slot: number;
  /** How far after its bubble it starts, seconds: more than the lead when the line before ran long. */
  readonly lag: number;
}

/** Silence kept between two raccoons' lines, and between one raccoon's own two lines. */
const TURN_GAP = 0.12;
const OWN_GAP = 0.06;
/** The longest a line may wait after its bubble before the line ahead of it moves up instead. */
const MAX_LAG = 0.4;
/** The furthest a line may start ahead of its own bubble: a breath, no more. */
const PRELAP = 0.25;
/** How far ahead of its cue an extra may move to keep out of a line's way, seconds. */
const EXTRA_EARLY = 0.4;

function voicedRms(samples: Float32Array, rate: number): number {
  const frame = Math.round(rate * 0.02);
  const levels: number[] = [];
  for (let i = 0; i + frame <= samples.length; i += frame) {
    let sum = 0;
    for (let j = i; j < i + frame; j += 1) sum += (samples[j] ?? 0) ** 2;
    levels.push(sum / frame);
  }
  const top = Math.max(...levels, 1e-12);
  const voiced = levels.filter((level) => level > top / 1000);
  return Math.sqrt(voiced.reduce((a, b) => a + b, 0) / Math.max(1, voiced.length));
}

/** A take, cleaned and levelled, or null when it has not been picked yet. */
export function cleanTake(
  dir: string,
  id: string,
  rate: number,
  ffmpeg: string,
  scale = 1,
): Float32Array | null {
  const path = join(dir, `${id}.mp3`);
  if (!existsSync(path)) return null;
  const samples = readMono(path, rate, ffmpeg, CLEAN);
  const gain = (SPEECH_RMS * scale) / Math.max(1e-6, voicedRms(samples, rate));
  const fadeIn = Math.round(rate * 0.008);
  const fadeOut = Math.round(rate * 0.04);
  for (let i = 0; i < samples.length; i += 1) {
    const edge = Math.min(1, i / fadeIn, (samples.length - 1 - i) / fadeOut);
    const x = (samples[i] ?? 0) * gain * edge;
    samples[i] =
      Math.abs(x) < 0.9 ? x : Math.sign(x) * (0.9 + 0.1 * Math.tanh((Math.abs(x) - 0.9) * 10));
  }
  return samples;
}

/** Where an extra lands, from the cues of the film's own timeline. */
function anchorOf(extra: ScriptExtra, moments: readonly SoundMoment[]): number | null {
  const cues = moments.filter((m): m is CueMoment => m.kind === 'cue');
  switch (extra.anchor) {
    case 'gymbro-lands':
      return cues.find((m) => m.sound === 'thud' && m.who === 'gymbro')?.at ?? null;
    case 'caught':
      return cues.find((m) => m.sound === 'stingCatch')?.at ?? null;
    case 'munching':
      /* The first mouthful he takes. */
      return cues.find((m) => m.sound === 'munch' && m.who === 'freeloader')?.at ?? null;
    case 'slow-clap-ends': {
      const claps = cues.filter((m) => m.sound === 'clap');
      const last = claps[claps.length - 1];
      return last === undefined ? null : last.at + 0.3;
    }
  }
}

/** Every voice-over line and extra a film has, placed on its scene clock. */
export function placeVoiceover(
  film: FilmName,
  moments: readonly SoundMoment[],
  dir: string,
  picks: Readonly<Record<string, Pick>>,
  rate: number,
  ffmpeg: string,
): { readonly placed: readonly Placement[]; readonly missing: readonly string[] } {
  const placed: Placement[] = [];
  const missing: string[] = [];
  /*
   * Lines in bubble order. A line starts as its bubble lands, unless the one
   * before is still being said: then it waits for it. The picture is never
   * touched, so this is the only nudge there is, and the report shows it.
   */
  const lines: {
    id: string;
    who: string;
    cue: number;
    samples: Float32Array;
    slot: number;
    at: number;
  }[] = [];
  for (const line of LINES.filter((one) => one.film === film)) {
    const bubble = moments.find((m) => m.kind === 'voice' && m.text === line.bubble);
    const chosen = line.takes[(picks[line.id]?.take ?? 1) - 1];
    const whisper = chosen !== undefined && takeOf(chosen).text.startsWith('[whispers]');
    const samples = cleanTake(dir, line.id, rate, ffmpeg, whisper ? WHISPER : 1);
    if (bubble === undefined || samples === null) {
      missing.push(line.id);
      continue;
    }
    lines.push({
      id: line.id,
      who: line.who,
      cue: bubble.at,
      samples,
      slot: line.maxSeconds,
      at: 0,
    });
  }
  lines.sort((a, b) => a.cue - b.cue);
  const end = (i: number): number => {
    const line = lines[i];
    return line === undefined ? -Infinity : line.at + line.samples.length / rate;
  };
  const gap = (i: number): number => (lines[i - 1]?.who === lines[i]?.who ? OWN_GAP : TURN_GAP);
  lines.forEach((line, i) => {
    line.at = Math.max(line.cue + VOICEOVER_LEAD, end(i - 1) + gap(i));
    /*
     * Waiting too long after its bubble: the line before starts a little
     * early instead, never more than a breath ahead of its own bubble.
     */
    const prev = lines[i - 1];
    const excess = line.at - (line.cue + MAX_LAG);
    if (prev !== undefined && excess > 0) {
      const floor = Math.max(prev.cue - PRELAP, end(i - 2) + gap(i - 1));
      prev.at -= Math.max(0, Math.min(excess, prev.at - floor));
      line.at = Math.max(line.cue + VOICEOVER_LEAD, end(i - 1) + gap(i));
    }
  });
  for (const line of lines) {
    placed.push({
      id: line.id,
      who: line.who,
      at: line.at,
      samples: line.samples,
      slot: line.slot,
      lag: line.at - line.cue,
    });
  }
  /* An extra lands on its cue, or just after a line it would talk over. */
  for (const extra of EXTRAS.filter((one) => one.film === film)) {
    const anchor = anchorOf(extra, moments);
    const samples = cleanTake(dir, extra.id, rate, ffmpeg, EXTRA);
    if (anchor === null || samples === null) {
      missing.push(extra.id);
      continue;
    }
    const seconds = samples.length / rate;
    const over = placed.find(
      (line) => anchor < line.at + line.samples.length / rate && anchor + seconds > line.at,
    );
    /* Just ahead of the line if it can stay near its cue, otherwise just after it. */
    const ahead = over === undefined ? anchor : over.at - TURN_GAP - seconds;
    const at =
      over === undefined || anchor - ahead <= EXTRA_EARLY
        ? ahead
        : over.at + over.samples.length / rate + TURN_GAP;
    placed.push({
      id: extra.id,
      who: extra.who,
      at,
      samples,
      slot: extra.maxSeconds,
      lag: at - anchor,
    });
  }
  placed.sort((a, b) => a.at - b.at);
  return { placed, missing };
}
