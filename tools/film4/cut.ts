/**
 * Cuts film 4, "The World", from the takes `render.ts` left on disk:
 *
 *   flock /tmp/roomate-render-film4.lock nice npx tsx tools/film4/cut.ts --cards
 *   nice npx tsx tools/film4/cut.ts [--out docs/films/film4-world.mp4]
 *
 * `--cards` draws the title cards in a browser, once, while capturing; the
 * edit itself then runs with no browser, so the machine is free for the next film.
 *
 * - The picture: every take in `WORLD_SHOTS` order, a short dissolve
 *   between each, the crown and the wordmark over the opening skyline, and
 *   the end card (`WORLD_CARD`) drawn in the game's own type.
 * - The sound: the game's own night music, soft, under each place's own
 *   sound (the shot's `sound` layers, crossfaded on the dissolves), no
 *   voice; loudness-normalised to -14 LUFS, as the other films are.
 * - A contact sheet beside the film: one frame from the middle of every take.
 *
 * A shot with no take on disk is left out, and named.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import {
  TAKE_OFF_LINES,
  WORLD_CARD,
  WORLD_SHOTS,
  type WorldShot,
} from '../../packages/content/src/index.ts';
import { VOICEOVER_LEAD, cleanTake } from '../audio/voiceover.ts';
import { renderMusic } from '../../apps/client/src/audio/synth/music.ts';
import { readMono, writeWav } from '../audio/wav.ts';
import { isBlank } from './blank.ts';

const FFMPEG = '/usr/bin/ffmpeg';
const FFPROBE = '/usr/bin/ffprobe';
const RATE = 48_000;
const FPS = 24;
/** The dissolve between shots, seconds: quick, never a hard jump. */
const DISSOLVE = 0.4;
const TAKES = resolve('docs/films/takes/film4');
/** The title cards, drawn once by `--cards` while the browser is ours, so the edit itself needs none. */
const CARDS = join(TAKES, 'cards');
/**
 * Takes rendered before their move was shortened, cut where the move still
 * reads (seconds): past it the lens ran into a head or a wall.
 */
const TRIM: Readonly<Record<string, number>> = {
  'check-in': 3.4,
  gate: 3.2,
  platform: 3.8,
  beach: 3.4,
  saloon: 3.8,
  restaurant: 3.6,
  showroom: 3.6,
};
/**
 * Takes that do not make the film: the walk ran into a wall or a coat rack
 * (the flat, the reception, the bed), or the page is a bare studio (car-follow).
 */
const LEFT_OUT: ReadonlySet<string> = new Set(['flat', 'reception', 'bed', 'car-follow']);
const PUBLIC = resolve('apps/client/public');
const AUDIO = join(PUBLIC, 'assets/audio');
const VOICEOVER = resolve('assets/library/voiceover');

function seconds(path: string): number {
  return Number(
    execFileSync(
      FFPROBE,
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
      {
        encoding: 'utf8',
      },
    ).trim(),
  );
}

/** The opening's wordmark (its own crown on it) (transparent) and the end card, in the game's type. */
async function drawCards(
  dir: string,
  width: number,
  height: number,
): Promise<{ open: string; card: string }> {
  const font = (file: string): string => `url(file://${join(PUBLIC, 'fonts', file)})`;
  const page = (body: string, background: string): string => `<!doctype html><html><head><style>
@font-face { font-family: Baloo; font-weight: 700; src: ${font('baloo-2-700-latin.woff2')}; }
@font-face { font-family: Nunito; font-weight: 600; src: ${font('nunito-600-latin.woff2')}; }
html, body { margin: 0; width: ${String(width)}px; height: ${String(height)}px; background: ${background}; }
.stack { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.line { font-family: Nunito; font-weight: 600; color: #f4efe6; letter-spacing: 0.04em; }
.tease { font-family: Baloo; font-weight: 700; color: #f5b427; letter-spacing: 0.32em; text-transform: uppercase; }
</style></head><body>${body}</body></html>`;
  const mark = `file://${join(PUBLIC, 'brand/wordmark.svg')}`;
  const unit = height / 720;
  const open = page(
    `<div class="stack" style="background: radial-gradient(ellipse at center, rgba(8,10,24,0.42) 0%, rgba(8,10,24,0) 62%);">
<img src="${mark}" style="height:${String(150 * unit)}px" /></div>`,
    'transparent',
  );
  const card = page(
    `<div class="stack" style="background: radial-gradient(ellipse at 50% 42%, #1b2142 0%, #0b0d1c 70%);">
<img src="${mark}" style="height:${String(160 * unit)}px" />
<div class="line" style="font-size:${String(34 * unit)}px; margin-top:${String(26 * unit)}px">${WORLD_CARD.line}</div>
<div class="tease" style="font-size:${String(22 * unit)}px; margin-top:${String(34 * unit)}px">${WORLD_CARD.tease}</div></div>`,
    '#0b0d1c',
  );
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--no-sandbox', '--allow-file-access-from-files'],
  });
  try {
    const tab = await browser.newPage({ viewport: { width, height } });
    const out = { open: join(dir, 'open.png'), card: join(dir, 'card.png') };
    for (const [html, path, omit] of [
      [open, out.open, true],
      [card, out.card, false],
    ] as const) {
      const file = join(dir, `${path.endsWith('open.png') ? 'open' : 'card'}.html`);
      writeFileSync(file, html);
      await tab.goto(`file://${file}`);
      await tab.evaluate(() => document.fonts.ready);
      await tab.waitForTimeout(300);
      await tab.screenshot({ path, omitBackground: omit });
    }
    return out;
  } finally {
    await browser.close();
  }
}

interface Placed {
  readonly id: string;
  readonly file: string;
  readonly start: number;
  readonly length: number;
  readonly sound: readonly string[];
  readonly film3: WorldShot['film3'];
}

/** The takes in order, where each starts on the film's clock once the dissolves overlap them. */
function placeTakes(): Placed[] {
  const placed: Placed[] = [];
  let at = 0;
  for (const shot of WORLD_SHOTS) {
    const file = join(TAKES, `${shot.id}.mp4`);
    if (LEFT_OUT.has(shot.id)) continue;
    if (!existsSync(file)) {
      console.log(`no take for ${shot.id}: left out`);
      continue;
    }
    const length = Math.min(seconds(file), TRIM[shot.id] ?? Infinity);
    if (isBlank(file, length)) {
      console.log(`${shot.id} is blank: left out`);
      continue;
    }
    placed.push({ id: shot.id, file, start: at, length, sound: shot.sound, film3: shot.film3 });
    at += length - DISSOLVE;
  }
  return placed;
}

function picture(
  placed: readonly Placed[],
  cards: { open: string; card: string },
  out: string,
): number {
  const inputs: string[] = [];
  const graph: string[] = [];
  placed.forEach((p, i) => {
    inputs.push('-t', p.length.toFixed(3), '-i', p.file);
    graph.push(
      `[${String(i)}:v]fps=${String(FPS)},format=yuv420p,setpts=PTS-STARTPTS[v${String(i)}]`,
    );
  });
  const cardIndex = placed.length;
  inputs.push(
    '-loop',
    '1',
    '-t',
    String(WORLD_CARD.seconds),
    '-framerate',
    String(FPS),
    '-i',
    cards.card,
  );
  graph.push(`[${String(cardIndex)}:v]format=yuv420p,setpts=PTS-STARTPTS[v${String(cardIndex)}]`);
  let last = 'v0';
  let length = placed[0]?.length ?? 0;
  for (let i = 1; i <= cardIndex; i += 1) {
    const fade = i === cardIndex ? 0.9 : DISSOLVE;
    const offset = length - fade;
    const next = `x${String(i)}`;
    graph.push(
      `[${last}][v${String(i)}]xfade=transition=fade:duration=${String(fade)}:offset=${offset.toFixed(3)}[${next}]`,
    );
    length = offset + (i === cardIndex ? WORLD_CARD.seconds : (placed[i]?.length ?? 0));
    last = next;
  }
  /* The crown and the wordmark over the opening skyline, eased in and out. */
  const openIndex = cardIndex + 1;
  inputs.push('-loop', '1', '-t', '6', '-framerate', String(FPS), '-i', cards.open);
  graph.push(
    `[${String(openIndex)}:v]format=rgba,fade=in:st=1.4:d=0.9:alpha=1,fade=out:st=4.4:d=0.9:alpha=1[ov]`,
    `[${last}][ov]overlay=0:0:eof_action=pass,fade=in:st=0:d=0.8,format=yuv420p[out]`,
  );
  execFileSync(FFMPEG, [
    ...['-v', 'error', '-y', ...inputs],
    ...['-filter_complex', graph.join(';'), '-map', '[out]'],
    ...[
      '-c:v',
      'libx264',
      '-preset',
      'slow',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      '-r',
      String(FPS),
    ],
    ...['-movflags', '+faststart', out],
  ]);
  return length;
}

/** Each place's sound under its shot, crossfaded over the dissolves; the music soft beneath. */
function sound(placed: readonly Placed[], total: number, wav: string): void {
  const n = Math.round(total * RATE);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const cache = new Map<string, Float32Array>();
  const load = (name: string): Float32Array => {
    const hit = cache.get(name);
    if (hit !== undefined) return hit;
    const read = readMono(join(AUDIO, `${name}.mp3`), RATE, FFMPEG);
    cache.set(name, read);
    return read;
  };
  const edge = Math.round(DISSOLVE * RATE * 1.5);
  const layOnce = (clip: Float32Array, at: number, gain: number): void => {
    for (let i = 0; i < clip.length; i += 1) {
      const j = at + i;
      if (j < 0) continue;
      if (j >= n) break;
      const v = (clip[i] ?? 0) * gain;
      left[j] = (left[j] ?? 0) + v;
      right[j] = (right[j] ?? 0) + v;
    }
  };
  for (const p of placed) {
    const from = Math.round(Math.max(0, p.start - DISSOLVE * 0.5) * RATE);
    const span = Math.round((p.length + DISSOLVE) * RATE);
    p.sound.forEach((name, layer) => {
      const clip = load(name);
      /* A voice on the tannoy: the chime, then the call, a beat into the shot, said once. */
      if (name.startsWith('radio/')) {
        const at = from + Math.round(0.9 * RATE);
        layOnce(load('radio/pa-chime'), at - Math.round(0.9 * RATE), 0.35);
        layOnce(clip, at, 0.75);
        return;
      }
      const oneShot = clip.length < 4 * RATE;
      /* The bed (first layer) full; the rest under it; a one-off a second in, once. */
      const gain = oneShot ? 0.32 : layer === 0 ? 0.55 : 0.3;
      if (oneShot) {
        layOnce(clip, from + Math.round(1.1 * RATE), gain);
        return;
      }
      for (let i = 0; i < span; i += 1) {
        const j = from + i;
        if (j >= n) break;
        const fade = Math.min(1, i / edge, (span - i) / edge);
        const v = (clip[i % clip.length] ?? 0) * gain * fade;
        /* A little width: the ambience leans a touch left and right by layer. */
        left[j] = (left[j] ?? 0) + v * (layer % 2 === 0 ? 1 : 0.8);
        right[j] = (right[j] ?? 0) + v * (layer % 2 === 0 ? 0.8 : 1);
      }
    });
  }
  /* A film 3 moment keeps its own lines, said where its picture says them. */
  for (const p of placed) {
    const stretch = p.film3;
    if (stretch === undefined) continue;
    for (const line of TAKE_OFF_LINES) {
      if (line.at < stretch.from || line.at + line.maxSeconds > stretch.to + 0.3) continue;
      const take = cleanTake(VOICEOVER, line.id, RATE, FFMPEG);
      if (take === null) continue;
      layOnce(take, Math.round((p.start + line.at - stretch.from + VOICEOVER_LEAD) * RATE), 1);
    }
  }
  const music = renderMusic('night', total, RATE);
  const cardAt = total - WORLD_CARD.seconds;
  for (let i = 0; i < n; i += 1) {
    const t = i / RATE;
    /* In over the first two seconds, up a little for the card, out over the last two. */
    const swell = t > cardAt ? 0.62 : 0.4;
    const gain = Math.min(1, t / 2, (total - t) / 2) * swell;
    left[i] =
      (left[i] ?? 0) * Math.min(1, (cardAt + 1 - t) / 1.2 + 0.25) + (music.left[i] ?? 0) * gain;
    right[i] =
      (right[i] ?? 0) * Math.min(1, (cardAt + 1 - t) / 1.2 + 0.25) + (music.right[i] ?? 0) * gain;
  }
  writeWav(wav, RATE, [left, right]);
}

function mux(picturePath: string, wav: string, out: string): void {
  const target = 'I=-14:TP=-1.5:LRA=11';
  const measured = execFileSync(
    'bash',
    [
      '-c',
      `${FFMPEG} -hide_banner -i "${wav}" -af loudnorm=${target}:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p'`,
    ],
    { encoding: 'utf8' },
  );
  const m = JSON.parse(measured) as Record<string, string>;
  const second = [
    target,
    `measured_I=${m['input_i'] ?? '-14'}`,
    `measured_TP=${m['input_tp'] ?? '-1'}`,
    `measured_LRA=${m['input_lra'] ?? '7'}`,
    `measured_thresh=${m['input_thresh'] ?? '-24'}`,
    `offset=${m['target_offset'] ?? '0'}`,
    'linear=true',
  ].join(':');
  execFileSync(FFMPEG, [
    ...['-v', 'error', '-y', '-i', picturePath, '-i', wav, '-map', '0:v:0', '-map', '1:a:0'],
    ...['-c:v', 'copy', '-af', `loudnorm=${second},aresample=48000`, '-c:a', 'aac', '-b:a', '192k'],
    ...['-shortest', '-movflags', '+faststart', out],
  ]);
}

function contactSheet(placed: readonly Placed[], out: string, dir: string): void {
  const stills = placed.map((p, i) => {
    const path = join(dir, `c${String(i).padStart(3, '0')}.jpg`);
    execFileSync(FFMPEG, [
      ...['-v', 'error', '-y', '-ss', (p.length / 2).toFixed(2), '-i', p.file],
      ...['-frames:v', '1', '-vf', 'scale=320:180', path],
    ]);
    return path;
  });
  const columns = 8;
  const rows = Math.ceil(stills.length / columns);
  execFileSync(FFMPEG, [
    ...['-v', 'error', '-y', '-framerate', '1', '-i', join(dir, 'c%03d.jpg')],
    ...[
      '-frames:v',
      '1',
      '-vf',
      `tile=${String(columns)}x${String(rows)}:padding=4:color=0x0b0d1c`,
    ],
    out,
  ]);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--cards')) {
    mkdirSync(CARDS, { recursive: true });
    const cards = await drawCards(CARDS, 1280, 720);
    console.log(`drew ${cards.open} and ${cards.card}`);
    return;
  }
  const cards = { open: join(CARDS, 'open.png'), card: join(CARDS, 'card.png') };
  if (!existsSync(cards.open) || !existsSync(cards.card)) {
    throw new Error('No title cards: run tools/film4/cut.ts --cards (needs the browser) first.');
  }
  const at = args.indexOf('--out');
  const out = resolve(at >= 0 ? (args[at + 1] ?? '') : 'docs/films/film4-world.mp4');
  const placed = placeTakes();
  if (placed.length === 0) throw new Error('No takes on disk: run tools/film4/render.ts first.');
  const dir = mkdtempSync(join(tmpdir(), 'roomate-film4-cut-'));
  try {
    const pictureFile = join(dir, 'picture.mp4');
    const total = picture(placed, cards, pictureFile);
    const wav = join(dir, 'mix.wav');
    sound(placed, total, wav);
    mkdirSync(dirname(out), { recursive: true });
    mux(pictureFile, wav, out);
    contactSheet(placed, out.replace(/\.mp4$/, '-contact.jpg'), dir);
    console.log(`wrote ${out}: ${total.toFixed(1)} s, ${String(placed.length)} shots`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

await main();
