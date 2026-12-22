/**
 * The rebuilt home, pictured and counted: one browser, one page a still.
 *
 *   render pnpm exec tsx tools/world/shoot-home.ts http://localhost:5302 <outDir> 390x844 \
 *     day="hours=11" evening="hours=20"
 *
 * Each `name=query` is added to the loft's preview page. It waits for every
 * raccoon to be drawn and for the downloads to stop, never for a number of
 * seconds. With each still goes what the frame cost, counted at the WebGL
 * calls over whole frames (every pass, shadows included), and each
 * raccoon's share of the screen, off his posed outline. A still over the
 * home's budget for its size (`HOME_BUDGET`) fails the run.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { HOME_BUDGET } from '../../packages/content/src/homes/loft-3b.ts';

const [base, outDir, sizeList = '390x844', ...shots] = process.argv.slice(2);
if (base === undefined || outDir === undefined || shots.length === 0) {
  console.error('Usage: tsx tools/world/shoot-home.ts <baseUrl> <outDir> <sizes> <name=query> ...');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

/** Counts draws and triangles between one animation frame and the next. */
const COUNTER = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const c = window.__cost = { calls: 0, tris: 0, frames: [] };
  const add = (mode, count, copies) => { c.calls += 1; if (mode === 4) c.tris += (count / 3) * copies; };
  const wrap = (name, read) => { const was = P[name]; P[name] = function (...a) { add(...read(a)); return was.apply(this, a); }; };
  wrap('drawElements', (a) => [a[0], a[1], 1]);
  wrap('drawArrays', (a) => [a[0], a[2], 1]);
  wrap('drawElementsInstanced', (a) => [a[0], a[1], a[4]]);
  wrap('drawArraysInstanced', (a) => [a[0], a[2], a[3]]);
  const tick = () => { if (c.calls > 0) c.frames.push([c.calls, Math.round(c.tris)]); c.calls = 0; c.tris = 0; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})()`;

interface Outline {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}
type Host = {
  __cost?: { frames: [number, number][] };
  __roomateOutlines?: () => Outline[];
  __roomatePrograms?: () => number;
  __roomateLens?: () => readonly number[];
};

/** What this size may cost: a phone by how it is held, anything bigger as one. */
const budgetFor = (width: number, height: number): { draws: number; triangles: number } =>
  Math.min(width, height) >= 540
    ? HOME_BUDGET.wide
    : width > height
      ? HOME_BUDGET.sideways
      : HOME_BUDGET.upright;

const raccoons = (query: string): number => (query.includes('sofa=') ? 2 : 1);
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
const rows: unknown[] = [];
for (const size of sizeList.split(',')) {
  const [width = 390, height = 844] = size.split('x').map(Number);
  for (const shot of shots) {
    const cut = shot.indexOf('=');
    const name = shot.slice(0, cut);
    const query = shot.slice(cut + 1);
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      hasTouch: Math.min(width, height) < 900,
      isMobile: Math.min(width, height) < 540,
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 300));
    });
    await page.addInitScript(COUNTER);
    /* `you=Name` is a player who has been through creation as this raccoon: what he wrote is on his things. */
    const asked = new URLSearchParams(query);
    const you = asked.get('you');
    if (you !== null) {
      const profile = JSON.stringify({
        name: you,
        characterId: asked.get('character') ?? 'boss',
        created: true,
      });
      await page.addInitScript(
        `localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile)})`,
      );
    }
    /* `home=flat` pictures the old flat with the same counter, for a before. */
    const home = query.includes('home=') ? '' : '&home=loft-3b';
    await page.goto(`${base}/?room&debug=1${home}&${query}`);
    /* Every raccoon drawn: his skin is in the scene and somewhere on the glass. */
    await page
      .waitForFunction(
        (count) => {
          const read = (window as unknown as Host).__roomateOutlines;
          return read !== undefined && read().length >= count;
        },
        raccoons(query),
        { timeout: 100_000, polling: 500 },
      )
      .catch((reason: unknown) => {
        console.error(errors.slice(0, 8).join('\n'));
        throw reason;
      });
    await page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => undefined);
    /* Twenty more frames: the lamps come up and the fades finish. */
    const drawn = await page.evaluate(() => (window as unknown as Host).__cost?.frames.length ?? 0);
    await page.waitForFunction(
      (target) => ((window as unknown as Host).__cost?.frames.length ?? 0) >= target,
      drawn + Number(process.env['SHOOT_FRAMES'] ?? 20),
      { timeout: 120_000 },
    );
    const file = join(outDir, `${name}-${size}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
    const row = await page.evaluate((tall) => {
      const host = window as unknown as Host;
      const last = host.__cost?.frames.slice(-9) ?? [];
      const middle = [...last].sort((a, b) => a[0] - b[0])[Math.floor(last.length / 2)];
      const outlines = (host.__roomateOutlines?.() ?? []).map((o) => ({
        share: Math.round(((o.bottom - o.top) / tall) * 1000) / 10,
        box: [o.left, o.top, o.right, o.bottom].map(Math.round),
      }));
      return {
        drawCalls: middle?.[0],
        triangles: middle?.[1],
        raccoons: outlines,
        programs: host.__roomatePrograms?.(),
        lens: host.__roomateLens?.(),
      };
    }, height);
    const budget = budgetFor(width, height);
    const within =
      (row.drawCalls ?? Infinity) <= budget.draws &&
      (row.triangles ?? Infinity) <= budget.triangles;
    if (!within) process.exitCode = 2;
    rows.push({ name, size, file, ...row, within, errors });
    console.log(JSON.stringify({ name, size, ...row, within, errors: errors.slice(0, 5) }));
    await context.close();
  }
}
writeFileSync(join(outDir, 'home.json'), JSON.stringify(rows, null, 2));
await browser.close();
