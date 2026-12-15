/**
 * Photographs a dev page of the running client: `pnpm tsx tools/faces/shoot.ts <url> <out.png> [w] [h] [waitMs]`.
 * Used for the face contact sheets; the dev server must already be up.
 */

import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [url, out, w = '1280', h = '592', wait = '9000'] = process.argv.slice(2);
if (url === undefined || out === undefined) {
  console.error('Usage: tsx tools/faces/shoot.ts <url> <out.png> [width] [height] [waitMs]');
  process.exit(1);
}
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
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
const errors: string[] = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url);
await page.waitForTimeout(Number(wait));
await page.screenshot({ path: out });
await browser.close();
for (const e of errors.slice(0, 8)) console.log('console:', e.slice(0, 400));
