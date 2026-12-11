/**
 * Cut the founder's townsfolk sheet into one image per figure.
 *
 *   pnpm exec tsx tools/meshy/crop-townsfolk.ts
 *
 * `docs/refs/sheets/batch-2B-townsfolk.png` is the sheet the review of
 * 9 December called "the strongest of the set": twenty figures, no raccoons,
 * build and age and bearing genuinely different. It is the art direction for
 * everybody on the street who is not one of the cast, and `docs/DIRECTIVE.md`
 * §1.1 says a street of raccoons alone is unfinished.
 *
 * The same framing as `tools/roster/crop-roster.ts` produces for the roster
 * sheets, because Meshy is handed both and must see the same kind of picture:
 * one figure, full body, pure white, a generous margin, 0.936 wide to tall,
 * the contact shadow left behind. Nothing is upscaled — the sheet is
 * 1536x1024 and inventing pixels only makes the generator's job harder.
 *
 * Where each figure sits is found rather than typed: the sheet is a clean
 * five-by-four grid on white, so each cell's ink is measured and the crop is
 * built around that. A figure that moves when the founder sends a new sheet
 * therefore still comes out centred.
 */

import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const SHEET = resolve(REPO, 'docs/refs/sheets/batch-2B-townsfolk.png');
const OUT = resolve(REPO, 'docs/refs/characters/townsfolk');

/** The sheet's grid. */
const COLUMNS = 5;
const ROWS = 4;

/** Anything darker than this on any channel is ink rather than paper. */
const INK = 243;

/** The roster crops' shape, so every picture Meshy sees is framed alike. */
const ASPECT = 0.936;

/** Margin round the figure, as a fraction of its own height. */
const MARGIN = 0.12;

/**
 * Which cell is which, row by row. Only the figures named here are written:
 * the crowd needs people who stand with their arms clear of their body and
 * carry nothing, because a bag or a wrench fused to a hand would swing
 * through the walk clip for the rest of the game.
 *
 * `null` is a cell deliberately left on the sheet. Several of them are fine
 * figures holding something — the shopper's bags, the clerk's case, the
 * old man's cane, the shopping trolley — and they stay reference rather
 * than geometry.
 */
const WANTED: readonly (string | null)[] = [
  null, // 1. striding man, backpack
  null, // 2. woman, shoulder bag
  null, // 3. older man with a cane
  'townsfolk-youth', // 4. young man, backpack, arms down
  null, // 5. woman carrying shopping
  null, // 6. site worker, helmet and gloves
  null, // 7. clerk with a briefcase
  'townsfolk-runner', // 8. woman in running kit, arms clear
  null, // 9. shopper with a trolley
  null, // 10. woman, hand on hip
  null, // 11. grocer in an apron
  null, // 12. mechanic holding a spanner
  null, // 13. figure in a long coat, hands pocketed
  'townsfolk-stout', // 14. stout woman, arms down
  'townsfolk-slim', // 15. slim person in a jacket, arms down
  null, // 16. child in a raincoat
  null, // 17. woman in a sun hat, handbag
  null, // 18. figure in a hooded top, hands pocketed
  null, // 19. man thinking, hand to chin
  'dog', // 20. the dog
];

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * The figure in one cell of the grid, as a box in sheet coordinates.
 *
 * The biggest run of touching ink, not every dark pixel in the cell: the
 * rows on this sheet are closer together than the figures are tall, so a
 * cell often holds the shoes of the row above or the hair of the row
 * below, and a plain bounding box would frame the crop around those too.
 */
function figureBox(pixels: Buffer, width: number, channels: number, cell: Box): Box | null {
  const w = cell.x1 - cell.x0;
  const h = cell.y1 - cell.y0;
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let best: Box | null = null;
  let bestSize = 0;

  const isInk = (x: number, y: number): boolean => {
    const at = (y * width + x) * channels;
    return (
      (pixels[at] ?? 255) <= INK || (pixels[at + 1] ?? 255) <= INK || (pixels[at + 2] ?? 255) <= INK
    );
  };

  for (let sy = 0; sy < h; sy += 1) {
    for (let sx = 0; sx < w; sx += 1) {
      if (seen[sy * w + sx] === 1 || !isInk(cell.x0 + sx, cell.y0 + sy)) continue;
      let head = 0;
      let tail = 0;
      queue[tail] = sy * w + sx;
      tail += 1;
      seen[sy * w + sx] = 1;
      const box: Box = { x0: sx, y0: sy, x1: sx + 1, y1: sy + 1 };
      let size = 0;
      while (head < tail) {
        const at = queue[head] ?? 0;
        head += 1;
        size += 1;
        const x = at % w;
        const y = (at - x) / w;
        box.x0 = Math.min(box.x0, x);
        box.y0 = Math.min(box.y0, y);
        box.x1 = Math.max(box.x1, x + 1);
        box.y1 = Math.max(box.y1, y + 1);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = x + (dx ?? 0);
          const ny = y + (dy ?? 0);
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (seen[ny * w + nx] === 1 || !isInk(cell.x0 + nx, cell.y0 + ny)) continue;
          seen[ny * w + nx] = 1;
          queue[tail] = ny * w + nx;
          tail += 1;
        }
      }
      if (size > bestSize) {
        bestSize = size;
        best = {
          x0: cell.x0 + box.x0,
          y0: cell.y0 + box.y0,
          x1: cell.x0 + box.x1,
          y1: cell.y0 + box.y1,
        };
      }
    }
  }
  return best;
}

async function main(): Promise<void> {
  const image = sharp(SHEET);
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  const cellWidth = width / COLUMNS;
  const cellHeight = height / ROWS;
  mkdirSync(OUT, { recursive: true });

  let written = 0;
  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const id = WANTED[row * COLUMNS + column];
      if (id === null || id === undefined) continue;
      const cell: Box = {
        x0: Math.round(column * cellWidth),
        y0: Math.round(row * cellHeight),
        x1: Math.round((column + 1) * cellWidth),
        y1: Math.round((row + 1) * cellHeight),
      };
      const ink = figureBox(data, width, info.channels, cell);
      if (ink === null) throw new Error(`No figure found in cell ${row + 1},${column + 1}`);

      const figureHeight = ink.y1 - ink.y0;
      const margin = Math.round(figureHeight * MARGIN);
      const wantHeight = figureHeight + margin * 2;
      const wantWidth = Math.round(wantHeight * ASPECT);
      const centreX = (ink.x0 + ink.x1) / 2;
      const left = Math.round(centreX - wantWidth / 2);
      const top = ink.y0 - margin;

      /* Only this figure's own pixels are taken; the white margin round it
         is painted rather than lifted off the sheet, so no part of a
         neighbouring cell can arrive with it. */
      const sx0 = Math.max(ink.x0, left);
      const sy0 = Math.max(ink.y0, top);
      const sx1 = Math.min(ink.x1, left + wantWidth);
      const sy1 = Math.min(ink.y1, top + wantHeight);
      const cut = await sharp(SHEET)
        .extract({ left: sx0, top: sy0, width: sx1 - sx0, height: sy1 - sy0 })
        .toBuffer();
      await sharp(cut)
        .extend({
          left: sx0 - left,
          top: sy0 - top,
          right: left + wantWidth - sx1,
          bottom: top + wantHeight - sy1,
          background: { r: 255, g: 255, b: 255, alpha: 1 },
        })
        .flatten({ background: { r: 255, g: 255, b: 255 } })
        .png()
        .toFile(resolve(OUT, `${id}.png`));
      written += 1;
      console.log(`${id}: ${wantWidth}x${wantHeight} from cell ${row + 1},${column + 1}`);
    }
  }
  console.log(`${written} figures written to docs/refs/characters/townsfolk/`);
}

await main();
