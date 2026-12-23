/**
 * How bright each staged face is in a still, 0 black to 255 white. Under
 * `DARK` a speaker's face is lost on a phone in daylight, and may have the
 * stage's face light (`light.face`); over it, the scene's own light is
 * enough and is left alone. It reads the picture, so whatever stands before
 * a face is measured in its place.
 */

import { execFileSync } from 'node:child_process';
import type { Face } from './studio.ts';
import { FFMPEG } from './verdict.ts';

export const DARK = 70;
const W = 640;

export interface Lit {
  readonly id: string;
  readonly light: number;
}

/** Mean brightness inside each face's circle, off a grey picture `width` across. */
export function lightOf(grey: Buffer, width: number, faces: readonly Face[]): Lit[] {
  const height = grey.length / width;
  return faces.flatMap(({ id, x, y, r }) => {
    const [cx, cy, reach] = [x * width, y * height, Math.max(1.5, r * height)];
    let sum = 0;
    let count = 0;
    for (let v = Math.max(0, Math.floor(cy - reach)); v < Math.min(height, cy + reach); v += 1)
      for (let u = Math.max(0, Math.floor(cx - reach)); u < Math.min(width, cx + reach); u += 1) {
        if ((u - cx) ** 2 + (v - cy) ** 2 > reach ** 2) continue;
        sum += grey[v * width + u] ?? 0;
        count += 1;
      }
    return count === 0 ? [] : [{ id, light: Math.round(sum / count) }];
  });
}

/** The same off a picture file. */
export function facesIn(file: string, faces: readonly Face[]): Lit[] {
  if (faces.length === 0) return [];
  const grey = execFileSync(
    FFMPEG,
    [
      ...['-v', 'error', '-i', file, '-vf', `scale=${String(W)}:-2,format=gray`],
      ...['-f', 'rawvideo', '-'],
    ],
    { maxBuffer: 1 << 26 },
  );
  return lightOf(grey, W, faces);
}
