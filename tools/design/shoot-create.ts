/**
 * Photographs character creation as a player meets it: the first paint, then
 * a second raccoon picked, the name refusal, and how he is.
 *
 *   flock -w 1500 /tmp/roomate-render.lock \
 *     pnpm tsx tools/design/shoot-create.ts http://localhost:5303 <outDir> [sizes]
 *
 * Writes `<outDir>/create-<state>-<w>x<h>.jpg`. Console errors are printed.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { seated } from './seated.ts';

const [base, outDir, sizeList = '390x844,360x740,844x390,1440x900', arrival = ''] =
  process.argv.slice(2);
if (base === undefined || outDir === undefined) {
  console.error('Usage: tsx tools/design/shoot-create.ts <baseUrl> <outDir> [sizes]');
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
  ],
});

for (const size of sizeList.split(',')) {
  const [width = 390, height = 844] = size.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('ERR_CONNECTION_REFUSED'))
      console.log(`console: ${m.text().slice(0, 200)}`);
  });
  page.on('pageerror', (e) => console.log(`error: ${e.message.slice(0, 200)}`));
  const shot = async (state: string): Promise<void> => {
    await page.screenshot({
      path: join(outDir, `create-${state}-${size}.jpg`),
      type: 'jpeg',
      quality: 86,
    });
    console.log(`saved create-${state}-${size}.jpg`);
  };
  const landed = (): Promise<void> => seated(page, 'hero-preview', 120_000);
  const step = async (name: string): Promise<void> => {
    const tab = page.getByRole('tab', { name });
    if ((await tab.count()) > 0) await tab.click();
  };

  await page.goto(`${base}/#/create`);
  await page.getByTestId('create-screen').waitFor({ timeout: 60_000 });
  // The first paint: the portrait and the running bar, before the model lands.
  await page.waitForTimeout(600);
  await shot('first-paint');
  await landed();
  await shot('who');

  await page.getByTestId('pedestal-freeloader').click();
  /*
   * The arrival, as a run of stills of the stage: taken as fast as the page
   * gives them, each named for the milliseconds since the press.
   */
  if (arrival === 'arrival') {
    const pressed = Date.now();
    for (let frame = 0; frame < 10; frame += 1) {
      const at = Date.now() - pressed;
      await page.screenshot({
        path: join(outDir, `arrival-${size}-${String(frame).padStart(2, '0')}-${String(at)}ms.jpg`),
        type: 'jpeg',
        quality: 80,
        clip: { x: 0, y: 0, width, height: Math.round(height * 0.72) },
      });
    }
  }
  // The stage drops its ready mark for the new raccoon on the next render.
  await page
    .waitForFunction(
      `document.querySelector('[data-testid="hero-preview"]')?.getAttribute('data-ready') !== 'true'`,
    )
    .catch(() => undefined);
  await landed();
  await shot('picked');

  await step('Name');
  await page.getByTestId('name-field').fill('');
  await page.getByTestId('start-button').click();
  await page.waitForTimeout(500);
  await shot('name-missing');
  /*
   * The keyboard up on an upright phone: where the browser shrinks the page
   * for it, the field and the gold key must both still be on the screen.
   */
  if (width < 500) {
    await page.setViewportSize({ width, height: height - 300 });
    await page.getByTestId('name-field').focus();
    await page.waitForTimeout(600);
    await shot('keyboard');
    const reach = await page.evaluate(`['name-field', 'start-button'].map((id) => {
      const r = document.querySelector('[data-testid="' + id + '"]').getBoundingClientRect();
      return id + ' ' + Math.round(r.top) + '-' + Math.round(r.bottom) + ' of ' + window.innerHeight;
    }).join('; ')`);
    console.log(`keyboard ${size}: ${String(reach)}`);
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
  }
  await page.getByTestId('roll-name').click();

  await step('Vibe');
  await page.waitForTimeout(500);
  await shot('vibe');
  await page.close();
}
await browser.close();
