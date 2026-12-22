/**
 * What a player calls lag: the moments the page stops answering while they
 * play, one ordinary thing after another.
 *
 *   tools/dev/heavy.sh pnpm perf:stalls --keep /tmp/stalls --only-build
 *   flock -w 7000 /tmp/roomate-render.lock pnpm perf:stalls --keep /tmp/stalls --place flat
 *
 * It opens the game on an upright phone with the processor slowed four times
 * (`--throttle`), goes to a place through its door, and there stands, turns
 * the view, walks, opens the phone and the map, and starts an action. For
 * each it prints the longest stretch of work nothing could interrupt, how
 * much of that work there was past 50 ms in all, and which functions the
 * longest one went to. Draws are counted and not made, so what is measured is
 * the game's own script and not this machine's drawing.
 *
 * No frame rate and no phone's time: compare one build with another on the
 * same machine, two runs of each. Places: `flat`, `row`, `shop`,
 * `coast`. `--json <file>` keeps it, `--top <n>` prints more functions.
 */

import { writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { flag, has, launch, seedScript } from './browser.ts';
import { spentBetween, type CpuProfile } from './frameProfile.ts';
import { COUNTER } from './glCounter.ts';
import { tripBuild } from './tripBuild.ts';

const ROW = 'mainland/riverside/market-row';
const PLACES: Readonly<Record<string, { readonly id: string; readonly at: string } | null>> = {
  flat: null,
  row: { id: ROW, at: '{ x: -21.3, z: 18, facing: -Math.PI / 2 }' },
  shop: { id: `${ROW}/block-d/green-crate`, at: '{ x: 6, z: 8.4, facing: Math.PI }' },
  coast: { id: 'mainland/saltmere', at: 'undefined' },
};

const WATCH = `(() => {
  const seen = window.__tasks = [];
  new PerformanceObserver((list) => { for (const e of list.getEntries()) seen.push([e.startTime, e.duration]); })
    .observe({ entryTypes: ['longtask'] });
})()`;

interface Task {
  readonly at: number;
  readonly ms: number;
}

interface Step {
  readonly name: string;
  /** The longest task, the three after it, and the time past 50 ms of all of them. */
  readonly longest: number;
  readonly next: readonly number[];
  readonly blocked: number;
  readonly frames: number;
  readonly in: readonly { readonly where: string; readonly ms: number }[];
}

type Profiled = CpuProfile & { readonly startTime: number };

const READY =
  "window.__trip?.load.getState().stage === 'ready' && !window.__trip.usePlace.getState().placing";

/** Presses the first of these that is on screen, the way a tap reaches it. */
async function press(page: Page, ids: readonly string[]): Promise<boolean> {
  return page.evaluate<boolean>(
    `(() => { for (const id of ${JSON.stringify(ids)}) {
      const key = [...document.querySelectorAll(id)].find((one) => one.offsetParent !== null && !one.disabled);
      if (key) { key.click(); return true; }
    } return false; })()`,
  );
}

async function main(): Promise<void> {
  const served = await tripBuild(flag('keep'), has('only-build'));
  const name = flag('place') ?? 'flat';
  const place = PLACES[name];
  if (place === undefined) throw new Error(`No place called ${name}.`);
  const browser = await launch();
  const steps: Step[] = [];
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => {
      console.log(`  ERROR ${error.message}`);
    });
    await page.addInitScript(COUNTER);
    await page.addInitScript(WATCH);
    await page.addInitScript(seedScript('medium'));
    await page.goto(`${served.url}?debug=1&hour=14#play`);
    await page.waitForFunction('window.__trip !== undefined', undefined, { timeout: 60_000 });
    await page.evaluate('window.__frameCost.dry = true');
    const cdp = await context.newCDPSession(page);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
    await cdp.send('Performance.enable');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const zero = (metrics.find((one) => one.name === 'NavigationStart')?.value ?? 0) * 1e6;
    const slow = (rate: number) => cdp.send('Emulation.setCPUThrottlingRate', { rate });

    const step = async (label: string, act: () => Promise<unknown>): Promise<void> => {
      await page.evaluate('window.__tasks.length = 0');
      const drew = await page.evaluate<number>('window.__frameCost.drew');
      await cdp.send('Profiler.start');
      const did = await act();
      const { profile } = (await cdp.send('Profiler.stop')) as unknown as { profile: Profiled };
      const frames = (await page.evaluate<number>('window.__frameCost.drew')) - drew;
      const tasks = (await page.evaluate<[number, number][]>('window.__tasks'))
        .map(([at, ms]): Task => ({ at, ms }))
        .sort((a, b) => b.ms - a.ms);
      const worst = tasks[0];
      const from = zero + (worst?.at ?? 0) * 1000;
      const one: Step = {
        name: did === false ? `${label} (not found)` : label,
        longest: Math.round(worst?.ms ?? 0),
        next: tasks.slice(1, 4).map((task) => Math.round(task.ms)),
        blocked: Math.round(tasks.reduce((sum, task) => sum + task.ms - 50, 0)),
        frames,
        in:
          worst === undefined
            ? []
            : spentBetween(profile, from, from + worst.ms * 1000, Number(flag('top') ?? '16')),
      };
      steps.push(one);
      console.log(
        `${name}: ${one.name.padEnd(22)} longest ${String(one.longest).padStart(5)} ms, then ${one.next.join(', ')}; ${one.blocked} ms blocked, ${frames} frames`,
      );
      for (const row of one.in) console.log(`     ${row.ms.toFixed(0).padStart(5)}  ${row.where}`);
    };

    await page.waitForFunction(READY, undefined, { timeout: 90_000 });
    if (place !== null) {
      await page.waitForTimeout(2500);
      await page.evaluate(
        `window.__trip.usePlace.getState().placeAt(${JSON.stringify(place.id)}, ${place.at} ?? window.__trip.arrival(${JSON.stringify(place.id)}))`,
      );
      await page.waitForTimeout(500);
      await page.waitForFunction(READY, undefined, { timeout: 90_000 });
    }
    await slow(Number(flag('throttle') ?? '4'));
    await step('the door opens', () => page.waitForTimeout(6000));
    await step('stand', () => page.waitForTimeout(3000));
    await step('turn', async () => {
      await page.mouse.move(300, 420);
      await page.mouse.down();
      for (let i = 0; i < 24; i += 1) {
        await page.mouse.move(300 - i * 9, 420);
        await page.waitForTimeout(60);
      }
      await page.mouse.up();
    });
    await step('walk', async () => {
      for (const key of ['KeyS', 'KeyW', 'KeyA', 'KeyD']) {
        await page.keyboard.down(key);
        await page.waitForTimeout(900);
        await page.keyboard.up(key);
      }
    });
    await step('open the phone', async () => {
      const did = await press(page, ['[data-testid=phone-key]']);
      await page.waitForTimeout(2000);
      return did;
    });
    await step('close the phone', async () => {
      const did = await press(page, ['[data-testid=phone-close]']);
      await page.waitForTimeout(1200);
      return did;
    });
    await step('open the map', async () => {
      const did = await press(page, ['[data-testid=mini-map]']);
      await page.waitForTimeout(2500);
      return did;
    });
    await step('close the map', async () => {
      const did = await press(page, ['[data-testid=map-back]']);
      await page.waitForTimeout(1200);
      return did;
    });
    await step('start an action', async () => {
      const did = await press(page, ['[data-testid=radial-centre]', '[data-testid=action-prompt]']);
      await page.waitForTimeout(700);
      await press(page, ['[data-testid^=radial-]:not([data-testid=radial-centre])']);
      await page.waitForTimeout(2500);
      return did;
    });
    const still = flag('still');
    if (still !== undefined) {
      await slow(1);
      await page.evaluate('window.__frameCost.dry = false');
      await page.waitForTimeout(3000);
      await page.screenshot({ path: still, timeout: 60_000 });
    }
    if (has('ids'))
      console.log(
        await page.evaluate<string>(
          "[...document.querySelectorAll('[data-testid]')].map((one) => one.dataset.testid).join(' ')",
        ),
      );
  } finally {
    await browser.close();
    await served.close();
  }
  const json = flag('json');
  if (json !== undefined) writeFileSync(json, `${JSON.stringify(steps, null, 2)}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
