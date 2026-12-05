import { chromium } from '@playwright/test';
const [name, width, height, extra] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({
  viewport: { width: Number(width), height: Number(height) },
  deviceScaleFactor: 2,
});
const log = [];
page.on('console', (m) => { if (m.type() === 'error') log.push(`ERROR ${m.text()}`); });
page.on('pageerror', (e) => log.push(`PAGEERROR ${e.message}`));
await page.goto('http://localhost:5173/', { waitUntil: 'load' });
await page.waitForTimeout(1000);
for (let i = 0; i < 14; i += 1) {
  if (await page.locator('[data-testid="hud"]').count()) break;
  const buttons = page.locator('button:visible');
  const n = await buttons.count();
  let clicked = false;
  for (let b = 0; b < n; b += 1) {
    const text = ((await buttons.nth(b).textContent()) ?? '').trim();
    if (/play|start|next|continue|let|yes|ok|done|skip|go/i.test(text)) {
      await buttons.nth(b).click().catch(() => {});
      clicked = true;
      break;
    }
  }
  if (!clicked && n > 0) await buttons.nth(n - 1).click().catch(() => {});
  await page.waitForTimeout(700);
}
const hud = await page.locator('[data-testid="hud"]').count();
await page.waitForTimeout(1500);
await page.screenshot({ path: `docs/screens/hud/${name}.png` });
console.log(`${name} hud=${hud} ${log.slice(0, 3).join(' | ')}`);
if (extra === 'alive') {
  await page.waitForTimeout(8000);
  await page.screenshot({ path: 'docs/screens/hud/phone-flat-alive.png' });
  await page.locator('[data-testid="roommate-stack"]').first().click().catch(() => {});
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'docs/screens/hud/phone-roommates.png' });
  const text = await page.locator('[data-testid="roommate-doing"]').textContent().catch(() => '');
  console.log(`INFO doing=${text}`);
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(500);
  await page.locator('[data-testid="radial-centre"]').click().catch(() => {});
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screens/hud/phone-radial.png' });
  console.log(`INFO errors=${log.length} ${log.slice(0, 3).join(' | ')}`);
}
await browser.close();
