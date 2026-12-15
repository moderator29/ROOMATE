/**
 * Fetch the airport's surface textures: approved CC0 sets from Poly Haven and
 * ambientCG (gallery register ids below), cut to 1024 px WebP colour, normal
 * and roughness maps under `apps/client/public/assets/airport/surfaces/`.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/airport/fetch-surfaces.ts <scratch-dir>
 *
 * Downloads land in the scratch directory given, never in the repository.
 * Each set is logged in ASSETS.csv by hand with its source page.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const OUT = 'apps/client/public/assets/airport/surfaces';
const SIZE = 1024;
const USER_AGENT = 'roomate-asset-research/1.0';

interface PolyHavenSet {
  readonly site: 'polyhaven';
  /** Gallery register id. */
  readonly register: string;
  readonly slug: string;
  readonly out: string;
  /** Brightness the colour map is levelled to, 0 to 255, where the scan is darker than the real thing. */
  readonly mean?: number;
}

interface AmbientSet {
  readonly site: 'ambientcg';
  readonly register: string;
  readonly asset: string;
  readonly out: string;
  readonly mean?: number;
}

const SETS: readonly (PolyHavenSet | AmbientSet)[] = [
  /* Apron concrete is pale in daylight; the scan was shot dark. */
  {
    site: 'polyhaven',
    register: 'ph-mat-concrete-floor-worn-001',
    slug: 'concrete_floor_worn_001',
    out: 'concrete',
    mean: 168,
  },
  { site: 'ambientcg', register: 'acg-terrazzo013', asset: 'Terrazzo013', out: 'terrazzo' },
  { site: 'ambientcg', register: 'acg-grass004', asset: 'Grass004', out: 'grass', mean: 118 },
  { site: 'ambientcg', register: 'acg-asphalt033', asset: 'Asphalt033', out: 'asphalt' },
];

async function download(url: string, to: string): Promise<void> {
  if (existsSync(to)) return;
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  writeFileSync(to, Buffer.from(await response.arrayBuffer()));
}

async function webp(from: string, to: string, grey: boolean, mean?: number): Promise<void> {
  let image = sharp(from).resize(SIZE, SIZE);
  if (mean !== undefined) {
    const stats = await sharp(from).stats();
    const now = stats.channels.slice(0, 3).reduce((sum, c) => sum + c.mean, 0) / 3;
    image = image.linear(mean / now, 0);
  }
  await (grey ? image.greyscale() : image).webp({ quality: 84 }).toFile(to);
}

async function polyHaven(set: PolyHavenSet, scratch: string): Promise<Record<string, string>> {
  const info = (await (
    await fetch(`https://api.polyhaven.com/files/${set.slug}`, {
      headers: { 'User-Agent': USER_AGENT },
    })
  ).json()) as Record<string, Record<string, Record<string, { url: string }>>>;
  const pick = (map: string): string => {
    const url = info[map]?.['1k']?.['jpg']?.url;
    if (url === undefined) throw new Error(`${set.slug}: no 1k ${map}`);
    return url;
  };
  const files: Record<string, string> = {};
  for (const [key, map] of [
    ['color', 'Diffuse'],
    ['normal', 'nor_gl'],
    ['rough', 'Rough'],
  ] as const) {
    const to = join(scratch, `${set.slug}_${key}.jpg`);
    await download(pick(map), to);
    files[key] = to;
  }
  return files;
}

async function ambient(set: AmbientSet, scratch: string): Promise<Record<string, string>> {
  const zip = join(scratch, `${set.asset}_1K-JPG.zip`);
  await download(`https://ambientcg.com/get?file=${set.asset}_1K-JPG.zip`, zip);
  const dir = join(scratch, set.asset);
  mkdirSync(dir, { recursive: true });
  /* -j drops any folders in the archive, so nothing is written outside the scratch directory. */
  execFileSync('unzip', ['-o', '-j', '-q', zip, '*.jpg', '-d', dir]);
  const find = (suffix: string): string => {
    const name = readdirSync(dir).find((f) => f.endsWith(`_${suffix}.jpg`));
    if (name === undefined) throw new Error(`${set.asset}: no ${suffix}`);
    return join(dir, name);
  };
  return { color: find('Color'), normal: find('NormalGL'), rough: find('Roughness') };
}

async function main(): Promise<void> {
  const scratch = process.argv[2];
  if (scratch === undefined) {
    console.error('Usage: tsx tools/airport/fetch-surfaces.ts <scratch-dir>');
    process.exit(1);
  }
  mkdirSync(scratch, { recursive: true });
  for (const set of SETS) {
    const files =
      set.site === 'polyhaven' ? await polyHaven(set, scratch) : await ambient(set, scratch);
    const dir = join(OUT, set.out);
    mkdirSync(dir, { recursive: true });
    for (const [key, path] of Object.entries(files)) {
      await webp(
        path,
        join(dir, `${key}.webp`),
        key === 'rough',
        key === 'color' ? set.mean : undefined,
      );
    }
    process.stdout.write(`${set.register} -> ${dir}\n`);
  }
}

await main();
