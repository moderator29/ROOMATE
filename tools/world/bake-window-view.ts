/**
 * Turns a still of our own lane into the picture a home's windows look out
 * on: `pnpm exec tsx tools/world/bake-window-view.ts <still> <view> <phase> [width]`.
 *
 * The still is shot from `homes.html` at the home's storey, looking down the
 * lane so there is a near house with detail, the lane's trees and lamps, and
 * the far tree line: 1536 by 768 with the harness's 55 degree lens,
 * `/homes.html?lane=linden-rise&at=24,15,26&look=-40,5,-12&hour=<hour>&still=1&life=off`
 * (hours 11, 17.6, 19.6 and 22.5 for day, golden, dusk and night). The
 * harness draws the game's own sky, so nothing in the still is from anywhere
 * but ROOMATE and it is only resized and packed. The city's own stills are
 * shot by `shoot-city-view.ts` and packed 1024 wide: every room fetches one. Written to
 * `apps/client/public/assets/backdrops/view-<view>-<phase>.webp`.
 */

import sharp from 'sharp';

const [still, view, phase, across = '1536'] = process.argv.slice(2);
const width = Number(across);
if (still === undefined || view === undefined || phase === undefined) {
  console.error('Usage: bake-window-view.ts <still> <view> <phase>');
  process.exit(1);
}
const out = `apps/client/public/assets/backdrops/view-${view}-${phase}.webp`;
const info = await sharp(still)
  .resize(width, width / 2)
  .webp({ quality: width < 1536 ? 60 : 74, effort: 6 })
  .toFile(out);
console.log(out, `${String(Math.round(info.size / 1024))} KB`);
