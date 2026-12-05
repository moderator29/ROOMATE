import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
for (const wait of [4000, 9000]) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:5173/?room', { waitUntil: 'load' });
  await p.waitForSelector('canvas');
  await p.waitForTimeout(wait);
  await p.screenshot({ path: `/tmp/claude-0/s/217948030070/scratchpad/phone-${wait}.png` });
  await p.close();
}
await b.close();
