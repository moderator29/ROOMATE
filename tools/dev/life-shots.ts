/**
 * Photographs the living street, as a player standing on it sees it:
 *
 *   tsx tools/dev/life-shots.ts <port> <outDir> <name> <query> [WxH] [stills] [everyMs] [keys]
 *
 * Opens the game on play with a saved profile, waits for the street's own
 * full models to be drawn (never for a number of seconds), then takes
 * `stills` frames `everyMs` apart. `keys` is held down between the first and
 * the last still (`w`, `a+w`), so a reaction to the player walking up can be
 * seen in order. `LIFE_SWIPES` is a list of drags across the picture, one
 * before each still (`120:0,0:0`), to look round as a player does. Prints the frame's cost and who was near for each still.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [port, outDir, name, query, size = '390x844', count = '1', every = '1500', keys = ''] =
  process.argv.slice(2);
if (port === undefined || outDir === undefined || name === undefined || query === undefined) {
  console.error(
    'Usage: tsx tools/dev/life-shots.ts <port> <outDir> <name> <query> [WxH] [stills] [everyMs] [keys]',
  );
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const [width = 390, height = 844] = size.split('x').map(Number);
const profile = JSON.stringify({
  name: 'Maple',
  characterId: process.env['LIFE_AS'] ?? 'freeloader',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

const bundled = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({
  ...(existsSync(bundled) ? { executablePath: bundled } : {}),
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    /* A phone, so the street draws the phone's tier. */
    hasTouch: Math.min(width, height) < 540,
    isMobile: Math.min(width, height) < 540,
  });
  const errors = new Set<string>();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.add(m.text().slice(0, 300));
  });
  page.on('pageerror', (e) => errors.add(e.message.slice(0, 300)));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile)})`,
  );
  await page.goto(`http://localhost:${port}/?debug=1&${query}#play`);
  await page.waitForSelector('canvas', { timeout: 90_000 });
  const stats = (): Promise<Record<string, unknown>> =>
    page.evaluate(() => ({ ...(Reflect.get(window, '__roomatePerf') as object | undefined) }));
  const from = Date.now();
  let steady = 0;
  while (Date.now() - from < 110_000 && steady < 3) {
    await page.waitForTimeout(1500);
    const now = await stats();
    steady =
      Number(now['crowdNear'] ?? 0) >= 4 && Number(now['raccoonsArriving'] ?? 1) === 0
        ? steady + 1
        : 0;
  }
  console.log('ready after', Math.round((Date.now() - from) / 1000), 's, steady', steady);
  const held = keys === '' ? [] : keys.split('+');
  const stills = Number(count);
  const swipes = (process.env['LIFE_SWIPES'] ?? '')
    .split(',')
    .map((one) => one.split(':').map(Number) as [number, number]);
  for (let i = 0; i < stills; i += 1) {
    const [dx = 0, dy = 0] = swipes[i] ?? [];
    if (dx !== 0 || dy !== 0) {
      const at = {
        /* The right half: the left is the stick. */
        x: width * 0.76 - dx / 2,
        y: height * 0.45 - dy / 2,
      };
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await page.mouse.move(at.x + dx, at.y + dy, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(Number(every));
    }
    if (i === 1) {
      /* Having looked round: walk this long, then stand and be looked at. */
      const walkMs = Number(process.env['LIFE_WALK_MS'] ?? 0);
      if (walkMs > 0) {
        for (const key of held) await page.keyboard.down(key);
        await page.waitForTimeout(walkMs);
        for (const key of held) await page.keyboard.up(key);
        held.length = 0;
      }
    }
    const path = join(outDir, stills === 1 ? `${name}.jpg` : `${name}-${String(i + 1)}.jpg`);
    await page.screenshot({ path, type: 'jpeg', quality: 88 });
    const now = await stats();
    const say = [
      'x',
      'z',
      'cameraYaw',
      'drawCalls',
      'triangles',
      'crowdNear',
      'crowdFar',
      'residents',
    ]
      .map((key) => `${key}=${JSON.stringify(now[key])}`)
      .join(' ');
    console.log('saved', path, say);
    if (i === 0) for (const key of held) await page.keyboard.down(key);
    if (i === stills - 2) for (const key of held) await page.keyboard.up(key);
    if (i < stills - 1) await page.waitForTimeout(Number(every));
  }
  for (const error of errors) console.log('console:', error);
} finally {
  await browser.close();
}
