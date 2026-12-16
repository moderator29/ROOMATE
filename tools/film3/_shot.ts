import { chromium } from '@playwright/test';
const [, , url, out, wait = '8000', size = '1280x720'] = process.argv;
const [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: w, height: h } });
p.on('pageerror', e => console.log('err', e.message.slice(0,200)));
await p.goto(url); await p.waitForTimeout(Number(wait));
await p.screenshot({ path: out, type: 'jpeg', quality: 85 }); await b.close();
