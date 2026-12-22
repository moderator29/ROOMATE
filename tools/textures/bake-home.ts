/**
 * Bakes the rebuilt home's surfaces: old brick, velvet, leather and timber from
 * Poly Haven (CC0), and the living room's printed sheet (the rug, the jute
 * mat, the note on the ladder and the portrait over the fire), which is drawn here from our own shapes and our
 * own cast portrait.
 *
 * Usage: `NODE_USE_ENV_PROXY=1 pnpm tsx tools/textures/bake-home.ts [id ...]`
 *
 * A material goes to `textures/interior/<id>/` in the same three maps as
 * `bake-interior.ts`: colour (or a luminance grain the paint multiplies),
 * OpenGL normal, roughness. Every download is checked against the md5 the
 * API gives. All of it is logged in `ASSETS.csv`.
 */

import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  creaseHeights,
  matPixels,
  normalsOf,
  noteSvg,
  RUG_SHEET,
  rugPixels,
  runnerPixels,
} from './home-rug.ts';

const OUT = 'apps/client/public/assets/textures/interior';
const PRINTS = 'apps/client/public/assets/backdrops/loft-living-prints.webp';
const PRINTS_NORMAL = 'apps/client/public/assets/backdrops/loft-living-prints-normal.webp';
const USER_AGENT = 'asset-fetch/1.0';

interface Source {
  readonly slug: string;
  /** Luminance only: the part's own paint gives the colour. */
  readonly grain: boolean;
  readonly size: number;
  /** A grain's mean, 0 to 255. */
  readonly mean?: number;
  /** The smoothest it is ever let get, 0 to 1: its roughness is squeezed up over this. */
  readonly matt?: number;
  /** How deep the folds of long use go, laid over its own grain. */
  readonly creases?: number;
}

const SOURCES: Readonly<Record<string, Source>> = {
  'old-brick': { slug: 'red_brick', grain: false, size: 1024 },
  velvet: { slug: 'velour_velvet', grain: true, size: 512, mean: 232 },
  leather: { slug: 'brown_leather', grain: true, size: 512, mean: 214, matt: 0.62, creases: 3 },
  timber: { slug: 'oak_veneer_01', grain: true, size: 512, mean: 214 },
};

type FileEntry = { url: string; md5: string };
type Files = Record<string, Record<string, Record<string, FileEntry>> | undefined>;

async function download(files: Files, key: string): Promise<Buffer> {
  const entry = files[key]?.['1k']?.['jpg'];
  if (entry === undefined) throw new Error(`no ${key} map at 1k`);
  const response = await fetch(entry.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${entry.url}: HTTP ${String(response.status)}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (createHash('md5').update(bytes).digest('hex') !== entry.md5) {
    throw new Error(`${entry.url}: md5 mismatch`);
  }
  return bytes;
}

async function grain(bytes: Buffer, size: number, mean: number): Promise<Buffer> {
  const { data } = await sharp(bytes)
    .resize(size, size)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const sum = data.reduce((total, value) => total + value, 0);
  const scale = mean / Math.max(1, sum / data.length);
  const out = Buffer.from(data.map((value) => Math.min(255, Math.round(value * scale))));
  return sharp(out, { raw: { width: size, height: size, channels: 1 } })
    .png()
    .toBuffer();
}

async function bakeMaterial(id: string, source: Source): Promise<void> {
  const response = await fetch(`https://api.polyhaven.com/files/${source.slug}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok) throw new Error(`files/${source.slug}: HTTP ${String(response.status)}`);
  const files = (await response.json()) as Files;
  const dir = join(OUT, id);
  await mkdir(dir, { recursive: true });
  const colour = await download(files, 'Diffuse');
  const { size } = source;
  const plain = source.grain ? await grain(colour, size, source.mean ?? 236) : colour;
  const folds = source.creases === undefined ? null : creaseHeights(size);
  /* Dirt and shade sit in a fold, so it is darker as well as bent. */
  const drawn =
    folds === null
      ? plain
      : await sharp(plain)
          .toColourspace('srgb')
          .composite([
            {
              input: Buffer.from(
                Uint8Array.from({ length: size * size * 3 }, (_, i) =>
                  Math.round(255 * (0.84 + 0.16 * (folds[Math.floor(i / 3)] ?? 1))),
                ),
              ),
              raw: { width: size, height: size, channels: 3 },
              blend: 'multiply',
            },
          ])
          .png()
          .toBuffer();
  await sharp(drawn).resize(size, size).webp({ quality: 80 }).toFile(join(dir, 'color.webp'));
  const lie = sharp(await download(files, 'nor_gl')).resize(size, size);
  if (folds !== null) {
    const bent = normalsOf(folds, size, size, source.creases ?? 0, true);
    lie.composite([
      { input: bent, raw: { width: size, height: size, channels: 3 }, blend: 'overlay' },
    ]);
  }
  await lie.webp({ quality: 80 }).toFile(join(dir, 'normal.webp'));
  const matt = source.matt ?? 0;
  await sharp(await download(files, 'Rough'))
    .resize(size / 2, size / 2)
    .linear(1 - matt, matt * 255)
    .webp({ quality: 76 })
    .toFile(join(dir, 'rough.webp'));
  console.log(`${id}: baked from ${source.slug}`);
}

/** The rug fills the top of the sheet; the portrait sits under it. */
async function bakePrints(): Promise<void> {
  const { width, height, rug, portrait, mat, note, runner } = RUG_SHEET;
  const face = await sharp('apps/client/public/assets/portraits/boss-head.png')
    .resize(portrait.width, portrait.height, { fit: 'contain', background: '#00000000' })
    .toBuffer();
  const ground = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(portrait.width)}" height="${String(portrait.height)}">
      <defs><radialGradient id="g" cx="50%" cy="42%" r="70%">
        <stop offset="0" stop-color="#7a5a34"/><stop offset="0.55" stop-color="#4a3524"/><stop offset="1" stop-color="#241a14"/>
      </radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  const woven = [
    { weave: rugPixels(), at: rug, strength: 1.5 },
    { weave: matPixels(), at: mat, strength: 1.3 },
    { weave: runnerPixels(), at: runner, strength: 1 },
  ];
  const laid = (input: Buffer, at: typeof rug | typeof mat | typeof runner) => ({
    input,
    raw: { width: at.width, height: at.height, channels: 3 as const },
    left: at.left,
    top: at.top,
  });
  await sharp({ create: { width, height, channels: 3, background: '#2c2621' } })
    .composite([
      ...woven.map(({ weave, at }) => laid(weave.colour, at)),
      { input: ground, left: portrait.left, top: portrait.top },
      { input: face, left: portrait.left, top: portrait.top + 10 },
      { input: Buffer.from(noteSvg()), left: note.left, top: note.top },
    ])
    .webp({ quality: 84 })
    .toFile(PRINTS);
  /* Flat everywhere but the wool and the jute. Half the size: light only needs the lie of it. */
  const relief = await sharp({ create: { width, height, channels: 3, background: '#8080ff' } })
    .composite(
      woven.map(({ weave, at, strength }) =>
        laid(normalsOf(weave.height, at.width, at.height, strength), at),
      ),
    )
    .png()
    .toBuffer();
  await sharp(relief)
    .resize(width / 2, height / 2)
    .webp({ quality: 74 })
    .toFile(PRINTS_NORMAL);
  console.log('loft-living-prints: drawn');
}

const only = new Set(process.argv.slice(2));
for (const [id, source] of Object.entries(SOURCES)) {
  if (only.size === 0 || only.has(id)) await bakeMaterial(id, source);
}
if (only.size === 0 || only.has('prints')) await bakePrints();
