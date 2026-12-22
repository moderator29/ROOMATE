/**
 * Turns a still of our own lane into the picture a home's windows look out
 * on: `pnpm exec tsx tools/world/bake-window-view.ts <still> <view> <phase> <top> <horizon>`.
 *
 * The still is shot from `homes.html` at the home's storey, level with the
 * horizon, 1536 by 768 with the harness's 55 degree lens:
 * `/homes.html?lane=linden-rise&at=20,12,30&look=-5,8,-40&hour=<hour>&still=1&life=off`
 * (hours 11, 17.6, 19.6 and 22.5 for day, golden, dusk and night).
 *
 * The lane and its roofs are kept. Above the tree line the harness's sky
 * image is painted out with the view's own sky for that light
 * (`content/homes/windowViews.ts`), so the window shows our street under our
 * sky and nothing from anywhere else. Written to
 * `apps/client/public/assets/backdrops/view-<view>-<phase>.webp`.
 */

import sharp from 'sharp';

const [still, view, phase, top, horizon] = process.argv.slice(2);
if (still === undefined || view === undefined || phase === undefined) {
  console.error('Usage: bake-window-view.ts <still> <view> <phase> <top colour> <horizon colour>');
  process.exit(1);
}
const WIDTH = 1536;
const HEIGHT = 768;
/** Shares of the height: the sky is solid down to `SOLID`, gone by `CLEAR`. */
const SOLID = 0.4;
const CLEAR = 0.48;

const sky = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(WIDTH)}" height="${String(HEIGHT)}">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${top ?? '#7fa6d6'}" stop-opacity="1"/>
        <stop offset="${String(SOLID)}" stop-color="${horizon ?? '#dfe8f1'}" stop-opacity="1"/>
        <stop offset="${String(CLEAR)}" stop-color="${horizon ?? '#dfe8f1'}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#sky)"/>
  </svg>`,
);
const out = `apps/client/public/assets/backdrops/view-${view}-${phase}.webp`;
const info = await sharp(still)
  .resize(WIDTH, HEIGHT)
  .composite([{ input: sky }])
  .webp({ quality: 74, effort: 6 })
  .toFile(out);
console.log(out, `${String(Math.round(info.size / 1024))} KB`);
