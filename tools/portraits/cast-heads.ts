/**
 * The cast's faces for tiles and rows: `kit/Portrait.tsx`'s head crop, cut
 * out of each landing cut-out and saved at the size it is shown. A dozen
 * whole-raccoon pictures at 60 KB each were the studio's row of faces on a
 * new player's first load; these are a few KB.
 *
 *   pnpm tsx tools/portraits/cast-heads.ts
 *
 * Run it again whenever `public/media/landing/cast` changes.
 */

import { mkdirSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { repoFile } from '../assets/register-file.ts';

const FROM = repoFile('apps/client/public/media/landing/cast');
const TO = repoFile('apps/client/public/assets/portraits/cast');
/** The square of the 768 by 1114 cut-out that shows head and shoulders. */
const HEAD = { left: 144, top: 29, width: 480, height: 480 };
/** Three pixels for each of the largest tile's 75. */
const EDGE = 224;

mkdirSync(TO, { recursive: true });
for (const file of readdirSync(FROM)) {
  if (!file.endsWith('.webp') || file.includes('-poked')) continue;
  const { size } = await sharp(`${FROM}/${file}`)
    .extract(HEAD)
    .resize(EDGE)
    .webp({ quality: 82, effort: 6 })
    .toFile(`${TO}/${file}`);
  console.log(`${file} ${(size / 1000).toFixed(1)} KB`);
}
