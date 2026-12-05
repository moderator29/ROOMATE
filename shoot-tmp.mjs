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

const problems = [];
for (const [name, width, height] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${name}: ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${name}: pageerror: ${e.message}`));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForSelector('[data-testid="hud"]', { timeout: 20000 });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/${name}.png` });

  if (name === 'phone') {
    // Walk to the fridge and interact.
    const before = await page.getAttribute('[data-testid="need-hunger"] [role="progressbar"]', 'aria-valuenow');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(2600);
    await page.keyboard.up('KeyD');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/phone-walk.png` });
    const tagVisible = await page.locator('[data-testid="action-button"]').count();
    problems.push(`INFO action-button count after walk: ${tagVisible}`);
    if (tagVisible > 0) {
      await page.click('[data-testid="action-button"]');
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/phone-prompt.png` });
    }
    await page.click('[data-testid="radial-core"]');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/phone-radial.png` });
    await page.click('[data-testid="radial-core"]');
    const after = await page.getAttribute('[data-testid="need-hunger"] [role="progressbar"]', 'aria-valuenow');
    problems.push(`INFO hunger before=${before} after=${after}`);
  }
  await ctx.close();
}
await browser.close();
console.log(problems.join('\n') || 'clean');
