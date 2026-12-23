/**
 * Films whole takes, for as many films as asked, one shot of each in turn:
 *
 *   npx tsx tools/film/take.ts --film world=<list.ts> [--film home=<list.ts>@<url>] \
 *     --work <folder> [--only a,b] [--size 1920x1080] [--upright] [--draft] [--again]
 *
 * Safe to stop and start: a finished take is skipped, and one cut short is
 * taken up at its first missing frame. The frame before the join is drawn
 * again and compared with the one on disk; if they differ, the take starts
 * over, so a join inside a take is never seen.
 *
 * Every take has a slip beside it (`<shot>.json`): the frozen build it came
 * from (`REVISION`), and a mark of the shot as it was written. A fix in the
 * game that touches none of a shot leaves its take good; a shot written anew
 * since its take is named, and filmed again only with `--again`. A final is
 * never filmed on a build with uncommitted game code. `--draft` is for
 * judging: any build, and its takes live in a folder of their own.
 *
 * Beside each take go its sheets, every sixth frame at 640 across
 * (`<shot>-look-N.jpg`): a take is judged from those, never from a few stills.
 *
 * Takes its own turns on the machine's render lock: no `flock` round it.
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statfsSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { flag, has } from '../perf/browser.ts';
import { takeSheets } from './sheet.ts';
import { FPS, placeOf, shotsFrom, type FilmShot } from './shot.ts';
import { readSlip, slipOf, writeSlip } from './slip.ts';
import { plain, Studio, type PlainShot, type Size } from './studio.ts';
import { FILM_TURN, Turns } from './turns.ts';
import { faults, FFMPEG, jumps, looksOf } from './verdict.ts';

const LOCK = process.env.FILM_LOCK ?? '/tmp/roomate-render.lock';
const SHARED = 'http://127.0.0.1:5301';
/** Below this much free disk nothing more is filmed, bytes. */
const ROOM = 3e9;
/** How far a redrawn frame may be from the one on disk: 50 dB is under what an eye can find. */
const SAME_DB = 50;
const TRIES = 3;
/** A turn on the machine this young takes the next shot too, seconds; `turns` ends it in time all the same. */
const ANOTHER = 100;

interface Film {
  readonly name: string;
  readonly url: string;
  readonly folder: string;
  readonly build: string;
  readonly shots: FilmShot[];
}

function every(name: string): string[] {
  return process.argv.flatMap((a, i) => (a === `--${name}` ? [process.argv[i + 1] ?? ''] : []));
}

/** The build an address serves; refused for a final when game code was frozen uncommitted. */
async function buildAt(url: string, draft: boolean): Promise<string> {
  const answer = await fetch(`${url}/REVISION`);
  if (!answer.ok) throw new Error(`${url} is not a frozen build: no REVISION`);
  const [commit = '', ...changed] = (await answer.text()).trim().split('\n');
  if (!draft && changed.some((line) => /\s(apps|packages)\//.test(line)))
    throw new Error(`${url} was frozen with uncommitted game code:\n${changed.join('\n')}`);
  return commit;
}

/** The likeness of two pictures, in decibels; Infinity when they are the same. */
function likeness(a: string, b: string): number {
  const said = execFileSync(
    'sh',
    ['-c', `${FFMPEG} -v info -i "$1" -i "$2" -lavfi psnr -f null - 2>&1`, 'sh', a, b],
    { encoding: 'utf8' },
  );
  const found = /average:(\S+)/.exec(said)?.[1];
  return found === 'inf' ? Infinity : Number(found ?? 0);
}

/** Written once, one way, so no two takes can differ in colour: BT.709, limited range. */
function encode(frames: string, out: string): void {
  const part = out.replace(/\.mp4$/, '.part.mp4');
  execFileSync(FFMPEG, [
    ...['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(frames, '%05d.png')],
    ...['-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int'],
    ...['-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', '-g', '24'],
    ...['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
    ...['-color_range', 'tv', '-movflags', '+faststart', part],
  ]);
  renameSync(part, out);
}

const name = (frame: number): string => `${String(frame).padStart(5, '0')}.png`;

const markOf = (shot: PlainShot, size: Size): string =>
  createHash('sha256')
    .update(JSON.stringify([shot, size]))
    .digest('hex');

async function film(
  studio: Studio,
  shot: PlainShot,
  size: Size,
  build: string,
  frames: string,
  out: string,
): Promise<void> {
  const slip = slipOf(shot.id, build, markOf(shot, size));
  /* Half a take from another build, or of the shot before it was changed, is not gone on with. */
  const mark = JSON.stringify(slip);
  const markFile = join(frames, 'SHOT');
  if (existsSync(frames) && (!existsSync(markFile) || readFileSync(markFile, 'utf8') !== mark))
    rmSync(frames, { recursive: true });
  mkdirSync(frames, { recursive: true });
  writeFileSync(markFile, mark);
  const total = Math.round(shot.seconds * FPS);
  let have = 0;
  while (have < total && existsSync(join(frames, name(have)))) have += 1;
  if (have < total) {
    /* The last one on disk is drawn again: it may be half written, and it proves the join. */
    const first = Math.max(0, have - 2);
    const wanted = Array.from({ length: total - first }, (_, i) => first + i);
    const from = Date.now();
    let apart = false;
    await studio
      .film(
        shot,
        size,
        wanted,
        'png',
        (frame, picture) => {
          const file = join(frames, name(frame));
          if (frame === first && have > 0) {
            const again = join(frames, 'again.png');
            writeFileSync(again, picture);
            apart = likeness(file, again) < SAME_DB;
            rmSync(again);
            if (apart) throw new Error('taken up again, the picture is not the same');
            return;
          }
          writeFileSync(`${file}.part`, picture);
          renameSync(`${file}.part`, file);
          if (frame % 24 === 23)
            console.log(`  ${shot.id} ${String(frame + 1)} of ${String(total)}`);
        },
        true,
      )
      .catch((error: unknown) => {
        if (apart) rmSync(frames, { recursive: true });
        throw error;
      });
    const { load, lead, frames: each } = studio.times;
    const mean = each.reduce((a, b) => a + b, 0) / Math.max(1, each.length);
    console.log(
      `  ${shot.id}: load ${load.toFixed(0)} s, first frame ${lead.toFixed(0)} s after, ${mean.toFixed(2)} s a frame, ${((Date.now() - from) / 1000).toFixed(0)} s in all with the waiting`,
    );
  }
  encode(frames, out);
  const seen = looksOf(out);
  for (const jump of jumps(seen)) console.log(`  ${shot.id} LOOK: ${jump}`);
  const wrong = faults(seen, total, shot.held);
  if (wrong.length > 0) {
    renameSync(out, out.replace(/\.mp4$/, '.faulty.mp4'));
    rmSync(frames, { recursive: true });
    throw new Error(`the take is no good: ${wrong.join('; ')}`);
  }
  writeSlip(out, slip);
  for (const sheet of takeSheets(out, total)) console.log(`  ${sheet}`);
  rmSync(frames, { recursive: true });
}

const draft = has('draft');
const upright = has('upright');
const work = resolve(flag('work') ?? '');
if (flag('work') === undefined || every('film').length === 0)
  throw new Error('--film <name>=<list.ts>[@url] --work <folder>');
const only = flag('only')?.split(',');
const usual = upright ? '1080x1920' : '1920x1080';
const [width = 1920, height = 1080] = (flag('size') ?? usual).split('x').map(Number);

const films: Film[] = [];
for (const asked of every('film')) {
  const [, called, list, url = SHARED] = /^([a-z-]+)=([^@]+)(?:@(.+))?$/.exec(asked) ?? [];
  if (called === undefined || list === undefined) throw new Error(`--film ${asked}?`);
  const folder = join(work, called, `${draft ? 'draft' : 'takes'}${upright ? '-upright' : ''}`);
  mkdirSync(folder, { recursive: true });
  const build = await buildAt(url, draft);
  const shots = (await shotsFrom(list)).filter((s) => only === undefined || only.includes(s.id));
  films.push({ name: called, url, folder, build, shots: [...shots] });
}

const turns = new Turns({ lock: LOCK, ...FILM_TURN });
const bad: string[] = [];
/* A place stays open for the next shot there: a street takes a minute to load. */
let open: { readonly at: string; readonly studio: Studio } | null = null;
async function studioAt(url: string, shot: FilmShot): Promise<Studio> {
  const at = `${url} ${placeOf(shot)}`;
  if (open?.at === at) return open.studio;
  await open?.studio.close();
  open = { at, studio: new Studio(url, () => turns.breathe()) };
  return open.studio;
}
for (let round = 0; films.some((f) => f.shots.length > round); round += 1) {
  for (const { name: called, url, folder, build, shots } of films) {
    const shot = shots[round];
    if (shot === undefined) continue;
    const out = join(folder, `${shot.id}.mp4`);
    if (existsSync(out) && !has('again')) {
      const slip = readSlip(out);
      if (slip !== null && slip.shot !== markOf(plain(shot, upright), { width, height }))
        console.log(`${called}/${shot.id} was written anew since its take: --again films it`);
      continue;
    }
    const disk = statfsSync(folder);
    if (disk.bavail * disk.bsize < ROOM) throw new Error('Under 3 GB of disk left: stopped.');
    console.log(`${new Date().toISOString().slice(11, 19)} ${called}/${shot.id}`);
    for (let attempt = 1; ; attempt += 1) {
      const studio = await studioAt(url, shot);
      try {
        await turns.take();
        const frames = join(folder, `${shot.id}.frames`);
        await film(studio, plain(shot, upright), { width, height }, build, frames, out);
        break;
      } catch (error) {
        const why = error instanceof Error ? (error.message.split('\n')[0] ?? '') : String(error);
        console.log(`  ${shot.id} try ${String(attempt)}: ${why}`);
        for (const said of studio.problems().slice(0, 4)) console.log(`  page: ${said}`);
        /* A page that fell over is not filmed again. */
        await studio.close();
        open = null;
        if (attempt < TRIES) continue;
        bad.push(`${called}/${shot.id}: ${why}`);
        break;
      } finally {
        await turns.giveAfter(ANOTHER);
      }
    }
  }
}
await turns.give();
for (const { name: called, folder } of films)
  console.log(
    `${called}: ${String(readdirSync(folder).filter((f) => /^[a-z0-9-]+\.mp4$/.test(f)).length)} takes in ${folder}`,
  );
for (const line of bad) console.log(`NOT DONE ${line}`);
await (open as { readonly studio: Studio } | null)?.studio.close();
process.exit(bad.length === 0 ? 0 : 1);
