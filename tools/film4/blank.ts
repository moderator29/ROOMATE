/**
 * Whether a take is blank: its first, middle and last frames each near one
 * colour (an empty sky, a black page, a dev server that served nothing). A
 * blank take is never cut into the film and is rendered again.
 */

import { execFileSync } from 'node:child_process';

const FFMPEG = '/usr/bin/ffmpeg';

/** A frame's spread of brightness, 0 to 255, at 32 by 18. */
function spread(file: string, at: number): number {
  const raw = execFileSync(FFMPEG, [
    ...['-v', 'error', '-ss', at.toFixed(2), '-i', file, '-frames:v', '1'],
    ...['-vf', 'scale=32:18,format=gray', '-f', 'rawvideo', '-'],
  ]);
  if (raw.length === 0) return 0;
  let sum = 0;
  for (const v of raw) sum += v;
  const mean = sum / raw.length;
  let variance = 0;
  for (const v of raw) variance += (v - mean) ** 2;
  return Math.sqrt(variance / raw.length);
}

export function isBlank(file: string, seconds: number): boolean {
  return [0.1, seconds / 2, Math.max(0.1, seconds - 0.2)].every((t) => spread(file, t) < 8);
}
