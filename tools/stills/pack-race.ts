/**
 * Packs the landing's race: the street, the cast's strips and the shopping,
 * from the raw frames `shoot.ts` and `strip.ts` drew. One even grade, the
 * same on every picture so that he stands in the street's light; then cut,
 * laid in rows and saved. Prints the boxes that `site/race/raceArt.ts` holds.
 *
 *   npx tsx tools/stills/pack-race.ts <raw folder> <street.png> apps/client/public/media/landing/race [walk,run,lady]
 *
 * A list of strips at the end packs those and touches nothing else.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

/** Saturation, then a contrast curve: ImageMagick's, over the whole frame. */
const GRADE = ['-modulate', '100,116', '-sigmoidal-contrast', '3.8x54%'];
/** Pixels to a metre in the raw strips, and in the packed ones. */
const RAW_METRE = 360.2;
const METRE = 300;
/** His own spot on the floor, in a raw frame. */
const FOOT = [380, 555] as const;
/** The strips he moves in, and where the page's tests read what his feet did in them. */
const MOVES = ['walk', 'run', 'lady'];
const FEET = 'apps/client/src/site/race/raceFeet.json';

const [raw = '', street = '', out = '', some] = process.argv.slice(2);
const only = some?.split(',');

const every = (from: number, to: number, by: number): number[] =>
  Array.from({ length: Math.ceil((to - from) / by) }, (_, i) => from + i * by);
const STRIPS: Readonly<Record<string, readonly number[]>> = {
  walk: every(32, 48, 1),
  run: every(35, 55, 1),
  stand: [1],
  steady: [0],
  fall: [1, 2, 3, 4, 5, 6, 8, 10],
  pick: [1, 3, 5, 8, 11, 13, 15],
  lady: every(37, 53, 1),
  ladyStands: [0],
};
/** The shopping, from the bottom of the armful up, and how far each is laid over. */
const SHOPPING = [
  ['breakfast-cereal', 90],
  ['fresh-milk', 0],
  ['bread-loaf', 0],
  ['cone', 0],
  ['eggs-dozen', 0],
] as const;

const graded = (file: string): Buffer =>
  execFileSync('convert', [file, '-channel', 'RGB', ...GRADE, '+channel', 'png:-'], {
    maxBuffer: 1 << 28,
  });

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** What is drawn in a picture, down to the faintest edge worth keeping. */
async function inked(picture: Buffer, below = Infinity, solid = 10): Promise<Box> {
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const box = { left: info.width, top: info.height, right: 0, bottom: 0 };
  for (let y = 0; y < Math.min(info.height, below); y += 1)
    for (let x = 0; x < info.width; x += 1)
      if ((data[(y * info.width + x) * 4 + 3] ?? 0) > solid) {
        box.left = Math.min(box.left, x);
        box.right = Math.max(box.right, x + 1);
        box.top = Math.min(box.top, y);
        box.bottom = Math.max(box.bottom, y + 1);
      }
  return box;
}

/** The low sun throws his shadow past the edge of the frame, so the edge lets it go gently. */
const fading = (w: number, h: number): Buffer =>
  Buffer.from(
    `<svg width="${String(w)}" height="${String(h)}"><linearGradient id="f"><stop offset=".9"/><stop offset=".995" stop-opacity="0"/></linearGradient><rect width="100%" height="100%" fill="url(#f)"/></svg>`,
  );

/** Down the frame, the middle of where his soles are while he stands on one: the near foot is lower in the picture than the far one. */
async function standsOn(
  pictures: readonly Buffer[],
  frames: readonly number[],
  name: string,
): Promise<number> {
  const feet = JSON.parse(readFileSync(join(raw, `${name}.json`), 'utf8')) as number[][];
  const height = (i: number): number => Math.min(feet[i]?.[2] ?? 1, feet[i]?.[4] ?? 1);
  const down = Math.min(...frames.map(height)) + 0.004;
  const soles: number[] = [];
  for (const [k, i] of frames.entries())
    if (height(i) < down) soles.push((await inked(pictures[k] as Buffer, Infinity, 235)).bottom);
  return (Math.min(...soles) + Math.max(...soles)) / 2;
}

const kb = (file: string): string => `${(statSync(file).size / 1024).toFixed(0)} KB`;

mkdirSync(out, { recursive: true });
const scale = METRE / RAW_METRE;

for (const [name, frames] of Object.entries(STRIPS)) {
  if (only !== undefined && !only.includes(name)) continue;
  const pictures = frames.map((i) =>
    graded(join(raw, `${name}-${String(i).padStart(2, '0')}.png`)),
  );
  const boxes = await Promise.all(pictures.map((picture) => inked(picture)));
  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));
  const width = Math.max(...boxes.map((box) => box.right)) - left;
  const height = Math.max(...boxes.map((box) => box.bottom)) - top;
  const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
  const cells = await Promise.all(
    pictures.map((picture) =>
      sharp(picture)
        .extract({ left, top, width, height })
        .resize(w, h)
        .composite([{ input: fading(w, h), blend: 'dest-in' }])
        .png()
        .toBuffer(),
    ),
  );
  const file = join(out, name);
  const row = await sharp({
    create: { width: w * cells.length, height: h, channels: 4, background: '#0000' },
  })
    .composite(cells.map((input, i) => ({ input, left: i * w, top: 0 })))
    .png()
    .toBuffer();
  /* AVIF is half the weight; the few browsers without it get the other. */
  await sharp(row).avif({ quality: 38, effort: 7 }).toFile(`${file}.avif`);
  await sharp(row).webp({ quality: 62, alphaQuality: 60, effort: 6 }).toFile(`${file}.webp`);
  /* How far his head is over its middle height in each frame, metres: what he carries goes up with him. */
  const tops = boxes.map((box) => box.top);
  const middle = (Math.min(...tops) + Math.max(...tops)) / 2;
  if (MOVES.includes(name)) {
    const feet = JSON.parse(readFileSync(join(raw, `${name}.json`), 'utf8')) as number[][];
    const all = JSON.parse(readFileSync(FEET, 'utf8')) as Record<string, number[][]>;
    all[name] = frames.map((i) => (feet[i] ?? []).map((value) => Number(value.toFixed(3))));
    writeFileSync(FEET, `${JSON.stringify(all)}\n`);
    console.log(
      `${name} rises: ${tops.map((at) => ((middle - at) / RAW_METRE).toFixed(3)).join(', ')}`,
    );
  }
  const line = MOVES.includes(name) ? await standsOn(pictures, frames, name) : FOOT[1];
  const foot = [Math.round((FOOT[0] - left) * scale), Math.round((line - top) * scale)];
  console.log(
    `${name}: { frames: ${String(cells.length)}, box: [${String(w)}, ${String(h)}], foot: [${foot.join(', ')}] } ${kb(`${file}.avif`)}, ${kb(`${file}.webp`)}`,
  );
}

if (only !== undefined) process.exit(0);

for (const [name, laid] of SHOPPING) {
  const whole = graded(join(raw, `item-${name}-00.png`));
  /* Its shadow on the floor under it is not the thing. */
  const box = await inked(whole, 400);
  const file = join(out, `item-${name}.webp`);
  const info = await sharp(
    await sharp(whole)
      .extract({
        left: box.left,
        top: box.top,
        width: box.right - box.left,
        height: box.bottom - box.top,
      })
      .rotate(laid)
      .png()
      .toBuffer(),
  )
    .webp({ quality: 82 })
    .toFile(file);
  console.log(
    `${name}: ${(info.width / RAW_METRE).toFixed(3)} x ${(info.height / RAW_METRE).toFixed(3)} m ${kb(file)}`,
  );
}

/* The lamp that passes in front is close to the lens, so it is out of focus. */
const lamp = await sharp(join(raw, 'front-lamp-00.png'))
  .trim()
  .extend({ top: 20, bottom: 0, left: 20, right: 20, background: '#0000' })
  .blur(5)
  .webp({ quality: 60 })
  .toFile(join(out, 'lamp.webp'));
console.log(`lamp ${String(lamp.width)}x${String(lamp.height)} ${kb(join(out, 'lamp.webp'))}`);

const wall = graded(street);
for (const [name, width] of [
  ['street-tall', 3900],
  ['street-wide', 5200],
] as const) {
  const file = join(out, name);
  await sharp(wall).resize({ width }).avif({ quality: 46, effort: 6 }).toFile(`${file}.avif`);
  await sharp(wall).resize({ width }).webp({ quality: 56, effort: 6 }).toFile(`${file}.webp`);
  console.log(`${name} ${kb(`${file}.avif`)}, ${kb(`${file}.webp`)}`);
}
