import { chromium } from '@playwright/test';

const SIZES = [
  ['phone', 390, 844],
  ['phone-small', 360, 780],
  ['ipad-portrait', 820, 1180],
  ['ipad-landscape', 1180, 820],
  ['desktop', 1440, 900],
];
const OUT = '/home/user/ROOMATE/docs/screens/hud';
const URL = 'http://localhost:5173/hud-preview.html';

const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium',
  headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const log = [];
for (const [name, width, height] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(`${name}: ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => log.push(`${name}: pageerror: ${e.message}`));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForSelector('[data-testid="hud"]', { timeout: 20000 });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${OUT}/${name}.png` });

  if (name === 'phone') {
    const read = async (m) => Number(await page.getAttribute(`[data-testid="need-${m}"] [role="progressbar"]`, 'aria-valuenow'));
    // Walk east towards the kitchen until something is in reach.
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(5200);
    await page.keyboard.up('KeyD');
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/phone-walk.png` });

    const tags = await page.locator('[data-testid^="tag-"]').allTextContents();
    log.push(`INFO tags in reach: ${JSON.stringify(tags)}`);

    const before = { hunger: await read('hunger'), sanity: await read('sanity') };
    if (await page.locator('[data-testid="action-button"]').count()) {
      await page.click('[data-testid="action-button"]');
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/phone-prompt.png` });
      if (await page.locator('[data-testid="verb-sheet"]').count()) {
        await page.locator('[data-testid="verb-sheet"] button').nth(1).click();
      }
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${OUT}/phone-running.png` });
      await page.waitForTimeout(46000);
      const after = { hunger: await read('hunger'), sanity: await read('sanity') };
      log.push(`INFO needs before=${JSON.stringify(before)} after=${JSON.stringify(after)}`);
    } else {
      log.push('INFO no action button after walking');
    }

    await page.click('[data-testid="radial-centre"]');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/phone-radial.png` });
    await page.keyboard.press('Escape');
  }
  await ctx.close();
}
await browser.close();
console.log([...new Set(log)].join('\n') || 'clean');
