/**
 * The kit's textured surfaces: one Poly Haven CC0 set per material, read
 * once at 1K, cut to 512 px and moved onto ROOMATE's palette.
 *
 * Fabrics, leather and stone are neutralised to a light grey with their
 * weave or veining kept, so one texture is worn in cream, sage, terracotta
 * or charcoal by a colour factor, and every sofa, cushion and rug in the
 * kit shares the same weave at the same density. Woods keep their own
 * colour, warmed slightly so oak reads as the honey oak of the references.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/props/cli.ts surfaces
 *
 * Downloads go to `tools/props/.cache/` (not committed); every file is
 * checked against the md5 Poly Haven's API gives.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const USER_AGENT = 'roomate-asset-research/1.0';
export const CACHE = fileURLToPath(new URL('./.cache/', import.meta.url));
const SIZE = 512;

export interface SurfaceDef {
  /** The Poly Haven texture slug; its page is https://polyhaven.com/a/<slug>. `brushed` is drawn by us. */
  readonly slug: string;
  readonly author: string;
  /** 1 for metals: the ORM map's blue channel. */
  readonly metal?: number;
  /** `neutral` greys the colour map so a tint sets the colour; `natural` keeps it. */
  readonly mode: 'neutral' | 'natural';
  /** Metres one repeat covers, from the page's real-world dimensions. */
  readonly tileMetres: number;
  /** For neutral maps: how much of the light and dark variation to keep (0..1). */
  readonly contrast?: number;
  /** Multiplies the roughness map: lacquered wood is smoother than the raw scan. */
  readonly roughnessScale?: number;
}

export const SURFACES = {
  oak: {
    slug: 'oak_veneer_01',
    author: 'Jenelle van Heerden',
    mode: 'natural',
    tileMetres: 1.83,
    roughnessScale: 0.85,
  },
  walnut: {
    slug: 'natural_walnut_veneer',
    author: 'Jenelle van Heerden',
    mode: 'natural',
    tileMetres: 1,
    roughnessScale: 0.8,
  },
  linen: {
    slug: 'rough_linen',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: 0.27,
    contrast: 0.7,
  },
  boucle: {
    slug: 'wool_boucle',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: 0.33,
    contrast: 0.8,
  },
  leather: {
    slug: 'brown_leather',
    author: 'Rob Tuytel',
    mode: 'neutral',
    tileMetres: 0.4,
    contrast: 0.6,
  },
  velvet: {
    slug: 'velour_velvet',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: 0.28,
    contrast: 0.7,
  },
  knit: {
    slug: 'knitted_fleece',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: 0.27,
    contrast: 0.8,
  },
  terry: {
    slug: 'terry_cloth',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: 0.36,
    contrast: 0.7,
  },
  concrete: {
    slug: 'concrete_floor_01',
    author: 'Rob Tuytel',
    mode: 'neutral',
    tileMetres: 2,
    contrast: 0.5,
  },
  marble: {
    slug: 'marble_01',
    author: 'Rob Tuytel',
    mode: 'neutral',
    tileMetres: 1.5,
    contrast: 0.9,
    roughnessScale: 0.5,
  },
  brushed: {
    slug: 'brushed',
    author: 'EBEN STUDIO for ROOMATE',
    mode: 'neutral',
    tileMetres: 0.12,
    metal: 1,
  },
  terrazzo: {
    slug: 'terrazzo_tiles',
    author: 'Amal Kumar',
    mode: 'natural',
    tileMetres: 2,
    roughnessScale: 0.8,
  },
} as const satisfies Record<string, SurfaceDef>;

export type SurfaceId = keyof typeof SURFACES;

export const isSurfaceId = (value: string): value is SurfaceId => Object.hasOwn(SURFACES, value);

export interface SurfaceImages {
  readonly colour: Buffer;
  readonly normal: Buffer;
  /** Occlusion 1 in red, roughness in green, metal 0 in blue. */
  readonly orm: Buffer;
}

type FileEntry = { url: string; md5: string };

async function download(entry: FileEntry): Promise<Buffer> {
  const response = await fetch(entry.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${entry.url}: HTTP ${String(response.status)}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const md5 = createHash('md5').update(bytes).digest('hex');
  if (md5 !== entry.md5) throw new Error(`${entry.url}: md5 mismatch`);
  return bytes;
}

function pick(files: unknown, map: string): FileEntry {
  const entry = (files as Record<string, Record<string, Record<string, FileEntry>>>)[map]?.['1k']?.[
    'jpg'
  ];
  if (entry === undefined) throw new Error(`no 1k jpg ${map}`);
  return entry;
}

/** Fetches the three 1K maps of a surface into the cache, once. */
export async function fetchSurface(id: SurfaceId): Promise<void> {
  const def: SurfaceDef = SURFACES[id];
  if (def.slug === 'brushed') return;
  const dir = join(CACHE, 'surfaces', def.slug);
  if (existsSync(join(dir, 'rough.jpg'))) return;
  mkdirSync(dir, { recursive: true });
  const response = await fetch(`https://api.polyhaven.com/files/${def.slug}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok) throw new Error(`files/${def.slug}: HTTP ${String(response.status)}`);
  const files: unknown = await response.json();
  for (const [map, name] of [
    ['Diffuse', 'diff.jpg'],
    ['nor_gl', 'nor.jpg'],
    ['Rough', 'rough.jpg'],
  ] as const) {
    writeFileSync(join(dir, name), await download(pick(files, map)));
  }
  console.log(`surface ${id}: ${def.slug} fetched`);
}

const memo = new Map<SurfaceId, SurfaceImages>();

/** The 512 px WebP maps of a surface, made from the cached 1K download. */
export async function surfaceImages(id: SurfaceId): Promise<SurfaceImages> {
  const cached = memo.get(id);
  if (cached) return cached;
  await fetchSurface(id);
  const def: SurfaceDef = SURFACES[id];
  if (def.slug === 'brushed') {
    const images = await brushedImages();
    memo.set(id, images);
    return images;
  }
  const dir = join(CACHE, 'surfaces', def.slug);
  const diff = readFileSync(join(dir, 'diff.jpg'));
  let colour: Buffer;
  if (def.mode === 'neutral') {
    // Grey, centred on a light value, with only part of the variation kept.
    const grey = sharp(diff).resize(SIZE, SIZE).greyscale();
    const { channels } = await grey.clone().stats();
    const mean = channels[0]?.mean ?? 128;
    const keep = def.contrast ?? 0.7;
    const target = 214;
    colour = await grey
      .linear(keep, target - keep * mean)
      .toColourspace('srgb')
      .webp({ quality: 88 })
      .toBuffer();
  } else {
    colour = await sharp(diff)
      .resize(SIZE, SIZE)
      .modulate({ saturation: 0.92, brightness: 1.06 })
      .webp({ quality: 88 })
      .toBuffer();
  }
  const normal = await sharp(join(dir, 'nor.jpg'))
    .resize(SIZE, SIZE)
    .webp({ quality: 90 })
    .toBuffer();
  const rough = await sharp(join(dir, 'rough.jpg'))
    .resize(SIZE, SIZE)
    .greyscale()
    .linear(def.roughnessScale ?? 1, 0)
    .raw()
    .toBuffer();
  const orm = Buffer.alloc(SIZE * SIZE * 3);
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    orm[i * 3] = 255;
    orm[i * 3 + 1] = rough[i] ?? 200;
    orm[i * 3 + 2] = 0;
  }
  const images = {
    colour,
    normal,
    orm: await sharp(orm, { raw: { width: SIZE, height: SIZE, channels: 3 } })
      .webp({ quality: 90 })
      .toBuffer(),
  };
  memo.set(id, images);
  return images;
}

export const surfacePage = (id: SurfaceId): string =>
  `https://polyhaven.com/a/${SURFACES[id].slug}`;

/**
 * Brushed metal, drawn by us: fine streaks along v in colour, roughness and a
 * faint normal ripple, from a seeded sequence so every build matches. Worn in
 * a palette colour (steel, black anodised, brass) by the tint.
 */
async function brushedImages(): Promise<SurfaceImages> {
  let seed = 1234567;
  const random = (): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  // One streak value per row, blended with a little per-pixel grain.
  const rows = Array.from({ length: SIZE }, () => random());
  const smooth = rows.map(
    (_, y) =>
      ((rows[y] ?? 0) * 2 + (rows[(y + 1) % SIZE] ?? 0) + (rows[(y + SIZE - 1) % SIZE] ?? 0)) / 4,
  );
  const colour = Buffer.alloc(SIZE * SIZE * 3);
  const normal = Buffer.alloc(SIZE * SIZE * 3);
  const orm = Buffer.alloc(SIZE * SIZE * 3);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      // Streaks run along v, the same axis wood grain runs along.
      const streak = smooth[x] ?? 0.5;
      const slope = (smooth[(x + 1) % SIZE] ?? 0.5) - (smooth[(x + SIZE - 1) % SIZE] ?? 0.5);
      const grain = random() * 0.25;
      const o = (y * SIZE + x) * 3;
      const v = Math.round(206 + (streak + grain) * 9);
      colour.set([v, v, v], o);
      normal.set([Math.round(128 + slope * 14), 128, 255], o);
      orm.set([255, Math.round(78 + (streak * 0.6 + grain) * 26), 255], o);
    }
  }
  const webp = (data: Buffer): Promise<Buffer> =>
    sharp(data, { raw: { width: SIZE, height: SIZE, channels: 3 } })
      .webp({ quality: 90 })
      .toBuffer();
  return { colour: await webp(colour), normal: await webp(normal), orm: await webp(orm) };
}
