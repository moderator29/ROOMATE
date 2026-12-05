import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const OUT = '/home/user/ROOMATE/docs/screens/room';
mkdirSync(OUT, { recursive: true });

const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'phone-small', width: 360, height: 780 },
  { name: 'ipad-portrait', width: 820, height: 1180 },
  { name: 'ipad-landscape', width: 1180, height: 820 },
  { name: 'desktop', width: 1440, height: 900 },
];

const TIMES = [
  { name: 'morning', hours: 7.5 },
  { name: 'noon', hours: 12 },
  { name: 'evening', hours: 18.5 },
  { name: 'night', hours: 22 },
];

const COUNTER = `
window.__draws = { calls: 0, tris: 0, frames: 0 };
for (const proto of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
  const de = proto.drawElements;
  proto.drawElements = function (mode, count, type, offset) {
    window.__draws.calls += 1;
    window.__draws.tris += count / 3;
    return de.call(this, mode, count, type, offset);
  };
  const da = proto.drawArrays;
  proto.drawArrays = function (mode, first, count) {
    window.__draws.calls += 1;
    window.__draws.tris += count / 3;
    return da.call(this, mode, first, count);
  };
}
const raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = (cb) => raf((t) => { window.__draws.frames += 1; cb(t); });
`;

const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium',
  headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const problems = [];
const report = [];

async function shoot(page, url, file) {
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('canvas', { timeout: 30000 });
  await page.waitForTimeout(4000);
  const stats = await page.evaluate(() => {
    const d = window.__draws;
    const before = { ...d };
    return new Promise((resolve) => {
      let n = 0;
      const tick = () => {
        n += 1;
        if (n < 4) requestAnimationFrame(tick);
        else
          resolve({
            calls: (d.calls - before.calls) / 3,
            tris: Math.round((d.tris - before.tris) / 3),
          });
      };
      requestAnimationFrame(tick);
    });
  });
  await page.screenshot({ path: `${OUT}/${file}.png` });
  if (errors.length) problems.push(`${file}: ${errors.slice(0, 6).join(' | ')}`);
  return stats;
}

for (const size of SIZES) {
  const page = await browser.newPage({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 2,
  });
  await page.addInitScript(COUNTER);
  const stats = await shoot(page, 'http://localhost:5173/?room', size.name);
  report.push(`${size.name.padEnd(16)} draw calls ${stats.calls.toFixed(1)}  triangles ${stats.tris}`);
  await page.close();
}

// Plan view, whole flat from above.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await page.addInitScript(COUNTER);
  const stats = await shoot(page, 'http://localhost:5173/?room&plan', 'plan');
  report.push(`plan             draw calls ${stats.calls.toFixed(1)}  triangles ${stats.tris}`);
  await page.close();
}

// The dollhouse composition the founder's board asks for: the whole flat in
// one frame. The live camera is tuned by another agent, so these are taken
// with the dev distance override rather than by changing it.
for (const size of [SIZES[0], SIZES[4]]) {
  const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 2 });
  await page.addInitScript(COUNTER);
  const stats = await shoot(page, 'http://localhost:5173/?room&distance=26', `wide-${size.name}`);
  report.push(`wide-${size.name.padEnd(10)} draw calls ${stats.calls.toFixed(1)}  triangles ${stats.tris}`);
  await page.close();
}

for (const time of TIMES) {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
  await page.addInitScript(COUNTER);
  const stats = await shoot(page, `http://localhost:5173/?room&hours=${time.hours}&distance=26`, `time-${time.name}`);
  report.push(`time-${time.name.padEnd(11)} draw calls ${stats.calls.toFixed(1)}  triangles ${stats.tris}`);
  await page.close();
}

await browser.close();
console.log(report.join('\n'));
console.log('\nconsole problems:');
console.log(problems.length ? problems.join('\n') : 'none');
