import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const deadline = Date.now() + 9 * 60 * 1000;
let ok = false;
while (Date.now() < deadline && !ok) {
  const p = await b.newPage({ viewport: { width: 800, height: 600 } });
  try {
    await p.goto('http://localhost:5173/?room', { waitUntil: 'load' });
    await p.waitForSelector('canvas', { timeout: 8000 });
    ok = true;
  } catch { /* still broken, try again */ }
  await p.close();
  if (!ok) await new Promise(r => setTimeout(r, 15000));
}
await b.close();
console.log(ok ? 'READY' : 'STILL BROKEN');
