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
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  SHARED_MAPS,
  type LibraryMaterialId,
} from '../../packages/content/src/materials/library.ts';

const USER_AGENT = 'roomate-asset-research/1.0';
export const CACHE = fileURLToPath(new URL('./.cache/', import.meta.url));
const SIZE = 512;

export interface SurfaceDef {
  /** The texture's id: a Poly Haven slug (https://polyhaven.com/a/<slug>), or an ambientCG id with `site`. `brushed` is drawn by us. */
  readonly slug: string;
  /** Where it comes from: Poly Haven unless set. Both are CC0. */
  readonly site?: 'ambientcg';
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
  /**
   * The shared library material this surface is: a neutral surface worn with
   * no tint takes the library's colour, and a fabric takes its sheen.
   */
  readonly material?: LibraryMaterialId;
}

export const SURFACES = {
  oak: {
    slug: 'oak_veneer_01',
    author: 'Jenelle van Heerden',
    mode: 'natural',
    tileMetres: SHARED_MAPS['wood-grain'].metresPerTile,
    roughnessScale: 0.85,
    material: 'oak',
  },
  walnut: {
    // One grain for every wood (MAT-004): the oak veneer greyed and worn in the library's walnut.
    // The walnut veneer scan read as grey, bleached wood beside the kit's dark walnut finishes.
    slug: 'oak_veneer_01',
    author: 'Jenelle van Heerden',
    mode: 'neutral',
    tileMetres: SHARED_MAPS['wood-grain'].metresPerTile,
    contrast: 1.1,
    roughnessScale: 0.9,
    material: 'walnut',
  },
  linen: {
    slug: 'rough_linen',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: SHARED_MAPS['linen-weave'].metresPerTile,
    contrast: 0.7,
    material: 'linen',
  },
  boucle: {
    slug: 'wool_boucle',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: 0.33,
    contrast: 0.8,
    material: 'boucle',
  },
  leather: {
    slug: 'brown_leather',
    author: 'Rob Tuytel',
    mode: 'neutral',
    tileMetres: SHARED_MAPS['leather'].metresPerTile,
    contrast: 0.6,
    material: 'leather',
  },
  velvet: {
    slug: 'velour_velvet',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: 0.28,
    contrast: 0.7,
    material: 'velvet',
  },
  knit: {
    slug: 'knitted_fleece',
    author: 'colormass, Rico Cilliers',
    mode: 'neutral',
    tileMetres: SHARED_MAPS['wool-knit'].metresPerTile,
    contrast: 0.8,
    material: 'wool',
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
    tileMetres: SHARED_MAPS['concrete'].metresPerTile,
    contrast: 0.5,
    material: 'concrete',
  },
  marble: {
    slug: 'marble_01',
    author: 'Rob Tuytel',
    mode: 'neutral',
    tileMetres: 1.5,
    contrast: 0.9,
    roughnessScale: 0.5,
    material: 'marble',
  },
  'marble-veined': {
    slug: 'Marble012',
    site: 'ambientcg',
    author: 'ambientCG (Lennart Demes)',
    mode: 'neutral',
    tileMetres: SHARED_MAPS['marble-veins'].metresPerTile,
    contrast: 1.3,
    roughnessScale: 0.35,
    material: 'marble',
  },
  nubby: {
    slug: 'nubby',
    author: 'EBEN STUDIO for ROOMATE',
    mode: 'neutral',
    tileMetres: SHARED_MAPS['boucle'].metresPerTile,
    material: 'boucle',
  },
  leaves: {
    slug: 'leaves',
    author: 'EBEN STUDIO for ROOMATE',
    mode: 'neutral',
    tileMetres: 0.6,
  },
  brushed: {
    slug: 'brushed',
    author: 'EBEN STUDIO for ROOMATE',
    mode: 'neutral',
    tileMetres: SHARED_MAPS['brushed'].metresPerTile,
    metal: 1,
    material: 'brushed-steel',
  },
  plaster: {
    slug: 'Plaster001',
    site: 'ambientcg',
    author: 'ambientCG',
    mode: 'neutral',
    tileMetres: SHARED_MAPS.plaster.metresPerTile,
    contrast: 0.6,
    material: 'plaster',
  },
  terrazzo: {
    slug: 'terrazzo_tiles',
    author: 'Amal Kumar',
    mode: 'natural',
    tileMetres: SHARED_MAPS['terrazzo'].metresPerTile,
    roughnessScale: 0.8,
    material: 'terrazzo',
  },
} as const satisfies Record<string, SurfaceDef>;

export type SurfaceId = keyof typeof SURFACES;

/** Surfaces drawn in code here rather than downloaded, each with its credit name. */
export const DRAWN: Readonly<Partial<Record<SurfaceId, string>>> = {
  brushed: 'Brushed metal',
  nubby: 'Nubby boucle',
  leaves: 'Clipped leaves',
};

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
  if (DRAWN[id] !== undefined) return;
  const dir = join(CACHE, 'surfaces', def.slug);
  if (existsSync(join(dir, 'rough.jpg'))) return;
  mkdirSync(dir, { recursive: true });
  if (def.site === 'ambientcg') {
    fetchAmbientCg(def.slug, dir);
    console.log(`surface ${id}: ${def.slug} fetched`);
    return;
  }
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
  if (DRAWN[id] !== undefined) {
    const images =
      id === 'brushed'
        ? await brushedImages()
        : id === 'nubby'
          ? await nubbyImages()
          : await leavesImages();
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

export const surfacePage = (id: SurfaceId): string => {
  const def: SurfaceDef = SURFACES[id];
  return def.site === 'ambientcg'
    ? `https://ambientcg.com/a/${def.slug}`
    : `https://polyhaven.com/a/${def.slug}`;
};

/** The licence page that covers a surface's site. */
export const surfaceLicence = (id: SurfaceId): string => {
  const def: SurfaceDef = SURFACES[id];
  return def.site === 'ambientcg'
    ? 'https://docs.ambientcg.com/license/'
    : 'https://polyhaven.com/license';
};

/**
 * ambientCG ships a material as a zip: fetched with curl, unpacked with unzip
 * into its own folder, and only the three maps kept under our names.
 */
function fetchAmbientCg(slug: string, dir: string): void {
  const zip = join(dir, 'download.zip');
  const run = (command: string, args: readonly string[]): void => {
    const result = spawnSync(command, args, { stdio: 'inherit' });
    if (result.status !== 0) throw new Error(`${command} failed for ${slug}`);
  };
  run('curl', [
    '-sfL',
    '--max-time',
    '120',
    '-o',
    zip,
    `https://ambientcg.com/get?file=${slug}_1K-JPG.zip`,
  ]);
  const maps = [
    ['Color', 'diff.jpg'],
    ['NormalGL', 'nor.jpg'],
    ['Roughness', 'rough.jpg'],
  ] as const;
  run('unzip', ['-o', '-q', '-d', dir, zip, ...maps.map(([map]) => `${slug}_1K-JPG_${map}.jpg`)]);
  for (const [map, name] of maps)
    renameSync(join(dir, `${slug}_1K-JPG_${map}.jpg`), join(dir, name));
  rmSync(zip);
}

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

/**
 * A nubby boucle drawn in code: thousands of small soft loops scattered at
 * random over a tileable field, so the cloth reads knotted and irregular with
 * no weave grid. Height drives a gentle normal; the cloth stays matte.
 */
async function nubbyImages(): Promise<SurfaceImages> {
  let seed = 7654321;
  const random = (): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const height = new Float32Array(SIZE * SIZE);
  for (let n = 0; n < 9000; n += 1) {
    const cx = random() * SIZE;
    const cy = random() * SIZE;
    const r = 3 + random() * 5;
    const lift = 0.5 + random() * 0.5;
    const ring = random() < 0.6;
    for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy += 1) {
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx += 1) {
        const d = Math.hypot(dx, dy) / r;
        if (d > 1) continue;
        // A loop is a soft ring of yarn; a knot is a soft dome.
        const shape = ring ? Math.max(0, 1 - Math.abs(d - 0.65) / 0.35) : 1 - d * d;
        const x = (Math.floor(cx + dx) + SIZE) % SIZE;
        const y = (Math.floor(cy + dy) + SIZE) % SIZE;
        const i = y * SIZE + x;
        height[i] = Math.max(height[i] ?? 0, shape * lift);
      }
    }
  }
  const at = (x: number, y: number): number =>
    height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)] ?? 0;
  const colour = Buffer.alloc(SIZE * SIZE * 3);
  const normal = Buffer.alloc(SIZE * SIZE * 3);
  const orm = Buffer.alloc(SIZE * SIZE * 3);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const h = at(x, y);
      const nx = (at(x - 1, y) - at(x + 1, y)) * 0.9;
      const ny = (at(x, y - 1) - at(x, y + 1)) * 0.9;
      const length = Math.hypot(nx, ny, 1);
      const o = (y * SIZE + x) * 3;
      const v = Math.round(196 + h * 26);
      colour.set([v, v, v], o);
      normal.set(
        [
          Math.round(128 + (nx / length) * 127),
          Math.round(128 + (ny / length) * 127),
          Math.round(128 + (1 / length) * 127),
        ],
        o,
      );
      orm.set([Math.round(200 + h * 55), Math.round(236 - h * 18), 0], o);
    }
  }
  const webp = (data: Buffer): Promise<Buffer> =>
    sharp(data, { raw: { width: SIZE, height: SIZE, channels: 3 } })
      .webp({ quality: 90 })
      .toBuffer();
  return { colour: await webp(colour), normal: await webp(normal), orm: await webp(orm) };
}

/**
 * Clipped evergreen leaves, drawn in code: small glossy oval leaves laid at
 * every angle over each other, so a trimmed hedge or topiary reads as dense
 * foliage with dark gaps between the leaves, never a smooth painted cone.
 */
async function leavesImages(): Promise<SurfaceImages> {
  let seed = 4455667;
  const random = (): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const height = new Float32Array(SIZE * SIZE);
  const shade = new Float32Array(SIZE * SIZE);
  for (let n = 0; n < 5200; n += 1) {
    const cx = random() * SIZE;
    const cy = random() * SIZE;
    const long = 7 + random() * 6;
    const wide = long * (0.42 + random() * 0.12);
    const angle = random() * Math.PI;
    const [ca, sa] = [Math.cos(angle), Math.sin(angle)];
    // Later leaves sit on top; each is a little lighter or darker than the last.
    const lift = 0.35 + (n / 5200) * 0.65;
    const tone = 0.75 + random() * 0.35;
    const reach = Math.ceil(long);
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        const u = (dx * ca + dy * sa) / long;
        const v = (-dx * sa + dy * ca) / wide;
        const d = u * u + v * v;
        if (d > 1) continue;
        const x = (Math.floor(cx + dx) + SIZE) % SIZE;
        const y = (Math.floor(cy + dy) + SIZE) % SIZE;
        const i = y * SIZE + x;
        // A leaf is a soft dome with a faint midrib down its length.
        const h = lift + (1 - d) * 0.25 - Math.max(0, 0.06 - Math.abs(v) * 0.2);
        if (h > (height[i] ?? 0)) {
          height[i] = h;
          shade[i] = tone * (0.82 + (1 - d) * 0.18);
        }
      }
    }
  }
  const at = (x: number, y: number): number =>
    height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)] ?? 0;
  const colour = Buffer.alloc(SIZE * SIZE * 3);
  const normal = Buffer.alloc(SIZE * SIZE * 3);
  const orm = Buffer.alloc(SIZE * SIZE * 3);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const i = y * SIZE + x;
      const h = at(x, y);
      const nx = (at(x - 1, y) - at(x + 1, y)) * 2.2;
      const ny = (at(x, y - 1) - at(x, y + 1)) * 2.2;
      const length = Math.hypot(nx, ny, 1);
      const o = i * 3;
      // Gaps between leaves fall dark, as the inside of a hedge does.
      const v = h === 0 ? 70 : Math.round(Math.min(255, 150 + (shade[i] ?? 0) * 95 * h));
      colour.set([v, v, v], o);
      normal.set(
        [
          Math.round(128 + (nx / length) * 127),
          Math.round(128 + (ny / length) * 127),
          Math.round(128 + (1 / length) * 127),
        ],
        o,
      );
      orm.set([Math.round(140 + h * 115), Math.round(h === 0 ? 240 : 150 - h * 40), 0], o);
    }
  }
  const webp = (data: Buffer): Promise<Buffer> =>
    sharp(data, { raw: { width: SIZE, height: SIZE, channels: 3 } })
      .webp({ quality: 90 })
      .toBuffer();
  return { colour: await webp(colour), normal: await webp(normal), orm: await webp(orm) };
}
