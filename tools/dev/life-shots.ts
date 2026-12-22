/**
 * Photographs the living street, as a player standing on it sees it:
 *
 *   tsx tools/dev/life-shots.ts <port> <outDir> <name> <query> [WxH] [stills] [everyMs]
 *
 * Opens the game on play with a saved profile, waits for the street's own
 * full models to be drawn (never for a number of seconds), then takes
 * `stills` frames `everyMs` apart. Before each still the player may look round
 * and walk, as a player does: `LIFE_SWIPES` is a list of drags (`120:0,0:0`) and
 * `LIFE_WALKS` a list of milliseconds and keys (`,1300:w,,900:a+w`).
 * `LIFE_STORY` tells one small moment instead, a still at the end of each part:
 * parts are split by `|`, and each is a list of `goto=x:z` (walks there, by the
 * street's own metres), `until=text` (waits for a resident to be at it, such as
 * `caretaker:sweep:sigh`), `ms=700` and `cost=9000` (script time a frame over
 * that long) and `size=844x390` (the phone turned), split by `;`.
 * Prints the cost and who was near for each still.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [port, outDir, name, query, size = '390x844', count = '1', every = '1500'] =
  process.argv.slice(2);
if (port === undefined || outDir === undefined || name === undefined || query === undefined) {
  console.error(
    'Usage: tsx tools/dev/life-shots.ts <port> <outDir> <name> <query> [WxH] [stills] [everyMs]',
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
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  /** Milliseconds of script a frame over the next `ms`, and how many frames that was. */
  const scriptPerFrame = async (ms: number): Promise<string> => {
    const seconds = async (): Promise<number> =>
      (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'ScriptDuration')
        ?.value ?? 0;
    const before = await seconds();
    /* As text, so that nothing the compiler adds goes into the page with it. */
    const frames = await page.evaluate<number>(`new Promise((done) => {
      const from = performance.now();
      let count = 0;
      const tick = () => {
        count += 1;
        if (performance.now() - from < ${String(ms)}) requestAnimationFrame(tick);
        else done(count);
      };
      requestAnimationFrame(tick);
    })`);
    const spent = (await seconds()) - before;
    return `script ${((spent * 1000) / frames).toFixed(1)} ms a frame over ${String(frames)} frames`;
  };
  const stats = (): Promise<Record<string, unknown>> =>
    page.evaluate(() => ({ ...(Reflect.get(window, '__roomatePerf') as object | undefined) }));
  const from = Date.now();
  /* Behind the front door until the street is ready: nobody has seen it before that. */
  await page
    .getByTestId('scene-loading')
    .waitFor({ state: 'hidden', timeout: 100_000 })
    .catch(() => {
      console.log('the loading door never opened');
    });
  const opened = Date.now();
  let steady = 0;
  while (Date.now() - opened < 10_000 && steady < 1) {
    await page.waitForTimeout(700);
    const now = await stats();
    steady = Number(now['crowdNear'] ?? 0) >= 4 ? steady + 1 : 0;
  }
  console.log('ready after', Math.round((Date.now() - from) / 1000), 's, steady', steady);
  const story = (process.env['LIFE_STORY'] ?? '').split('|').filter((part) => part !== '');
  const stills = story.length > 0 ? story.length : Number(count);
  /** Walks to a point with the keys a player has: the nearest of eight ways, asked again as he goes. */
  const goTo = async (x: number, z: number): Promise<void> => {
    let held: readonly string[] = [];
    let nearest = Infinity;
    for (let tries = 0; tries < 60; tries += 1) {
      const now = await stats();
      const dx = x - Number(now['x']);
      const dz = z - Number(now['z']);
      const away = Math.hypot(dx, dz);
      if (away < 0.45 || away > nearest + 0.4) break;
      nearest = Math.min(nearest, away);
      const yaw = (Number(now['cameraYaw']) * Math.PI) / 180;
      const ahead = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
      const right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const turn = Math.round(Math.atan2(right, ahead) / (Math.PI / 4));
      const keys = [
        ...(Math.abs(turn) <= 1 ? ['w'] : Math.abs(turn) >= 3 ? ['s'] : []),
        ...(turn >= 1 && turn <= 3 ? ['d'] : turn <= -1 && turn >= -3 ? ['a'] : []),
      ];
      for (const key of held) if (!keys.includes(key)) await page.keyboard.up(key);
      for (const key of keys) if (!held.includes(key)) await page.keyboard.down(key);
      held = keys;
      await page.waitForTimeout(120);
    }
    for (const key of held) await page.keyboard.up(key);
  };
  const tell = async (part: string): Promise<void> => {
    for (const step of part.split(';')) {
      const [verb, value = ''] = step.split('=');
      if (verb === 'cost') console.log(await scriptPerFrame(Number(value)));
      if (verb === 'ms') await page.waitForTimeout(Number(value));
      if (verb === 'size') {
        const [w = width, h = height] = value.split('x').map(Number);
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(2500);
      }
      if (verb === 'goto') {
        const [x = 0, z = 0] = value.split(':').map(Number);
        await goTo(x, z);
      }
      if (verb === 'until')
        for (let tries = 0; tries < 160; tries += 1) {
          if (JSON.stringify((await stats())['residents']).includes(value)) break;
          await page.waitForTimeout(150);
        }
    }
  };
  const swipes = (process.env['LIFE_SWIPES'] ?? '')
    .split(',')
    .map((one) => one.split(':').map(Number) as [number, number]);
  const walks = (process.env['LIFE_WALKS'] ?? '').split(',');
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
    /* Then walk, and stand to be looked at. One page load holds every still of a turn. */
    const [walkMs = 0, way = ''] = (walks[i] ?? '').split(':');
    if (Number(walkMs) > 0) {
      const press = way.split('+');
      for (const key of press) await page.keyboard.down(key);
      await page.waitForTimeout(Number(walkMs));
      for (const key of press) await page.keyboard.up(key);
    }
    await tell(story[i] ?? '');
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
    console.log(Math.round((Date.now() - from) / 1000), 's saved', path, say);
    if (i < stills - 1 && story.length === 0) await page.waitForTimeout(Number(every));
  }
  for (const error of errors) console.log('console:', error);
} finally {
  await browser.close();
}
