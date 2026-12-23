/**
 * Packs the Landlord for his file (`site/sections/LandlordFile.tsx`): four
 * poses `strip.ts` drew, one even grade, all cut to one box so that he can
 * change from one to the next without moving.
 *
 *   npx tsx tools/stills/pack-file.ts <raw folder> apps/client/public/media/landing/file
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const GRADE = ['-modulate', '104,112', '-sigmoidal-contrast', '3x46%'];
/** Down to his jacket's buttons: the folder hides the rest. */
const BOX = { left: 120, top: 120, width: 680, height: 600 };
const WIDE = 640;
const POSES = { reads: 'reads-00', looks: 'looks-01', stamps: 'stamps-01', kind: 'kind-01' };

const [raw = '', out = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
for (const [name, file] of Object.entries(POSES)) {
  const graded = execFileSync(
    'convert',
    [join(raw, `${file}.png`), '-channel', 'RGB', ...GRADE, '+channel', 'png:-'],
    { maxBuffer: 1 << 28 },
  );
  const cut = await sharp(graded).extract(BOX).resize(WIDE).png().toBuffer();
  await sharp(cut)
    .avif({ quality: 50, effort: 7 })
    .toFile(join(out, `${name}.avif`));
  await sharp(cut)
    .webp({ quality: 72, effort: 6 })
    .toFile(join(out, `${name}.webp`));
  const kb = (type: string): string =>
    `${(statSync(join(out, `${name}.${type}`)).size / 1024).toFixed(0)} KB`;
  console.log(`${name} ${kb('avif')}, ${kb('webp')}`);
}
