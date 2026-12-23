/**
 * What a film is judged from, beside the film itself:
 *
 * - `<film>-seconds-N.jpg`: one still a second, its time on it;
 * - `<film>-joins-N.jpg`: the last frame before every cut and the first after;
 * - `<film>-words-N.jpg`: the middle of every caption and title, to see that
 *   none lies over a face.
 *
 *   npx tsx tools/film/sheet.ts <film.mp4> [--joins 48,120]
 *
 * And beside every single take, written by `take.ts`: `<shot>-look-N.jpg`,
 * every sixth frame and the last, 640 across, its number and second on it. A
 * thing that hangs in the air for a second is on it four times.
 *
 *   npx tsx tools/film/sheet.ts <take.mp4> --take
 */

import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { FPS } from './shot.ts';
import { FFMPEG, framesIn } from './verdict.ts';

const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';

interface Grid {
  readonly across: number;
  readonly down: number;
  /** Width of one picture, wide and upright. */
  readonly wide: number;
  readonly tall: number;
}
const FILM: Grid = { across: 4, down: 5, wide: 480, tall: 270 };
const TAKE: Grid = { across: 3, down: 4, wide: 640, tall: 360 };
/** A take is looked at every so many frames: a quarter of a second. */
const EVERY = 6;

/** The frames a take is judged by: every sixth, and always the last one. */
export function lookedAt(total: number): number[] {
  const frames = Array.from({ length: Math.ceil(total / EVERY) }, (_, i) => i * EVERY);
  return frames.at(-1) === total - 1 ? frames : [...frames, total - 1];
}

/** Stills of exactly these frames, each with its number and second on it, on as many sheets as it takes. */
function tile(
  film: string,
  frames: readonly number[],
  name: string,
  { across, down, wide, tall }: Grid = FILM,
): string[] {
  if (frames.length === 0) return [];
  const dir = mkdtempSync(join(tmpdir(), 'roomate-sheet-'));
  try {
    const wanted = frames.map((f) => `eq(n,${String(f)})`).join('+');
    const label = `drawtext=fontfile=${FONT}:text='%{eif\\:t*${String(FPS)}+0.01\\:d}  %{pts\\:hms}':fontsize=h/28:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=5:x=8:y=8`;
    execFileSync(FFMPEG, [
      ...['-v', 'error', '-y', '-i', film, '-vf'],
      `select='${wanted}',${label},scale=w='if(gt(iw,ih),${String(wide)},${String(tall)})':h=-2:flags=area,tile=${String(across)}x${String(down)}:padding=6:color=0x202020`,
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

/** What a take is judged from; sheets of an older take of the same shot are taken away first. */
export function takeSheets(take: string, total: number): string[] {
  const start = `${basename(take, '.mp4')}-look-`;
  for (const file of readdirSync(dirname(take)))
    if (file.startsWith(start) && file.endsWith('.jpg')) rmSync(join(dirname(take), file));
  return tile(take, lookedAt(total), 'look', TAKE);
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
  if (process.argv.includes('--take')) {
    for (const file of takeSheets(film, framesIn(film))) console.log(file);
  } else {
    const at = process.argv.indexOf('--joins');
    const joins = at < 0 ? [] : (process.argv[at + 1] ?? '').split(',').map(Number);
    sheets(film, framesIn(film), joins, []);
  }
}
