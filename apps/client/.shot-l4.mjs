// usage: node shot.mjs out-prefix "path?query" [waitMs] [sizes]
import { chromium } from '@playwright/test';
const [, , prefix, path, waitArg, sizesArg] = process.argv;
const wait = Number(waitArg ?? 20000);
const sizes = (sizesArg ?? '844x390,1440x900').split(',').map((s) => s.split('x').map(Number));
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
for (const [w, h] of sizes) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`http://localhost:5744/${path}`);
  await p.waitForSelector('canvas', { timeout: 120000 });
  await p.waitForTimeout(wait);
  await p.screenshot({ path: `${prefix}-${w}x${h}.jpg`, quality: 85, type: 'jpeg' });
  if (errs.length) console.log('ERR', errs.slice(0, 5).join('\n'));
  await p.close();
}
await b.close();
