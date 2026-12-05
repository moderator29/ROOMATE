import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1180, height: 820 } });
p.on('pageerror', e => console.log('PAGEERROR', e.stack?.slice(0,900)));
await p.goto('http://localhost:5173/?room', { waitUntil: 'load' });
await p.waitForTimeout(4000);
console.log('canvas', await p.locator('canvas').count());
await b.close();
