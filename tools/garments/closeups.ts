/**
 * Close crops of one garment's collar, cuffs and hems on many raccoons, cut
 * from the game's stage at device scale 2 and laid out with every model's
 * name on his row. Nothing is retouched: a tile is a piece of the still.
 *
 *   render pnpm tsx tools/garments/closeups.ts shoot <baseUrl> <dir> <query> <turns> <raccoon,...>
 *   pnpm tsx tools/garments/closeups.ts sheet <dir> <out.jpg> <turn:place,...> <raccoon,...>
 *
 * `query` is what follows `/?garments=` (`full-suit`, or `full-suit&pose=walk&moving=1`).
 * `none` in place of a garment shoots the raccoons as they were modelled.
 * `turns` are degrees, comma separated; the raccoons are turned where they
 * stand, two to a page. A place is a joint of the wearer: `Neck` for the
 * collar, `LeftHand`, `RightHand`, `Feet` (midway between the ankles).
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp, { type OverlayOptions } from 'sharp';

const SCALE = 2;
const CELL = { width: 500, height: 620 };
/** How far across a tile looks, in page pixels, by place. */
const ACROSS: Readonly<Record<string, number>> = {
  Neck: 210,
  LeftHand: 120,
  RightHand: 120,
  Feet: 210,
};
const TILE = 400;

type Marks = Readonly<Record<string, readonly [number, number]>>;

async function shoot(
  base: string,
  dir: string,
  query: string,
  turns: readonly string[],
  cast: readonly string[],
): Promise<void> {
  mkdirSync(dir, { recursive: true });
  const bundled = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch({
    ...(existsSync(bundled) ? { executablePath: bundled } : {}),
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ],
  });
  const bare = query.startsWith('none');
  const context = await browser.newContext({
    viewport: { width: CELL.width * 2, height: CELL.height },
    deviceScaleFactor: SCALE,
  });
  const started = Date.now();
  for (let at = 0; at < cast.length; at += 2) {
    const pair = cast.slice(at, at + 2);
    const page = await context.newPage();
    page.on('pageerror', (error) => {
      console.log(`  page error: ${error.message}`);
    });
    await page.goto(`${base}/?garments=${query}&cast=${pair.join(',')}#turn=${turns[0] ?? '0'}`);
    await page.waitForFunction(
      ([count, worn]) => {
        const sheet = document.querySelector('[data-testid="garment-sheet"]');
        return (
          sheet !== null &&
          Number(sheet.getAttribute('data-seated')) >= count &&
          Number(sheet.getAttribute('data-dressed')) >= worn &&
          document.querySelectorAll('[data-marks]').length >= worn
        );
      },
      [pair.length, bare ? 0 : pair.length] as const,
      { timeout: 90_000 },
    );
    for (const turn of turns) {
      await page.evaluate((to) => {
        document.querySelectorAll('[data-marks]').forEach((cell) => {
          cell.removeAttribute('data-marks');
        });
        window.location.hash = `turn=${to}&again=${String(performance.now())}`;
      }, turn);
      await page.waitForFunction(
        (count) => document.querySelectorAll('[data-marks]').length >= count,
        bare ? 0 : pair.length,
      );
      for (let drawn = 0; drawn < 4; drawn += 1)
        await page.evaluate(() => new Promise((done) => window.requestAnimationFrame(done)));
      const still = await page.screenshot({ type: 'png' });
      for (const [column, who] of pair.entries()) {
        const left = column * CELL.width * SCALE;
        await sharp(still)
          .extract({ left, top: 0, width: CELL.width * SCALE, height: CELL.height * SCALE })
          .png()
          .toFile(join(dir, `${who}-${turn}.png`));
        /* A bare raccoon stands as he does dressed: his crops use the marks already in the folder. */
        if (bare) continue;
        const marks = await page.getAttribute(`[data-who="${who}"]`, 'data-marks');
        const moved: Record<string, readonly [number, number]> = {};
        for (const [name, [x, y]] of Object.entries(JSON.parse(marks ?? '{}') as Marks))
          moved[name] = [x - column * CELL.width, y];
        writeFileSync(join(dir, `${who}-${turn}.json`), JSON.stringify(moved));
      }
    }
    await page.close();
    console.log(`${pair.join(', ')} at ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
  await browser.close();
}

function label(text: string, size: number): Buffer {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(TILE)}" height="${String(size + 14)}">` +
      `<rect width="${String(Math.round(text.length * size * 0.58) + 16)}" height="${String(size + 12)}" rx="4" fill="#0f1b33"/>` +
      `<text x="8" y="${String(size + 2)}" font-family="sans-serif" font-size="${String(size)}" fill="#ffffff">${text}</text></svg>`,
  );
}

async function sheet(
  dir: string,
  out: string,
  places: readonly string[],
  cast: readonly string[],
): Promise<void> {
  const tiles: OverlayOptions[] = [];
  for (const [row, who] of cast.entries()) {
    for (const [column, asked] of places.entries()) {
      const [turn = '0', place = 'Neck'] = asked.split(':');
      const marks = JSON.parse(readFileSync(join(dir, `${who}-${turn}.json`), 'utf8')) as Marks;
      const left = marks['LeftFoot'] ?? [0, 0];
      const right = marks['RightFoot'] ?? [0, 0];
      const [x, y] =
        place === 'Feet'
          ? [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2]
          : (marks[place] ?? [0, 0]);
      const across = (ACROSS[place] ?? 200) * SCALE;
      const clamp = (centre: number, whole: number): number =>
        Math.max(0, Math.min(whole - across, Math.round(centre * SCALE - across / 2)));
      tiles.push({
        input: await sharp(join(dir, `${who}-${turn}.png`))
          .extract({
            left: clamp(x, CELL.width * SCALE),
            top: clamp(y, CELL.height * SCALE),
            width: across,
            height: across,
          })
          .resize(TILE, TILE)
          .toBuffer(),
        left: column * TILE,
        top: row * TILE,
      });
      tiles.push({
        input: label(`${who} ${place} ${turn}`, 18),
        left: column * TILE + 4,
        top: row * TILE + 4,
      });
    }
  }
  await sharp({
    create: {
      width: TILE * places.length,
      height: TILE * cast.length,
      channels: 3,
      background: '#e8eef7',
    },
  })
    .composite(tiles)
    .jpeg({ quality: 88 })
    .toFile(out);
  console.log(`saved ${out}`);
}

const list = (text = ''): string[] => text.split(',').filter((one) => one !== '');
const [mode, ...rest] = process.argv.slice(2);
if (mode === 'shoot' && rest.length === 5)
  await shoot(rest[0] ?? '', rest[1] ?? '', rest[2] ?? '', list(rest[3]), list(rest[4]));
else if (mode === 'sheet' && rest.length === 4)
  await sheet(rest[0] ?? '', rest[1] ?? '', list(rest[2]), list(rest[3]));
else
  throw new Error(
    'usage: closeups shoot <baseUrl> <dir> <query> <turns> <cast> | sheet <dir> <out> <places> <cast>',
  );
