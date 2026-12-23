/**
 * Films the guide on `/nav.html` without a GPU: one page load, then a list of
 * steps, with the page's own clock held still between frames so a walk or a
 * turn is judged at its true speed.
 *
 *   flock -w 1500 /tmp/roomate-render.lock timeout 170 pnpm exec tsx tools/dev/film-nav.ts \
 *     --base http://127.0.0.1:24415 --out /tmp/shots/a --hour 13.5 \
 *     --stand=-20.5,18.6,-1.5708 --plan "freeze: ; js:… ; film:f,66,130,11.6/9.6/6.2/3.4/2/0"
 *
 * Steps are separated by ` ; `:
 *   stand:x,z,facing,place   put him there; `place` (block-c/late-shelf) or nothing
 *   js:code                  run it in the page and print what it gives
 *   click:testid             press a button
 *   size:844x390, wait:ms, shot:name
 *   freeze:                  hold the clock. Only the steps below move it on
 *   steps:name,count,ms,every   move on by `ms` a frame, a picture every so many
 *   film:name,ms,most,a/b/c     a picture as the metres left pass each number
 *   run:x,most               move on 66 ms at a time until the car is west of x
 */

import type { Page } from '@playwright/test';
import { flag, launch, seedScript } from '../perf/browser.ts';

/** The follower looks eight times a real second: a frame waits for it to have looked. */
const LOOK_MS = 135;
const FREEZE = `(() => {
  let t = performance.now(); let queue = [];
  performance.now = () => t;
  window.requestAnimationFrame = (f) => { queue.push(f); return queue.length; };
  window.cancelAnimationFrame = () => undefined;
  window.__step = (ms) => { t += ms; const run = queue; queue = []; for (const f of run) f(t); };
})()`;

const base = flag('base') ?? 'http://127.0.0.1:24415';
const out = flag('out') ?? '/tmp/nav';
const stand = process.argv.find((arg) => arg.startsWith('--stand='))?.slice(8) ?? '-7,16.6,0';
const began = Date.now();
const say = (...words: unknown[]): void => {
  console.log(((Date.now() - began) / 1000).toFixed(0), ...words);
};

interface Now {
  readonly status: string;
  readonly left?: string;
}

async function play(page: Page, step: string): Promise<void> {
  const [what = '', ...rest] = step.trim().split(':');
  const arg = rest.join(':');
  const parts = arg.split(',');
  const now = async (): Promise<string> => String(await page.evaluate('window.__navStage.now()'));
  const shot = async (name: string): Promise<void> => {
    say(name, await now());
    await page.screenshot({ path: `${out}-${name}.png`, timeout: 60_000 });
  };
  const on = async (ms: string | undefined): Promise<void> => {
    await page.evaluate(`window.__step(${ms ?? '66'})`);
    await page.waitForTimeout(LOOK_MS);
  };
  switch (what) {
    case 'stand': {
      const [x, z, facing, place = ''] = parts;
      await page.evaluate(`window.__navStage.stand(${x}, ${z}, ${facing}, '${place}')`);
      await page.waitForTimeout(1500);
      return;
    }
    case 'js':
      say('js', String(await page.evaluate(arg)).slice(0, 1000));
      return;
    case 'click':
      await page.click(`[data-testid=${arg}]`, { timeout: 15_000, force: true });
      return;
    case 'size': {
      const [width = 390, height = 844] = arg.split('x').map(Number);
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(1500);
      return;
    }
    case 'wait':
      await page.waitForTimeout(Number(arg));
      return;
    case 'shot':
      await shot(arg);
      return;
    case 'freeze':
      await page.evaluate(FREEZE);
      return;
    case 'steps': {
      const [name = 's', count, ms, every] = parts;
      for (let k = 0; k < Number(count); k += 1) {
        await on(ms);
        if (k % Number(every) === 0) await shot(`${name}${String(k).padStart(3, '0')}`);
      }
      return;
    }
    case 'film': {
      const [name = 'f', ms, most, marks = ''] = parts;
      const due = marks.split('/').map(Number);
      let k = 0;
      for (let i = 0; i < Number(most) && k < due.length; i += 1) {
        await on(ms);
        const { status, left } = JSON.parse(await now()) as Now;
        const metres = status === 'guiding' ? Number(left) : status === 'arrived' ? 0 : -1;
        if (metres > (due[k] ?? 0)) continue;
        await shot(`${name}${String(k)}`);
        while (k < due.length && metres <= (due[k] ?? 0)) k += 1;
      }
      return;
    }
    case 'run': {
      const [x, most] = parts.map(Number);
      for (let k = 0; k < (most ?? 0); k += 1) {
        const car = JSON.parse(String(await page.evaluate('window.__navStage.car()'))) as {
          readonly x: number;
        };
        if (car.x < (x ?? 0)) return;
        await on('66');
      }
      return;
    }
    default:
      throw new Error(`no such step: ${step}`);
  }
}

const browser = await launch();
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: Number(flag('dpr') ?? '1'),
    hasTouch: true,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    say('PAGE ERROR', error.message);
  });
  await page.addInitScript(seedScript('medium'));
  await page.goto(
    `${base}/nav.html?debug=1&walk=1&weather=bright&hour=${flag('hour') ?? '13.5'}&from=${stand}`,
    { timeout: 60_000 },
  );
  let stage = '';
  while (stage !== 'ready' && Date.now() - began < 60_000) {
    stage = String(
      await page.evaluate(
        "import('/src/perf/worldLoad.ts').then((m) => m.useWorldLoad.getState().stage)",
      ),
    );
    await page.waitForTimeout(300);
  }
  say('world', stage);
  await page.waitForTimeout(2000);
  for (const step of (flag('plan') ?? '').split(' ; ')) await play(page, step);
} finally {
  await browser.close();
}
