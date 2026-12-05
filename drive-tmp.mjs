import { chromium } from '@playwright/test';
const OUT = '/home/user/ROOMATE/docs/screens/hud';
const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium', headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const log = [];
page.on('console', (m) => { if (m.type() === 'error') log.push(`error: ${m.text()}`); });
page.on('pageerror', (e) => log.push(`pageerror: ${e.message}`));
await page.goto('http://localhost:5173/hud-preview.html', { waitUntil: 'load' });
await page.waitForSelector('[data-testid="hud"]');
await page.waitForTimeout(3000);
const read = async (m) => Number(await page.getAttribute(`[data-testid="need-${m}"] [role="progressbar"]`, 'aria-valuenow'));
await page.keyboard.down('KeyD');
await page.waitForTimeout(5200);
await page.keyboard.up('KeyD');
await page.waitForTimeout(800);
const before = { hunger: await read('hunger'), sanity: await read('sanity') };
await page.click('[data-testid="action-button"]');
await page.waitForTimeout(600);
if (await page.locator('[data-testid="verb-sheet"]').count()) {
  await page.locator('[data-testid="verb-sheet"] button').nth(1).click();
}
await page.waitForSelector('[data-testid="action-running"]', { timeout: 10000 });
await page.waitForSelector('[data-testid="action-running"]', { state: 'detached', timeout: 180000 });
await page.waitForTimeout(600);
const after = { hunger: await read('hunger'), sanity: await read('sanity') };
log.push(`INFO needs before=${JSON.stringify(before)} after=${JSON.stringify(after)}`);
await page.screenshot({ path: `${OUT}/phone-after-interaction.png` });
await browser.close();
console.log(log.join('\n') || 'clean');
