/**
 * Proves the shop's door, once for each way its goods can come:
 *
 *   flock -w 5400 /tmp/roomate-render.lock timeout -k 5 170 \
 *     pnpm exec tsx tools/goods/door.ts http://localhost:5199 <out-dir> late
 *
 * `plain` holds nothing back, `late` holds the goods' code back 9 s, `never` until after the door has
 * opened, `fail` refuses it. Prints when each thing happened and saves what
 * he saw as the door opened and in the seconds after. The Green Crate has to
 * have bays in it, and he has to be seen in every picture (`docs/team/handoff/d22-goods-green-crate.patch`).
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, seedScript } from '../perf/browser.ts';

const [base, out, mode] = process.argv.slice(2);
if (
  base === undefined ||
  out === undefined ||
  !['plain', 'late', 'never', 'fail'].includes(mode ?? '')
) {
  throw new Error('usage: door.ts <base-url> <out-dir> plain|late|never|fail');
}
mkdirSync(out, { recursive: true });

const began = Date.now();
const say = (what: string): void => {
  console.log(((Date.now() - began) / 1000).toFixed(1), what);
};

const browser = await launch();
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    say(`page error: ${error.message}`);
  });
  let letGo = (): void => undefined;
  const gate = new Promise<void>((open) => {
    letGo = open;
  });
  await page.route('**/goods/ShopGoods.tsx*', async (route) => {
    say('goods asked for');
    if (mode === 'fail') return route.abort();
    if (mode === 'plain') return route.continue();
    await (mode === 'late' ? new Promise((done) => setTimeout(done, 9_000)) : gate);
    say('goods served');
    return route.continue();
  });
  await page.addInitScript(seedScript('medium'));
  await page.goto(`${base}/?at=grocer&hour=12&debug=1#play`, { timeout: 120_000 });
  const stage = (): Promise<string> =>
    page.evaluate(`import('/src/perf/worldLoad.ts').then((m) => m.useWorldLoad.getState().stage)`);
  let last = '';
  while (last !== 'ready' && Date.now() - began < 120_000) {
    const now = await stage();
    if (now !== last) say(now);
    last = now;
    await page.waitForTimeout(150);
  }
  say(last === 'ready' ? 'the door is open' : 'STILL SHUT');
  await page.screenshot({ path: join(out, `door-${String(mode)}-opens.jpg`), type: 'jpeg' });
  letGo();
  for (let i = 0; i < 8; i += 1) {
    await page.waitForTimeout(400);
    await page.screenshot({
      path: join(out, `door-${String(mode)}-after-${String(i)}.jpg`),
      type: 'jpeg',
    });
  }
} finally {
  await browser.close();
}
