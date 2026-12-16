import { chromium } from '@playwright/test';
const [base, outDir, ...paths] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium',
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
for (const [i, p] of paths.entries()) {
  await page.goto(`${base}${p}`);
  await page.waitForTimeout(Number(process.env.WAIT ?? 25000));
  await page.screenshot({ path: `${outDir}/peek-${i}.jpg`, type: 'jpeg', quality: 85 });
  console.log('shot', i, p);
}
await browser.close();
