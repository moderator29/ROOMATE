/**
 * Stills of a film's shots, many to one page load:
 *
 *   npx tsx tools/film/still.ts --shots <list.ts> --out <folder> [--only a,b]
 *     [--at 0,0.5,1] [--upright] [--size 1280x720] [--url http://127.0.0.1:5301]
 *
 * `--at` is shares of each shot (0 its first frame, 1 its last), or seconds
 * with an `s`: `--at 1.2s,3s`. A still is the very frame the take will have:
 * the shot is run from its start up to it, unseen. Shots of the same page
 * and query are filmed one after another on one load. Waits for its turn on
 * the machine's render lock by itself: do not wrap it in `flock`. A shot's
 * grade is on its stills; `--raw` leaves it off.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { flag, has } from '../perf/browser.ts';
import { DARK, facesIn } from './faces.ts';
import { gradeFilter } from './grade.ts';
import { FPS, placeOf, shotsFrom } from './shot.ts';
import { plain, Studio } from './studio.ts';
import { FILM_TURN, Turns } from './turns.ts';
import { FFMPEG } from './verdict.ts';

export const LOCK = process.env['FILM_LOCK'] ?? '/tmp/roomate-render.lock';
const SHARED = 'http://127.0.0.1:5301';

const list = flag('shots') ?? '';
const out = resolve(flag('out') ?? '');
if (list === '' || flag('out') === undefined) throw new Error('--shots <list.ts> --out <folder>');
const only = flag('only')?.split(',');
const upright = has('upright');
const [width = 1280, height = 720] = (flag('size') ?? (upright ? '720x1280' : '1280x720'))
  .split('x')
  .map(Number);
const moments = (flag('at') ?? '0,0.5,1').split(',');

if (!existsSync(list)) throw new Error(`No shot list at ${list}`);
mkdirSync(out, { recursive: true });
const turns = new Turns({ lock: LOCK, ...FILM_TURN });
const studio = new Studio(flag('url') ?? SHARED, () => turns.breathe());
const asked = Date.now();
await turns.take();
console.log(`waited ${((Date.now() - asked) / 1000).toFixed(0)} s for the machine`);
let failed = 0;
try {
  /* Read once it is this one's turn: the wait can be long, and a list is edited meanwhile. */
  const all = await shotsFrom(list);
  for (const id of only ?? [])
    if (!all.some((s) => s.id === id)) throw new Error(`No shot ${id} in ${list}`);
  /* Same place together, places in the order they first come. */
  const chosen = all.filter((s) => only === undefined || only.includes(s.id));
  const places = [...new Set(chosen.map(placeOf))];
  chosen.sort((a, b) => places.indexOf(placeOf(a)) - places.indexOf(placeOf(b)));

  for (const shot of chosen) {
    const last = Math.round(shot.seconds * FPS) - 1;
    const frames = [
      ...new Set(
        moments.map((m) =>
          Math.min(
            last,
            m.endsWith('s') ? Math.round(parseFloat(m) * FPS) : Math.round(Number(m) * last),
          ),
        ),
      ),
    ].sort((a, b) => a - b);
    try {
      await studio.film(
        plain(shot, upright),
        { width, height },
        frames,
        'jpeg',
        async (frame, picture) => {
          const file = join(
            out,
            `${shot.id}${upright ? '-upright' : ''}-${(frame / FPS).toFixed(2).padStart(5, '0')}s.jpg`,
          );
          writeFileSync(file, picture);
          if (shot.grade !== undefined && !has('raw')) {
            const plate = file.replace(/\.jpg$/, '.raw.jpg');
            renameSync(file, plate);
            execFileSync(FFMPEG, [
              ...['-v', 'error', '-y', '-i', plate, '-vf', gradeFilter(shot.grade)],
              ...['-q:v', '2', file],
            ]);
            rmSync(plate);
          }
          const faces = facesIn(file, await studio.faces())
            .map(({ id, light }) => `${id} ${String(light)}${light < DARK ? ' DARK' : ''}`)
            .join(', ');
          if (has('find')) console.log(await studio.found());
          console.log(faces === '' ? file : `${file}  faces: ${faces}`);
        },
      );
      const { load, lead, frames: each, capture } = studio.times;
      console.log(
        `${shot.id}: load ${load.toFixed(1)} s, first frame ${lead.toFixed(1)} s after, then ${each
          .slice(1)
          .map((s) => s.toFixed(1))
          .join(', ')} s; capture ${capture.map((s) => s.toFixed(2)).join(', ')} s`,
      );
    } catch (error) {
      failed += 1;
      console.log(`${shot.id} FAILED: ${error instanceof Error ? error.message : String(error)}`);
      /* A page that fell over is not filmed again. */
      await studio.close();
    }
    for (const said of studio.problems().slice(0, 5)) console.log(`  page: ${said}`);
  }
} finally {
  await studio.close();
  await turns.give();
}
process.exit(failed === 0 ? 0 : 1);
