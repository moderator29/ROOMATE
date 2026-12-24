/**
 * Makes the small copies a place opens on (`FIRST_SET` in
 * `packages/content/src/arrivalFiles.ts`): for every `<name>.first.webp`
 * named there, the shipped `<name>.webp` at `FIRST_PICTURE.pixels` across.
 *
 * Usage: `pnpm exec tsx tools/textures/bake-first.ts`, after baking a set.
 */

import { join } from 'node:path';
import sharp from 'sharp';
import { FIRST_PICTURE, firstSetOf, sharpOf } from '../../packages/content/src/arrivalFiles.ts';
import { THE_GREEN } from '../../packages/content/src/city/places.ts';

const PUBLIC = 'apps/client/public';
let bytes = 0;

for (const url of [THE_GREEN].flatMap(firstSetOf)) {
  const whole = sharpOf(url);
  if (whole === null) continue;
  const { size } = await sharp(join(PUBLIC, whole))
    .resize(FIRST_PICTURE.pixels, FIRST_PICTURE.pixels)
    .webp({ quality: FIRST_PICTURE.quality })
    .toFile(join(PUBLIC, url));
  bytes += size;
}
process.stdout.write(`${String(Math.round(bytes / 1024))} KB\n`);
