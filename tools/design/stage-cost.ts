/**
 * What the creation stage costs while the player turns the raccoon.
 *
 *   flock -w 1500 /tmp/roomate-render.lock \
 *     pnpm tsx tools/design/stage-cost.ts http://localhost:5303 [seconds] [cpuSlowdown]
 *
 * Opens character creation on an upright phone (390x844, pixel ratio 2),
 * waits for the model, then drags the stage left and right for a few seconds
 * and reports, per frame:
 * - draw calls and triangles, counted at the WebGL calls themselves;
 * - script time: the time spent inside `requestAnimationFrame` callbacks
 *   (three's render and our frame code), with the main thread slowed by the
 *   given factor (4 by default, a mid-range phone against this machine).
 *
 * There is no GPU here: the picture is drawn in software, so this tool
 * reports no frame rate. Script time is only comparable with itself.
 */

import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [base, seconds = '5', slowdown = '4'] = process.argv.slice(2);
if (base === undefined) {
  console.error('Usage: tsx tools/design/stage-cost.ts <baseUrl> [seconds] [cpuSlowdown]');
  process.exit(1);
}

const COUNTER = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const c = (window.__stageCost = { on: false, frames: 0, calls: 0, tris: 0, script: [] });
  const count = (mode, n) => {
    if (!c.on) return;
    c.calls += 1;
    c.tris += mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0;
  };
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const real = P[name];
    P[name] = function (mode, a, b, d, instances) {
      const n = name.startsWith('drawElements') ? a : b;
      count(mode, n * (name.endsWith('Instanced') ? (name === 'drawElementsInstanced' ? instances : d) : 1));
      return real.apply(this, arguments);
    };
  }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    raf((time) => {
      const start = performance.now();
      callback(time);
      if (c.on) {
        c.script.push(performance.now() - start);
        c.frames += 1;
      }
    });
})();`;

interface Cost {
  frames: number;
  calls: number;
  tris: number;
  script: number[];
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
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
});
const page = await context.newPage();
await page.addInitScript(COUNTER);
await page.goto(`${base}/#/create`);
await page.waitForFunction(
  () =>
    document.querySelector('[data-testid="hero-preview"]')?.getAttribute('data-ready') === 'true',
  undefined,
  { timeout: 120_000 },
);
await page.waitForTimeout(3000);

const session = await context.newCDPSession(page);
await session.send('Emulation.setCPUThrottlingRate', { rate: Number(slowdown) });

const measure = async (label: string, act: () => Promise<void>): Promise<void> => {
  await page.evaluate(() => {
    const c = (window as unknown as { __stageCost: Cost }).__stageCost;
    c.frames = 0;
    c.calls = 0;
    c.tris = 0;
    c.script = [];
    (c as Cost & { on: boolean }).on = true;
  });
  await act();
  const cost = await page.evaluate(() => {
    const c = (window as unknown as { __stageCost: Cost & { on: boolean } }).__stageCost;
    c.on = false;
    return { frames: c.frames, calls: c.calls, tris: c.tris, script: c.script };
  });
  const sorted = [...cost.script].sort((a, b) => a - b);
  const at = (share: number): number =>
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0;
  const mean = sorted.reduce((sum, ms) => sum + ms, 0) / Math.max(1, sorted.length);
  console.log(
    `${label}: ${String(cost.frames)} frames; per frame ${(cost.calls / Math.max(1, cost.frames)).toFixed(1)} draw calls, ` +
      `${Math.round(cost.tris / Math.max(1, cost.frames)).toLocaleString('en')} triangles; ` +
      `script ${mean.toFixed(1)} ms mean, ${at(0.5).toFixed(1)} median, ${at(0.95).toFixed(1)} at the 95th centile ` +
      `(CPU slowed ${slowdown}x)`,
  );
};

const box = await page.getByTestId('hero-preview').boundingBox();
if (box === null) throw new Error('No stage on the page.');
const y = box.y + box.height / 2;
const left = box.x + box.width * 0.2;
const right = box.x + box.width * 0.8;

await measure('standing', async () => {
  await page.waitForTimeout(Number(seconds) * 1000);
});
await measure('turning', async () => {
  const until = Date.now() + Number(seconds) * 1000;
  await page.mouse.move(left, y);
  await page.mouse.down();
  while (Date.now() < until) {
    await page.mouse.move(right, y, { steps: 20 });
    await page.mouse.move(left, y, { steps: 20 });
  }
  await page.mouse.up();
});
await browser.close();
