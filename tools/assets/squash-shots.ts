/**
 * Make a folder of review screenshots small enough to commit.
 *
 *   pnpm tsx tools/assets/squash-shots.ts docs/screens/lane34-gallery
 *
 * Playwright writes true-colour PNGs at twice the screen size; an interface
 * of flat panels survives an indexed palette with no visible change at a
 * fraction of the bytes.
 */

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const folder = process.argv[2];
if (folder === undefined) {
  console.error('Usage: pnpm tsx tools/assets/squash-shots.ts <folder>');
  process.exit(2);
}
let before = 0;
let after = 0;
for (const name of readdirSync(folder).filter((file) => file.endsWith('.png'))) {
  const path = join(folder, name);
  const original = readFileSync(path);
  const squashed = await sharp(original)
    .png({ palette: true, quality: 90, effort: 8, compressionLevel: 9 })
    .toBuffer();
  before += original.byteLength;
  if (squashed.byteLength < original.byteLength) {
    writeFileSync(path, squashed);
    after += squashed.byteLength;
  } else {
    after += original.byteLength;
  }
}
console.log(
  `${folder}: ${(before / 1_048_576).toFixed(1)} MB -> ${(after / 1_048_576).toFixed(1)} MB`,
);
