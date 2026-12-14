/**
 * Add the close crop the main coordinator asks for to a candidate's previews.
 *
 *   pnpm assets:preview <file.glb>... --size 1600
 *   pnpm tsx tools/assets/close-crop.ts <asset-id>...
 *
 * `pnpm assets:preview` (Lane 34) photographs four whole views. Run at 1600 px,
 * the middle of its three-quarter view is a true close crop, not an enlargement:
 * this cuts that middle out as preview/close.webp and brings the four views back
 * to 800 px. If Lane 34 adds a close view to the booth, this file goes.
 */

import { existsSync } from 'node:fs';
import { rename } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const VIEWS = ['front', 'side', 'three-quarter', 'top'] as const;
const FULL = 800;

async function main(): Promise<void> {
  for (const id of process.argv.slice(2)) {
    const dir = join('assets', 'gallery', 'candidates', id, 'preview');
    const hero = join(dir, 'three-quarter.webp');
    if (!existsSync(hero)) throw new Error(`${id}: no three-quarter view; run pnpm assets:preview`);
    const { width = 0 } = await sharp(hero).metadata();
    if (width < FULL * 2) throw new Error(`${id}: photograph it with --size ${FULL * 2} first`);
    const edge = Math.round(width * 0.42);
    const inset = Math.round((width - edge) / 2);
    await sharp(hero)
      .extract({ left: inset, top: inset, width: edge, height: edge })
      .resize(FULL, FULL)
      .webp({ quality: 82 })
      .toFile(join(dir, 'close.webp'));
    for (const view of VIEWS) {
      const file = join(dir, `${view}.webp`);
      const small = join(dir, `${view}.tmp.webp`);
      await sharp(file).resize(FULL, FULL).webp({ quality: 82 }).toFile(small);
      await rename(small, file);
    }
    console.log(`${id}: close crop written`);
  }
}

await main();
