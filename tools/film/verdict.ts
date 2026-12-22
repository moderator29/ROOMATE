/**
 * What is wrong with a take, read off its pictures: blank frames, a picture
 * that stands still, a flash of one frame. A take with a fault is never cut
 * into a film; it is filmed again.
 */

import { execFileSync } from 'node:child_process';
import { FPS } from './shot.ts';

export const FFMPEG = '/usr/bin/ffmpeg';
const W = 64;
const H = 36;

/** Under this spread of brightness (0 to 255) a frame is one flat colour. */
const FLAT = 4;
/** Frames in a row with not one changed sample: nothing alive holds that still. */
const STILL = 6;
/** A frame this much lighter or darker than both its neighbours is a flash. */
const FLASH = 18;

export interface Look {
  readonly mean: number;
  readonly spread: number;
  /** The largest change of any sample since the frame before. */
  readonly change: number;
}

/** Each frame, small and grey, turned into three numbers. */
export function looks(raw: Buffer, size = W * H): Look[] {
  const out: Look[] = [];
  for (let at = 0; at + size <= raw.length; at += size) {
    let sum = 0;
    let change = 0;
    for (let i = at; i < at + size; i += 1) {
      const v = raw[i] ?? 0;
      sum += v;
      if (at > 0) change = Math.max(change, Math.abs(v - (raw[i - size] ?? 0)));
    }
    const mean = sum / size;
    let off = 0;
    for (let i = at; i < at + size; i += 1) off += ((raw[i] ?? 0) - mean) ** 2;
    out.push({ mean, spread: Math.sqrt(off / size), change: at > 0 ? change : 255 });
  }
  return out;
}

const second = (frame: number): string => `${(frame / FPS).toFixed(2)} s`;

/** The faults, in words; none for a sound take. `held` is a shot that stands still on purpose. */
export function faults(frames: readonly Look[], wanted: number, held = false): string[] {
  const said: string[] = [];
  if (frames.length !== wanted)
    said.push(`${String(frames.length)} frames where ${String(wanted)} were asked for`);
  const flat = frames.findIndex((f) => f.spread < FLAT);
  if (flat >= 0) said.push(`blank at ${second(flat)}`);
  let run = 0;
  for (const [i, f] of frames.entries()) {
    run = f.change === 0 ? run + 1 : 0;
    if (run === STILL && !held) said.push(`stands still from ${second(i - STILL)}`);
    const before = frames[i - 1];
    const after = frames[i + 1];
    if (before === undefined || after === undefined) continue;
    const up = f.mean - before.mean;
    const down = f.mean - after.mean;
    if (Math.abs(up) > FLASH && Math.abs(down) > FLASH && Math.sign(up) === Math.sign(down))
      said.push(`a flash at ${second(i)}`);
  }
  return said;
}

export function takeFaults(file: string, wanted: number, held = false): string[] {
  const raw = execFileSync(
    FFMPEG,
    [
      ...[
        '-v',
        'error',
        '-i',
        file,
        '-vf',
        `scale=${String(W)}:${String(H)}:flags=area,format=gray`,
      ],
      ...['-f', 'rawvideo', '-'],
    ],
    { maxBuffer: 1 << 28 },
  );
  return faults(looks(raw), wanted, held);
}

/** The frames a film really has, counted, not read off its header. */
export function framesIn(file: string): number {
  return Number(
    execFileSync(
      '/usr/bin/ffprobe',
      [
        ...['-v', 'error', '-count_frames', '-select_streams', 'v:0'],
        ...['-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', file],
      ],
      { encoding: 'utf8' },
    ),
  );
}
