/**
 * The cast's faces for tiles and rows: `kit/Portrait.tsx`'s head crop, cut
 * out of each of the kit's cut-outs and saved at the size it is shown. A dozen
 * whole-raccoon pictures were the studio's row of faces on a
 * new player's first load; these are a few KB.
 *
 *   pnpm tsx tools/portraits/cast-heads.ts
 *
 * Run it again whenever `public/kit/cast` changes.
 */

import { mkdirSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { repoFile } from '../assets/register-file.ts';

const FROM = repoFile('apps/client/public/kit/cast');
const TO = repoFile('apps/client/public/assets/portraits/cast');
/** The square of the 448-wide cut-out that shows head and shoulders. */
const HEAD = { left: 98, top: 93, width: 250, height: 250 };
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
