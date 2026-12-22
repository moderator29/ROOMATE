/**
 * Stills of a scene of the running game, at the playing sizes.
 *
 *   flock -w 2400 /tmp/roomate-render.lock pnpm exec tsx tools/world/shoot-street.ts \
 *     --base-url http://127.0.0.1:5271 --query "at=corner-shop&hour=11" \
 *     --sizes 390x844,1440x900 --out docs/screens/d22-districts --name row-day
 *
 * It waits for the scene, never for a count of seconds: the game says the world
 * is `ready` (`perf/worldLoad.ts`), then downloads must be quiet for five seconds (`--quiet`).
 * `--path` opens another page of the client (the districts review page).
 * `--shots "name|path|query;name|path|query"` takes several in one browser,
 * most important first, so the second loads from the first one's cache.
 * `--frames <n>` then takes n more, `--every <ms>` apart, for judging motion.
 * The pictures are the game's own frames; nothing is retouched.
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { flag, launch, seedScript } from '../perf/browser.ts';
import { arrived, WORLD_READY } from './arrived.ts';

const base = flag('base-url') ?? 'http://127.0.0.1:5173';
const query = flag('query') ?? '';
const path = flag('path') ?? '/';
const out = flag('out') ?? 'docs/screens/d22-districts';
const name = flag('name') ?? 'street';
/** How long downloads must be quiet before the picture: models decode after they arrive. */
const quietMs = Number(flag('quiet') ?? '5000');
const ready = flag('ready') ?? WORLD_READY;
/** A review page has no budget meter: its canvas is the sign it has drawn. */
const HARNESS_READY = "document.querySelector('canvas') !== null";
const sizes = (flag('sizes') ?? '390x844').split(',').map((size) => {
  const [w, h] = size.split('x').map(Number);
  return { width: w ?? 390, height: h ?? 844 };
});

interface Shot {
  readonly name: string;
  readonly path: string;
  readonly query: string;
}
const shots: readonly Shot[] =
  flag('shots') === undefined
    ? [{ name, path, query }]
    : (flag('shots') ?? '').split(';').map((entry) => {
        const [shotName, shotPath, shotQuery] = entry.split('|');
        return { name: shotName ?? name, path: shotPath ?? path, query: shotQuery ?? '' };
      });

const browser = await launch();
try {
  mkdirSync(out, { recursive: true });
  for (const size of sizes) {
    const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
    for (const shot of shots) {
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      let last = Date.now();
      page.on('request', () => {
        last = Date.now();
      });
      page.on('requestfinished', () => {
        last = Date.now();
      });
      await page.addInitScript(seedScript('medium'));
      const game = shot.path === '/';
      const full = game ? `${shot.query === '' ? '' : `${shot.query}&`}debug=1` : shot.query;
      await page.goto(`${base}${shot.path}?${full}${game ? '#play' : ''}`, { timeout: 120_000 });
      await arrived(page, game ? ready : HARNESS_READY);
      const until = Date.now() + 60_000;
      while (Date.now() - last < quietMs && Date.now() < until) await page.waitForTimeout(250);
      const file = join(out, `${shot.name}-${String(size.width)}x${String(size.height)}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 88, timeout: 60_000 });
      process.stdout.write(`${file}${errors.length > 0 ? ` errors: ${errors.join(' | ')}` : ''}\n`);
      for (let k = 1; k <= Number(flag('frames') ?? '0'); k += 1) {
        await page.waitForTimeout(Number(flag('every') ?? '400'));
        const next = file.replace('.jpg', `-f${String(k).padStart(2, '0')}.jpg`);
        await page.screenshot({ path: next, type: 'jpeg', quality: 80, timeout: 60_000 });
        process.stdout.write(`${next}\n`);
      }
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
}
