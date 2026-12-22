/**
 * Bakes The Green's surface sets: gravel, boarding, roof tiles, rough stone
 * and jetty planks.
 *
 * Usage: `NODE_USE_ENV_PROXY=1 pnpm exec tsx tools/textures/bake-green.ts`
 *
 * Each is a CC0 set from ambientCG (https://docs.ambientcg.com/license/),
 * fetched as the 1K JPG archive and written to
 * `apps/client/public/assets/districts/textures/green/<id>/` as `color.webp`
 * and `normal.webp` at the size in `GREEN_SURFACES`. Logged in `ASSETS.csv`.
 */

import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { GREEN_SURFACES } from '../../packages/content/src/districts/kit/greenSurfaces.ts';

const OUT = 'apps/client/public/assets/districts/textures/green';

for (const [id, surface] of Object.entries(GREEN_SURFACES)) {
  const work = await mkdtemp(join(tmpdir(), `green-${id}-`));
  try {
    const url = `https://ambientcg.com/get?file=${surface.source}_1K-JPG.zip`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${String(response.status)}`);
    const zip = join(work, 'set.zip');
    await writeFile(zip, Buffer.from(await response.arrayBuffer()));
    execFileSync('unzip', ['-q', '-o', zip, '-d', work]);
    const names = await readdir(work);
    const target = join(OUT, id);
    await mkdir(target, { recursive: true });
    for (const [map, out, quality] of [
      ['Color', 'color', 78],
      ['NormalGL', 'normal', 82],
    ] as const) {
      const name = names.find((entry) => entry.endsWith(`_${map}.jpg`));
      if (name === undefined) throw new Error(`${surface.source}: no ${map} map`);
      const info = await sharp(join(work, name))
        .resize(surface.pixels, surface.pixels)
        .webp({ quality })
        .toFile(join(target, `${out}.webp`));
      process.stdout.write(`${id}/${out}.webp ${String(Math.round(info.size / 1024))} KB\n`);
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
