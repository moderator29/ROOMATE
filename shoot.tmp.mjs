import { chromium } from '@playwright/test';

const SIZES = [
  ['phone', 390, 844],
  ['phone-small', 360, 780],
  ['ipad-portrait', 820, 1180],
  ['ipad-landscape', 1180, 820],
  ['desktop', 1440, 900],
];

const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});

async function toFlat(page, tag) {
  const log = [];
  page.on('console', (m) => {
    if (m.type() === 'error') log.push(`${tag} ERROR ${m.text()}`);
  });
  page.on('pageerror', (e) => log.push(`${tag} PAGEERROR ${e.message}`));
  await page.goto('http://localhost:5173/', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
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
    await page.waitForTimeout(900);
  }
  return log;
}

for (const [name, width, height] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  const log = await toFlat(page, name);
  const hud = await page.locator('[data-testid="hud"]').count();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `docs/screens/hud/${name}.png` });
  console.log(`${name} hud=${hud} ${log.slice(0, 4).join(' | ')}`);
  if (name === 'phone') {
    // Let the flat run so the roommates do something, then catch them at it.
    await page.waitForTimeout(6000);
    await page.screenshot({ path: 'docs/screens/hud/phone-flat-alive.png' });
    const bubbles = await page.locator('[data-testid="speech-layer"]').count();
    const doing = await page.locator('[data-testid="roommate-stack"]').first();
    await doing.click().catch(() => {});
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'docs/screens/hud/phone-roommates.png' });
    const text = await page.locator('[data-testid="roommate-doing"]').textContent().catch(() => '');
    console.log(`INFO bubbles=${bubbles} doing=${text}`);
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(400);
    await page.locator('[data-testid="radial-centre"]').click().catch(() => {});
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'docs/screens/hud/phone-radial.png' });
  }
  await page.close();
}

await browser.close();
