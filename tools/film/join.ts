/**
 * Cuts a finished film from its takes:
 *
 *   npx tsx tools/film/join.ts --edit <edit.ts> --takes <folder of takes> --out <film.mp4>
 *     [--upright] [--plain]
 *   npx tsx tools/film/join.ts --edit <edit.ts or shots.ts> --stills <folder,folder> --out <film.mp4>
 *
 * Every piece is cut on whole frames and passed on without loss, so a frame
 * is squeezed once, at the very end, by one encoder with one setting: the
 * colour is the same on both sides of every join. Captions, titles and the
 * end card are laid on here (`words.ts`), never filmed. `--plain` leaves out
 * the words and the sound, to look at the joins alone.
 *
 * The upright film takes `<id>.mp4` from `<takes>-upright`; a shot that
 * has none is cut out of its wide take round its `subject`, and named: that
 * is softer, and a lens of its own is better.
 *
 * `--stills` makes the rough film from stills instead (`rough.ts`), at
 * 1280x720. A shot list with no edit is cut in its own order.
 *
 * No 3D is drawn, so no render lock. The film is refused if a take is
 * missing, if the takes come from two builds, or if the finished file does
 * not have exactly the frames it was planned with.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { flag, has } from '../perf/browser.ts';
import {
  editFrom,
  onFilm,
  pieces,
  shareOver,
  subjectX,
  type PhoneOver,
  type Piece,
  type Placed,
  type Title,
} from './edit.ts';
import { gradeFilter } from './grade.ts';
import { finish, lay } from './mix.ts';
import { roughPiece, shares, stillsOf } from './rough.ts';
import { sheets } from './sheet.ts';
import { FPS, type Caption, type FilmShot } from './shot.ts';
import { builds, readSlip } from './slip.ts';
import type { Size } from './studio.ts';
import { faults, FFMPEG, framesIn, looksOf } from './verdict.ts';
import { Words } from './words.ts';

/** Seconds a caption takes to come and go, and a title. */
const CAPTION_FADE = 0.12;
const TITLE_FADE = 0.3;

const BT709 = [
  ...['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
  ...['-color_range', 'tv'],
];
const EXACT = [
  ...['-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-pix_fmt', 'yuv420p'],
  ...['-r', String(FPS), '-video_track_timescale', '24000', ...BT709],
];

/* Out of BT.709 and back by name: left to itself ffmpeg takes the older matrix, and reds turn orange. */
const TO_RGB =
  'scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int,format=rgba';
const TO_FILM = 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int';

const ffmpeg = (args: readonly string[]): void => {
  execFileSync(FFMPEG, ['-v', 'error', '-y', ...args], { maxBuffer: 1 << 26 });
};

const asked = flag('edit');
const rough = flag('stills')?.split(',') ?? null;
if (
  asked === undefined ||
  (flag('takes') === undefined && rough === null) ||
  flag('out') === undefined
)
  throw new Error('--edit <edit.ts> --takes <folder> --out <film.mp4>');
const takes = resolve(flag('takes') ?? '');
const out = resolve(flag('out') ?? '');
const upright = has('upright');
/* `--half`: a quick film to judge by, from drafts, 960 across. */
const half = has('half');
const long = rough !== null ? 1280 : half ? 960 : 1920;
const short = (long / 16) * 9;
const size: Size = upright ? { width: short, height: long } : { width: long, height: short };
const fit = `${String(size.width)}:${String(size.height)}`;
const edit = await editFrom(asked);
const { list, end } = pieces(edit);
const notes = new Set<string>();
const used = new Set<string>();

/** The take a shot is cut from, and whether it was filmed in this framing. */
function takeOf(shot: string, tall: boolean): { file: string; own: boolean } {
  const own = join(tall ? `${takes}-upright` : takes, `${shot}.mp4`);
  const wide = join(takes, `${shot}.mp4`);
  const file = [own, ...(tall ? [wide] : [])].find((one) => existsSync(one));
  if (file === undefined)
    throw new Error(`No take of ${shot} in ${takes}${tall ? ' or its -upright' : ''}`);
  used.add(file);
  return { file, own: file === own };
}

function shotCalled(id: string): FilmShot | undefined {
  return edit.shots.find((s) => s.id === id);
}

/** A shot's own grade, laid on before anything else is done with its take. */
function graded(shot: FilmShot | undefined): string {
  return shot?.grade === undefined
    ? ''
    : `,${TO_RGB},${gradeFilter(shot.grade)},${TO_FILM},format=yuv420p`;
}

/** Alpha of a sheet with round corners, for `geq`. */
function roundCorners(r: string): string {
  const dx = `max(0,max(${r}-X,X-(W-1-${r})))`;
  const dy = `max(0,max(${r}-Y,Y-(H-1-${r})))`;
  return `255*clip(${r}+0.5-hypot(${dx},${dy}),0,1)`;
}

/** One frame held as a print on a dark table: a white border, a slow push in, never a frozen picture. */
function print(grab: string, length: number): string {
  const w = Math.round((upright ? 0.86 : 0.62) * size.width);
  const edge = Math.round(w * 0.025);
  const plate = `scale=${fit}:force_original_aspect_ratio=increase,crop=${fit},gblur=sigma=42,colorchannelmixer=rr=0.62:gg=0.62:bb=0.62`;
  return [
    `[0:v]${grab},${TO_RGB},split[a][b]`,
    `[b]${plate}[bg]`,
    `[a]scale=${String(w)}:-2:flags=lanczos,pad=iw+${String(edge * 2)}:ih+${String(edge * 5)}:${String(edge)}:${String(edge)}:color=0xf4f1ea,rotate=-0.026:c=none:ow=rotw(-0.026):oh=roth(-0.026)[p]`,
    `[bg][p]overlay=(W-w)/2:(H-h)/2:format=rgb,scale=2*iw:-2,zoompan=z='1+0.045*on/${String(length)}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=${String(length)}:s=${String(size.width)}x${String(size.height)}:fps=${String(FPS)},setsar=1,${TO_FILM},format=yuv420p[v]`,
  ].join(';');
}

/**
 * The phone, input 0, over one frame of the plate, input 1, which lies blurred
 * and dimmed behind it. Laid at twice the size and brought down after: a slow
 * move on whole pixels trembles.
 */
function phoneOver(phone: string, plate: string, over: PhoneOver, length: number): string {
  const high = shareOver(over.high ?? 0.94, length);
  const middle = shareOver(over.middle ?? 0.5, length);
  const twice = `${String(size.width * 2)}:${String(size.height * 2)}`;
  return [
    `[1:v]${plate},${TO_RGB},scale=${fit},gblur=sigma=30,colorchannelmixer=rr=0.7:gg=0.7:bb=0.7,scale=${twice},loop=loop=${String(length)}:size=1,setpts=N/${String(FPS)}/TB[bg]`,
    `[0:v]${phone},${TO_RGB},geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='${roundCorners('H*0.045')}',scale=w=-2:h='2*round(${String(size.height)}*${high})':flags=lanczos:eval=frame[ph]`,
    `[bg][ph]overlay=x='(W-w)/2':y='H/2-h*${middle}':eval=frame:shortest=1:format=rgb,scale=${fit}:flags=area,setsar=1,${TO_FILM},format=yuv420p[v]`,
  ].join(';');
}

/** One piece, without loss, `length` frames exactly. */
function cutPiece(piece: Piece, file: string): void {
  const { cut, shot, from, to, length } = piece;
  const grab = `trim=start_frame=${String(from)}:end_frame=${String(to)},setpts=PTS-STARTPTS${graded(shot)}`;
  const ending = ['-map', '[v]', '-frames:v', String(length), ...EXACT, file];
  if (rough !== null) {
    const over = upright ? undefined : cut.phoneOver;
    const stills = stillsOf(shot.id, rough, upright || over !== undefined);
    if (stills.length === 0) notes.add(`${shot.id} has no still`);
    const plate =
      over === undefined
        ? undefined
        : shares(stillsOf(over.shot, rough, false), Math.round(over.at * FPS), 1)[0]?.still.file;
    if (over !== undefined && plate === undefined) notes.add(`${over.shot} has no still`);
    const laid = over !== undefined && plate !== undefined && stills.length > 0;
    const tall = { width: Math.round((size.height * 9) / 32) * 2, height: size.height };
    const { inputs, graph } = roughPiece(piece, stills, laid ? tall : size);
    const drawn = laid ? file.replace(/\.mp4$/, '-phone.mp4') : file;
    ffmpeg([
      ...[...inputs, '-filter_complex'],
      `${graph};[v]${TO_FILM},format=yuv420p[out]`,
      ...['-map', '[out]', '-frames:v', String(length), ...EXACT, drawn],
    ]);
    if (laid) {
      const graph = phoneOver('null', `${TO_FILM},format=yuv420p`, over, length);
      ffmpeg(['-i', drawn, '-i', plate, '-filter_complex', graph, ...ending]);
    }
  } else if (cut.print !== undefined) {
    const { file: take } = takeOf(shot.id, upright);
    ffmpeg(['-i', take, '-filter_complex', print(grab, length), ...ending]);
  } else if (cut.phoneOver !== undefined && !upright) {
    const phone = takeOf(shot.id, true).file;
    const plate = takeOf(cut.phoneOver.shot, false).file;
    const at = Math.round(cut.phoneOver.at * FPS);
    const one = `trim=start_frame=${String(at)}:end_frame=${String(at + 1)},setpts=PTS-STARTPTS${graded(shotCalled(cut.phoneOver.shot))}`;
    const graph = phoneOver(grab, one, cut.phoneOver, length);
    ffmpeg(['-i', phone, '-i', plate, '-filter_complex', graph, ...ending]);
  } else {
    const { file: take, own } = takeOf(shot.id, upright);
    let frame = `scale=${fit}:flags=lanczos`;
    if (!own) {
      const x = subjectX(shot.upright?.subject ?? [], from / FPS);
      frame = `crop=w=ih*9/16:h=ih:x='max(0,min(iw-ow,(${x})*iw-ow/2))':y=0,${frame}`;
      const guess = shot.upright?.subject === undefined ? ', at its middle: no subject given' : '';
      notes.add(`${shot.id} is cut out of the wide take${guess}`);
    }
    const graph = `[0:v]${grab},${frame},setsar=1,format=yuv420p[v]`;
    ffmpeg(['-i', take, '-filter_complex', graph, ...ending]);
  }
  const got = framesIn(file);
  if (got !== length)
    throw new Error(`${shot.id}: ${String(got)} frames where ${String(length)} were cut`);
}

const dir = mkdtempSync(join(tmpdir(), 'roomate-join-'));
const words = await Words.open(size);
try {
  const parts: string[] = [];
  /* Each piece gives its shared frames to the melt after it, so every frame is in one part only. */
  for (const [i, piece] of list.entries()) {
    const whole = join(dir, `piece-${String(i)}.mp4`);
    cutPiece(piece, whole);
    const lent = list[i + 1]?.melt ?? 0;
    if (piece.melt > 0) {
      const start = (list[i - 1]?.length ?? 0) - piece.melt;
      const melted = join(dir, `melt-${String(i)}.mp4`);
      const share = `(N+1)/${String(piece.melt + 1)}`;
      ffmpeg([
        ...['-i', join(dir, `piece-${String(i - 1)}.mp4`), '-i', whole, '-filter_complex'],
        `[0:v]trim=start_frame=${String(start)},setpts=PTS-STARTPTS[a];[1:v]trim=end_frame=${String(piece.melt)},setpts=PTS-STARTPTS[b];[a][b]blend=all_expr='A*(1-${share})+B*${share}',format=yuv420p[v]`,
        ...['-map', '[v]', ...EXACT, melted],
      ]);
      parts.push(melted);
    }
    const body = join(dir, `body-${String(i)}.mp4`);
    ffmpeg([
      ...['-i', whole, '-vf'],
      `trim=start_frame=${String(piece.melt)}:end_frame=${String(piece.length - lent)},setpts=PTS-STARTPTS`,
      ...[...EXACT, body],
    ]);
    parts.push(body);
    console.log(
      `${(piece.at / FPS).toFixed(2).padStart(6)} s  ${piece.shot.id}, ${String(piece.length)} frames`,
    );
  }

  const cardFrames = await words.endCard(edit.end, dir);
  const card = join(dir, 'card.mp4');
  ffmpeg([
    ...['-framerate', String(FPS), '-i', join(dir, 'end-%05d.png'), '-vf'],
    /* A breath of grain: a dark, even glow shows its steps without it. */
    `${TO_FILM},format=yuv420p,noise=c0s=3:c0f=t+u`,
    ...[...EXACT, card],
  ]);
  parts.push(card);
  const total = end + cardFrames;
  const order = join(dir, 'parts.txt');
  writeFileSync(order, parts.map((p) => `file '${p}'`).join('\n'));

  /* The words, each with the seconds it is up. */
  const over: (Placed<Caption | Title> & { readonly fade: number })[] = [];
  if (!has('plain'))
    for (const piece of list) {
      const captions = piece.cut.mute === true ? [] : (piece.shot.captions ?? []);
      for (const p of onFilm(piece, captions)) over.push({ ...p, fade: CAPTION_FADE });
      const start = piece.at / FPS;
      for (const what of piece.cut.titles ?? [])
        over.push({ t: start + what.t, until: start + what.until, what, fade: TITLE_FADE });
    }
  const drawn = await words.draw(
    over.map((o) => o.what),
    dir,
  );
  const inputs: string[] = [];
  const graph = ['[0:v]null[v0]'];
  for (const [i, { t, until, fade }] of over.entries()) {
    const long = until - t;
    inputs.push('-loop', '1', '-framerate', String(FPS), '-t', long.toFixed(4));
    inputs.push('-i', drawn[i] ?? '');
    graph.push(
      `[${String(i + 1)}:v]format=rgba,fade=in:st=0:d=${String(fade)}:alpha=1,fade=out:st=${Math.max(0, long - fade).toFixed(3)}:d=${String(fade)}:alpha=1,${TO_FILM},format=yuva420p,setpts=PTS-STARTPTS+${t.toFixed(4)}/TB[w${String(i)}]`,
      `[v${String(i)}][w${String(i)}]overlay=0:0:eof_action=pass:format=auto[v${String(i + 1)}]`,
    );
  }
  graph.push(`[v${String(over.length)}]format=yuv420p[out]`);
  const picture = join(dir, 'picture.mp4');
  ffmpeg([
    ...['-f', 'concat', '-safe', '0', '-i', order, ...inputs],
    ...['-filter_complex', graph.join(';'), '-map', '[out]'],
    ...[
      '-c:v',
      'libx264',
      '-profile:v',
      'high',
      '-preset',
      half ? 'veryfast' : 'medium',
      '-crf',
      '16',
    ],
    ...['-pix_fmt', 'yuv420p', '-g', '48', '-r', String(FPS), ...BT709],
    ...['-movflags', '+faststart', picture],
  ]);
  const got = framesIn(picture);
  if (got !== total)
    throw new Error(`The film has ${String(got)} frames where ${String(total)} were planned`);

  mkdirSync(dirname(out), { recursive: true });
  if (has('plain')) ffmpeg(['-i', picture, '-c', 'copy', '-movflags', '+faststart', out]);
  else {
    const laid = lay(edit, list, end, total);
    for (const line of laid.said) console.log(`SOUND ${line}`);
    const heard = finish(picture, laid, join(dir, 'mix.wav'), out);
    const fine = Math.abs(heard.loudness + 14) <= 0.5 && heard.peak <= -1;
    console.log(
      `${fine ? 'sound' : 'SOUND WRONG'}: ${heard.loudness.toFixed(1)} LUFS, peak ${heard.peak.toFixed(1)} dBTP`,
    );
    if (!fine) process.exitCode = 1;
  }
  for (const line of builds([...used].map(readSlip))) console.log(`BUILD ${line}`);
  for (const note of notes) console.log(`NOTE ${note}`);
  /* Prints and the end card hold still on purpose, so standing still is asked of the takes, not of the film. */
  for (const fault of faults(looksOf(out), total, true)) console.log(`PICTURE ${fault}`);
  const joins = [...list.slice(1).map((p) => p.at + p.melt), end];
  sheets(
    out,
    total,
    joins,
    over.map((o) => (o.t + o.until) / 2),
  );
  console.log(
    `${out}: ${(total / FPS).toFixed(2)} s, ${String(total)} frames, ${String(list.length)} pieces`,
  );
} finally {
  await words.close();
  rmSync(dir, { recursive: true, force: true });
}
