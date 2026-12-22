/**
 * Packs Market Row at night (`site/sections/Night.tsx`): the house for an
 * upright screen and a wide one, five of its windows close to, and the
 * kitchen where the last light is on. One even grade each; the windows are
 * cut from lintel to sill, so that each lies exactly over itself in the house.
 *
 *   npx tsx tools/stills/pack-night.ts <raw folder> apps/client/public/media/landing/night
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const GRADE = ['-modulate', '104,112', '-sigmoidal-contrast', '3x38%'];
/** The kitchen is lit by one lamp already: a little colour, and no more dark. */
const LAMPLIT = ['-modulate', '108,106'];
const PANE = { left: 139, top: 38, width: 494, height: 728 };
/** The top floor is photographed a little lower down the frame. */
const PANE_TOP_FLOOR = { ...PANE, top: 21 };

const PICTURES = [
  { from: 'tall', to: 'house-tall', widths: [780, 1170], grade: GRADE },
  { from: 'house-wide', to: 'house-wide', widths: [1200, 2000], grade: GRADE },
  { from: 'n-3b-left', to: '3b-left', widths: [494], grade: GRADE, cut: PANE },
  { from: 'n-3b-right', to: '3b-right', widths: [494], grade: GRADE, cut: PANE },
  { from: 'n-3a', to: '3a', widths: [494], grade: GRADE, cut: PANE },
  { from: 'n-cat', to: 'cat', widths: [494], grade: GRADE, cut: PANE_TOP_FLOOR },
  { from: 'n-5c', to: '5c', widths: [494], grade: GRADE, cut: PANE_TOP_FLOOR },
  {
    from: 'last-upright',
    to: 'last-tall',
    widths: [780, 1170],
    grade: LAMPLIT,
    /* Over the wall is the set, not the house. */
    cut: { left: 0, top: 170, width: 1170, height: 2130 },
  },
  { from: 'last-wide', to: 'last-wide', widths: [1000, 1800], grade: LAMPLIT },
] as const;

const [raw = '', out = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
for (const { from, to, widths, grade, ...rest } of PICTURES) {
  const graded = execFileSync('convert', [join(raw, `${from}.png`), ...grade, 'png:-'], {
    maxBuffer: 1 << 28,
  });
  const whole = 'cut' in rest ? await sharp(graded).extract(rest.cut).toBuffer() : graded;
  for (const width of widths) {
    const file = join(out, `${to}-${String(width)}`);
    const sized = sharp(whole).resize(width);
    await sized.clone().avif({ quality: 46, effort: 7 }).toFile(`${file}.avif`);
    await sized.clone().webp({ quality: 70, effort: 6 }).toFile(`${file}.webp`);
    const kb = (type: string): string =>
      `${(statSync(`${file}.${type}`).size / 1024).toFixed(0)} KB`;
    console.log(`${to} ${String(width)}: ${kb('avif')}, ${kb('webp')}`);
  }
}
