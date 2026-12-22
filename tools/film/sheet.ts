/**
 * What a film is judged from, beside the film itself:
 *
 * - `<film>-seconds-N.jpg`: one still a second, its time on it;
 * - `<film>-joins-N.jpg`: the last frame before every cut and the first after;
 * - `<film>-words-N.jpg`: the middle of every caption and title, to see that
 *   none lies over a face.
 *
 *   npx tsx tools/film/sheet.ts <film.mp4> [--joins 48,120]
 */

import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { FPS } from './shot.ts';
import { FFMPEG, framesIn } from './verdict.ts';

const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const ACROSS = 4;
const DOWN = 5;

/** Stills of exactly these frames, each with its second on it, on as many sheets as it takes. */
function tile(film: string, frames: readonly number[], name: string): string[] {
  if (frames.length === 0) return [];
  const dir = mkdtempSync(join(tmpdir(), 'roomate-sheet-'));
  try {
    const wanted = frames.map((f) => `eq(n,${String(f)})`).join('+');
    const label = `drawtext=fontfile=${FONT}:text='%{pts\\:hms}':fontsize=h/28:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=5:x=8:y=8`;
    execFileSync(FFMPEG, [
      ...['-v', 'error', '-y', '-i', film, '-vf'],
      `select='${wanted}',${label},scale=w='if(gt(iw,ih),480,270)':h=-2:flags=area,tile=${String(ACROSS)}x${String(DOWN)}:padding=6:color=0x202020`,
      ...['-fps_mode', 'passthrough', '-q:v', '3', join(dir, '%02d.jpg')],
    ]);
    return readdirSync(dir)
      .sort()
      .map((file, i) => {
        const to = film.replace(/\.mp4$/, `-${name}-${String(i + 1)}.jpg`);
        copyFileSync(join(dir, file), to);
        return to;
      });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Writes all three kinds; `joins` are the first frames after each cut, `words` seconds. */
export function sheets(
  film: string,
  total: number,
  joins: readonly number[],
  words: readonly number[],
): void {
  const seconds = Array.from({ length: Math.ceil(total / FPS) }, (_, i) => i * FPS);
  const middles = [...new Set(words.map((t) => Math.round(t * FPS)))].sort((a, b) => a - b);
  const made = [
    ...tile(film, seconds, 'seconds'),
    ...tile(
      film,
      joins.flatMap((f) => [f - 1, f]),
      'joins',
    ),
    ...tile(film, middles, 'words'),
  ];
  for (const file of made) console.log(file);
}

if (process.argv[1]?.endsWith('sheet.ts') === true) {
  const film = resolve(process.argv[2] ?? '');
  const at = process.argv.indexOf('--joins');
  const joins = at < 0 ? [] : (process.argv[at + 1] ?? '').split(',').map(Number);
  sheets(film, framesIn(film), joins, []);
}
