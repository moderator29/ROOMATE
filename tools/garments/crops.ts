/**
 * Cuts close crops out of hi-res stills (`shoot.ts` with `dsf=3`) and lays
 * them out as one 390x844 picture: the source raccoon on the left, the wearer
 * on the right, one row a place.
 *
 *   pnpm tsx tools/garments/crops.ts <out.jpg> <label:still.jpg:x,y:x,y> ...
 *
 * Each row names a still and the centre, in the still's own pixels, of the
 * place on the source (top figure) and on the wearer (bottom figure).
 */

import sharp, { type OverlayOptions } from 'sharp';

const [out, ...rows] = process.argv.slice(2);
if (out === undefined || rows.length === 0) {
  console.error('Usage: tsx tools/garments/crops.ts <out.jpg> <label:still.jpg:x,y:x,y> ...');
  process.exit(1);
}
const WIDTH = 390;
const HEIGHT = 844;
const tileW = WIDTH / 2;
const tileH = Math.floor(HEIGHT / rows.length);
/* The window cut from the still, before it is brought down to the tile. */
const cutW = 400;
const cutH = Math.round((cutW * tileH) / tileW);

const tiles: OverlayOptions[] = [];
for (const [at, row] of rows.entries()) {
  const [label = '', still = '', ...centres] = row.split(':');
  const size = await sharp(still).metadata();
  for (const [side, centre] of centres.slice(0, 2).entries()) {
    const [x = 0, y = 0] = centre.split(',').map(Number);
    const left = Math.max(0, Math.min(size.width - cutW, Math.round(x - cutW / 2)));
    const top = Math.max(0, Math.min(size.height - cutH, Math.round(y - cutH / 2)));
    tiles.push({
      input: await sharp(still)
        .extract({ left, top, width: cutW, height: cutH })
        .resize(tileW, tileH)
        .toBuffer(),
      left: side * tileW,
      top: at * tileH,
    });
  }
  tiles.push({
    input: Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${String(WIDTH)}" height="26">` +
        `<rect width="${String(label.length * 8 + 16)}" height="22" rx="4" fill="#0f1b33"/>` +
        `<text x="8" y="16" font-family="sans-serif" font-size="14" fill="#ffffff">${label}</text></svg>`,
    ),
    left: 4,
    top: at * tileH + 4,
  });
}
await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: '#e8eef7' } })
  .composite(tiles)
  .jpeg({ quality: 88 })
  .toFile(out);
console.log(`saved ${out}`);
