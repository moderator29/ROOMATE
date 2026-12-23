/**
 * The World's own join, a piece at a time: every piece is graded, given its
 * words and squeezed once as soon as its take is drawn, and kept; the film
 * is then the kept pieces laid end to end, with its sound. A change to one
 * piece makes only that piece again.
 *
 *   npx tsx tools/film4/stitch.ts --takes <folder> --keep <folder> [--out <film.mp4>] [--preset medium]
 *
 * Without `--out` it only makes the pieces that can be made. `--drawn` leaves
 * out whatever is still to be drawn, and `--size 960x540` with a folder of
 * its own makes a quick one for a phone. Cuts, captions,
 * sound and checks are `tools/film/`'s own.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  onFilm,
  pieces,
  type FilmEdit,
  type Piece,
  type Placed,
  type Title,
} from '../film/edit.ts';
import { gradeFilter } from '../film/grade.ts';
import { finish, lay } from '../film/mix.ts';
import { sheets } from '../film/sheet.ts';
import { FPS, type Caption } from '../film/shot.ts';
import { faults, FFMPEG, framesIn, looksOf } from '../film/verdict.ts';
import { Words } from '../film/words.ts';
import { flag } from '../perf/browser.ts';
import { EDIT } from './edit.ts';
import { musicFor } from './music.ts';

const CAPTION_FADE = 0.12;
const TITLE_FADE = 0.3;
const TO_RGB =
  'scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int,format=rgba';
const TO_FILM = 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int';
const BT709 = [
  ...['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
  ...['-color_range', 'tv'],
];

const takes = resolve(flag('takes') ?? '');
const keep = resolve(flag('keep') ?? '');
const out = flag('out');
const preset = flag('preset') ?? 'medium';
const crf = flag('crf') ?? '16';
const [width = 1920, height = 1080] = (flag('size') ?? '1920x1080').split('x').map(Number);
const SIZE = { width, height };
if (flag('takes') === undefined || flag('keep') === undefined)
  throw new Error('--takes <folder> --keep <folder> [--out <film.mp4>]');
mkdirSync(keep, { recursive: true });

const ffmpeg = (args: readonly string[]): void => {
  execFileSync(FFMPEG, ['-v', 'error', '-y', ...args], { maxBuffer: 1 << 26 });
};
/* No frame leans on a later one, so pieces lie end to end without a seam. */
const squeeze = (file: string): string[] => [
  ...['-an', '-c:v', 'libx264', '-profile:v', 'high', '-preset', preset, '-crf', crf, '-bf', '0'],
  ...['-pix_fmt', 'yuv420p', '-g', '48', '-r', String(FPS), '-video_track_timescale', '24000'],
  ...[...BT709, file],
];
/** How the words are drawn is part of a piece that has any: a change there makes it again. */
const DRAWN_BY = createHash('sha256')
  .update(readFileSync(new URL('../film/words.ts', import.meta.url)))
  .digest('hex');
const takeOf = (shot: string): string => join(takes, `${shot}.mp4`);
/** A take still being drawn, or written, has no slip beside it yet. */
const drawn = (shot: string): boolean => existsSync(join(takes, `${shot}.json`));

type Over = Placed<Caption | Title> & { readonly fade: number };

const cuts = process.argv.includes('--drawn')
  ? EDIT.cuts.filter(({ shot }) => drawn(shot))
  : EDIT.cuts;
const FILM: FilmEdit = { ...EDIT, cuts, music: musicFor(cuts, EDIT.end.seconds) };
const { list, end } = pieces(FILM);
const total = end + Math.round(FILM.end.seconds * FPS);
const written: Over[] = list.flatMap((piece) => {
  const start = piece.at / FPS;
  return [
    ...onFilm(piece, piece.shot.captions ?? []).map((p) => ({ ...p, fade: CAPTION_FADE })),
    ...(piece.cut.titles ?? []).map((what) => ({
      t: start + what.t,
      until: start + what.until,
      what,
      fade: TITLE_FADE,
    })),
  ];
});

/** The words of one line go as the next one's come: never two of them in one place. */
const lines = written.filter(({ what }) => 'who' in what).sort((a, b) => a.t - b.t);
const over: readonly Over[] = written.map((one) => {
  const next = lines[lines.indexOf(one) + 1];
  if (!lines.includes(one) || next === undefined || next.t >= one.until) return one;
  return { ...one, until: next.t };
});

/** Frames `from` to `to` of a take, in its own grade. */
function grab({ shot }: Piece, input: number, from: number, to: number): string {
  const grade = shot.grade === undefined ? '' : `,${TO_RGB},${gradeFilter(shot.grade)},${TO_FILM}`;
  const small = width === 1920 ? '' : `,scale=${String(width)}:${String(height)}:flags=bicubic`;
  return `[${String(input)}:v]trim=start_frame=${String(from)}:end_frame=${String(to)},setpts=PTS-STARTPTS${small}${grade},setsar=1,format=yuv420p`;
}

/** One piece with its words, from the frame it starts on up to where the next one melts in. */
async function piece(i: number, words: Words, dir: string): Promise<string | null> {
  const one = list[i];
  if (one === undefined || !drawn(one.shot.id)) return null;
  const before = one.melt > 0 ? list[i - 1] : undefined;
  if (before !== undefined && !drawn(before.shot.id)) return null;
  const length = one.length - (list[i + 1]?.melt ?? 0);
  const from = one.at / FPS;
  const to = (one.at + length) / FPS;
  const said = over.filter(({ t, until }) => t < to && until > from);
  const mark = JSON.stringify([
    [one, before].map((p) =>
      p === undefined
        ? null
        : [p.shot.id, statSync(takeOf(p.shot.id)).mtimeMs, p.from, p.to, p.shot.grade],
    ),
    [one.melt, length, preset],
    said.map(({ t, until, what, fade }) => [t - from, until - from, what, fade]),
    ...(said.length > 0 ? [DRAWN_BY] : []),
  ]);
  const file = join(
    keep,
    `${one.shot.id}-${createHash('sha256').update(mark).digest('hex').slice(0, 12)}.mp4`,
  );
  if (existsSync(file)) return file;
  const sheetsOf = await words.draw(
    said.map(({ what }) => what),
    dir,
  );
  const inputs = ['-i', takeOf(one.shot.id)];
  const graph: string[] = [];
  if (before === undefined) graph.push(`${grab(one, 0, one.from, one.from + length)}[v0]`);
  else {
    inputs.push('-i', takeOf(before.shot.id));
    const share = `(N+1)/${String(one.melt + 1)}`;
    graph.push(
      `${grab(one, 0, one.from, one.from + length)},split[x][y]`,
      `[x]trim=end_frame=${String(one.melt)},setpts=PTS-STARTPTS[head]`,
      `[y]trim=start_frame=${String(one.melt)},setpts=PTS-STARTPTS[rest]`,
      `${grab(before, 1, before.to - one.melt, before.to)}[tail]`,
      `[tail][head]blend=all_expr='A*(1-${share})+B*${share}',format=yuv420p[melt]`,
      `[melt][rest]concat=n=2:v=1:a=0[v0]`,
    );
  }
  const first = before === undefined ? 1 : 2;
  for (const [n, { t, until, fade }] of said.entries()) {
    const long = until - t;
    const skip = Math.max(0, from - t);
    inputs.push('-loop', '1', '-framerate', String(FPS), '-t', long.toFixed(4));
    inputs.push('-i', sheetsOf[n] ?? '');
    graph.push(
      `[${String(first + n)}:v]format=rgba,fade=in:st=0:d=${String(fade)}:alpha=1,fade=out:st=${Math.max(0, long - fade).toFixed(3)}:d=${String(fade)}:alpha=1,trim=start=${skip.toFixed(4)},${TO_FILM},format=yuva420p,setpts=PTS-STARTPTS+${Math.max(0, t - from).toFixed(4)}/TB[w${String(n)}]`,
      `[v${String(n)}][w${String(n)}]overlay=0:0:eof_action=pass:format=auto[v${String(n + 1)}]`,
    );
  }
  graph.push(`[v${String(said.length)}]format=yuv420p[out]`);
  const part = file.replace(/\.mp4$/, '.part.mp4');
  ffmpeg([
    ...[...inputs, '-filter_complex', graph.join(';'), '-map', '[out]'],
    ...['-frames:v', String(length), ...squeeze(part)],
  ]);
  const got = framesIn(part);
  if (got !== length)
    throw new Error(`${one.shot.id}: ${String(got)} frames where ${String(length)} were cut`);
  renameSync(part, file);
  console.log(`${from.toFixed(2).padStart(6)} s  ${one.shot.id}, ${String(length)} frames`);
  return file;
}

const dir = mkdtempSync(join(tmpdir(), 'roomate-stitch-'));
const words = await Words.open(SIZE);
try {
  const files: string[] = [];
  const missing: string[] = [];
  for (const [i, { shot }] of list.entries()) {
    const file = await piece(i, words, dir);
    if (file === null) missing.push(shot.id);
    else files.push(file);
  }
  const card = join(
    keep,
    `end-${createHash('sha256').update(EDIT.end.line).digest('hex').slice(0, 12)}.mp4`,
  );
  if (!existsSync(card)) {
    await words.endCard(EDIT.end, dir);
    ffmpeg([
      ...['-framerate', String(FPS), '-i', join(dir, 'end-%05d.png'), '-vf'],
      ...[`${TO_FILM},format=yuv420p,noise=c0s=3:c0f=t+u`, ...squeeze(card)],
    ]);
  }
  files.push(card);
  console.log(`${String(files.length - 1)} of ${String(list.length)} pieces kept`);
  if (missing.length > 0) console.log(`Still to be drawn: ${missing.join(' ')}`);
  if (out !== undefined) {
    if (missing.length > 0) throw new Error('The film is not all drawn.');
    const order = join(dir, 'pieces.txt');
    writeFileSync(order, files.map((file) => `file '${file}'`).join('\n'));
    const picture = join(dir, 'picture.mp4');
    ffmpeg(['-f', 'concat', '-safe', '0', '-i', order, '-c', 'copy', picture]);
    const got = framesIn(picture);
    if (got !== total)
      throw new Error(`The film has ${String(got)} frames where ${String(total)} were planned`);
    const laid = lay(FILM, list, end, total);
    for (const line of laid.said) console.log(`SOUND ${line}`);
    const heard = finish(picture, laid, join(dir, 'mix.wav'), resolve(out));
    const fine = Math.abs(heard.loudness + 14) <= 0.5 && heard.peak <= -1;
    console.log(
      `${fine ? 'sound' : 'SOUND WRONG'}: ${heard.loudness.toFixed(1)} LUFS, peak ${heard.peak.toFixed(1)} dBTP`,
    );
    for (const fault of faults(looksOf(resolve(out)), total, true)) console.log(`PICTURE ${fault}`);
    sheets(
      resolve(out),
      total,
      [...list.slice(1).map((p) => p.at + p.melt), end],
      over.map((o) => (o.t + o.until) / 2),
    );
    console.log(`${out}: ${(total / FPS).toFixed(2)} s, ${String(total)} frames`);
  }
} finally {
  await words.close();
  rmSync(dir, { recursive: true, force: true });
}
