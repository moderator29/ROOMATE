/**
 * Photographs the garment sheet (`/?garments=`) once every raccoon on it is
 * seated and every garment is on, all stills in one browser.
 *
 *   flock -w 1500 /tmp/roomate-render.lock timeout 175 \
 *     pnpm tsx tools/garments/shoot.ts <baseUrl> <outDir> <name=query> ...
 *
 * `query` is what follows `/?garments=`, for example
 * `suit=full-suit&on=student&beside=banker`. A `frames=N` in the query takes
 * N stills 0.2 s apart for a strip. Pictures are 390x844 at device scale 1;
 * `dsf=3` in the query shoots the same page at three times the pixels, for
 * cutting close crops out of.
 * Console warnings and errors are printed.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [base, outDir, ...shots] = process.argv.slice(2);
if (base === undefined || outDir === undefined || shots.length === 0) {
  console.error('Usage: tsx tools/garments/shoot.ts <baseUrl> <outDir> <name=query> ...');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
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
for (const shot of shots) {
  const cut = shot.indexOf('=');
  const name = shot.slice(0, cut);
  const query = shot.slice(cut + 1);
  const frames = Number(new URLSearchParams(query).get('frames') ?? '1');
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: Number(new URLSearchParams(query).get('dsf') ?? '1'),
  });
  const said = new Set<string>();
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') said.add(message.text());
  });
  page.on('pageerror', (error) => said.add(error.message));
  await page.goto(`${base}/?garments=${query}`);
  const asked = new URLSearchParams(query);
  const cast = (asked.get('cast') ?? '').split(',').filter((id) => id !== '').length;
  const layers = asked.get('over') === null ? 1 : 2;
  const wearers = (cast > 0 ? cast : asked.get('close') === null ? 2 : 1) * layers;
  /*
   * Never a fixed wait: every raccoon seated, every garment on, then a few
   * drawn frames. (No named function inside what runs in the page: the
   * compiler wraps those in a helper the page does not have.)
   */
  try {
    await page.waitForFunction(
      (count) => {
        const sheet = document.querySelector('[data-testid="garment-sheet"]');
        return (
          sheet !== null &&
          Number(sheet.getAttribute('data-seated')) >= Number(sheet.getAttribute('data-cells')) &&
          Number(sheet.getAttribute('data-dressed')) >= count
        );
      },
      wearers,
      { timeout: 90_000 },
    );
  } catch {
    console.log(`${name}: not every raccoon was seated and dressed`);
  }
  for (let drawn = 0; drawn < 12; drawn += 1)
    await page.evaluate(() => new Promise((done) => window.requestAnimationFrame(done)));
  for (let frame = 0; frame < frames; frame += 1) {
    const file = frames === 1 ? `${name}.jpg` : `${name}-${String(frame)}.jpg`;
    await page.screenshot({ path: join(outDir, file), type: 'jpeg', quality: 88 });
    if (frame + 1 < frames) await page.waitForTimeout(200);
  }
  console.log(`saved ${name}`);
  for (const line of [...said].slice(0, 12)) console.log(`  console: ${line.slice(0, 300)}`);
  await page.close();
}
await browser.close();
