/**
 * Where the seconds go between the tap and the open door.
 *
 *   tools/dev/heavy.sh pnpm perf:door --keep /tmp/walk --only-build
 *   flock /tmp/roomate-render.lock pnpm perf:door --keep /tmp/walk
 *
 * Opens the flat with nothing cached on a phone's line (`--mbps`, 12) and puts
 * every moment until the door opens in one of four places: the page working,
 * the page idle with files on their way (the line is what is waited for), the
 * page idle while shaders are built, and the page idle with nothing on its
 * way at all, which is somebody waiting on purpose. It names the stages of
 * the loading card they fell in, what the work was, and the files that came
 * last. `--fetched code` or `--fetched code,raccoon/` first has the files whose
 * names hold one of those words fetched and kept, as a page he came from could
 * have done while he read it (`code` is every script and style). Build it `--as-shipped` for the seconds, and without for the names of
 * what the work was. Draws are not made: a phone's own drawing comes on top of this.
 * `--to <place id>` times another door: the flat is opened and left to settle
 * first, then he is sent there, with nothing of the place asked for ahead.
 * `--files` lists every file on its way in that time, the largest first; one that never came says Infinity.
 * `--work <n>` names so many of the things it worked on in each stage, 14 if not asked.
 * `--look <folder>` then draws after all, and keeps what he sees as the door opens and in the seconds after it.
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { flag, has, launch, seedScript } from './browser.ts';
import { spentBetween, type CpuProfile } from './frameProfile.ts';
import { COUNTER } from './glCounter.ts';
import { tripBuild } from './tripBuild.ts';

const SLICE_MS = 10;
const OPEN =
  "window.__trip?.load.getState().stage === 'ready' && !window.__trip.usePlace.getState().placing && !window.__trip.load.getState().veilUp && !window.__trip.load.getState().curtainUp";

/** Notes every change of the loading card's stage, from the moment there is one. */
const STAGES = `(() => {
  const seen = window.__stages = [];
  const look = () => {
    if (window.__trip === undefined) { setTimeout(look, 5); return; }
    window.__frameCost.dry = true;
    let last = '';
    const note = () => { const s = window.__trip.load.getState(); const name = s.stage === 'ready' && (s.veilUp || s.curtainUp) ? 'the door swings' : s.stage; if (name !== last) { last = name; seen.push([performance.now(), name]); } };
    note(); window.__trip.load.subscribe(note);
  };
  look();
})()`;

/** How long the flat is left alone before he sets off, so its own late files are not counted. */
const SETTLE_MS = 15_000;

/** When he is looked at after the door has opened, `--look`: seconds. */
const LOOKS = [0, 1, 2, 4, 8, 16];

const setOff = (place: string): string => `(() => {
  window.__stages.length = 0;
  const at = performance.now();
  const id = ${JSON.stringify(place)};
  window.__trip.usePlace.getState().placeAt(id, window.__trip.arrival(id));
  return at;
})()`;

/** The steps of getting a place ready (`perf/WorldWarmUp.tsx`), from the page's own marks. */
const STEPS =
  "performance.getEntriesByType('mark').filter((one) => one.name.startsWith('roomate:warm:')).map((one) => [one.startTime, one.name.slice(13)])";

interface File {
  readonly name: string;
  readonly from: number;
  to: number;
  bytes: number;
}

type Kind = 'work' | 'line' | 'shaders' | 'on purpose';
const KINDS: readonly Kind[] = ['work', 'line', 'shaders', 'on purpose'];
type Profiled = CpuProfile & { readonly startTime: number };

/** For each slice of the profile, how many of its milliseconds the page worked. */
function busySlices(profile: Profiled, zero: number, until: number): Float64Array {
  const idle = new Set(
    profile.nodes
      .filter(({ callFrame }) => ['(idle)', '(root)'].includes(callFrame.functionName))
      .map(({ id }) => id),
  );
  const busy = new Float64Array(Math.ceil(until / SLICE_MS));
  let at = (profile.startTime - zero) / 1000;
  profile.samples.forEach((id, i) => {
    const ms = (profile.timeDeltas[i] ?? 0) / 1000;
    at += ms;
    if (idle.has(id) || at < 0) return;
    /* A long sample is spread back over the slices it covers. */
    for (let left = ms, t = at; left > 0; left -= SLICE_MS, t -= SLICE_MS) {
      const slice = Math.floor(t / SLICE_MS);
      if (slice >= 0 && slice < busy.length)
        busy[slice] = (busy[slice] ?? 0) + Math.min(left, SLICE_MS);
    }
  });
  return busy;
}

async function main(): Promise<void> {
  const served = await tripBuild(flag('keep'), has('only-build'));
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    const fetched = flag('fetched')?.split(',');
    if (fetched !== undefined) {
      const before = await context.newPage();
      await before.addInitScript(seedScript('medium'));
      await before.route('**/*', (route) => {
        const { pathname } = new URL(route.request().url());
        const code = /\.(js|css)$|^\/$/.test(pathname);
        const wanted = fetched.some((word) => (word === 'code' ? code : pathname.includes(word)));
        void (wanted || pathname === '/' ? route.continue() : route.abort());
      });
      await before.goto(`${served.url}?hour=15#play`);
      await before.waitForTimeout(9_000);
      await before.close();
    }
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 60,
      downloadThroughput: (Number(flag('mbps') ?? '12') * 1e6) / 8,
      uploadThroughput: 5e5,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flag('throttle') ?? '1') });
    const files = new Map<string, File>();
    cdp.on('Network.requestWillBeSent', ({ requestId, request, timestamp }) => {
      if (!request.url.startsWith('http')) return;
      const name = request.url.split('?')[0]?.split('/').slice(3).join('/') ?? '';
      files.set(requestId, { name, from: timestamp * 1000, to: Infinity, bytes: 0 });
    });
    cdp.on('Network.loadingFinished', ({ requestId, timestamp, encodedDataLength }) => {
      const file = files.get(requestId);
      if (file === undefined) return;
      file.to = timestamp * 1000;
      file.bytes = encodedDataLength;
    });
    await page.addInitScript(COUNTER);
    await page.addInitScript(STAGES);
    await page.addInitScript(seedScript('medium'));
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
    await cdp.send('Performance.enable');
    await cdp.send('Profiler.start');
    await page.goto(`${served.url}?debug=1&hour=15#play`, { waitUntil: 'commit' });
    const open = (): Promise<unknown> =>
      page.waitForFunction(OPEN, undefined, { timeout: 120_000, polling: 20 });
    await open();
    const to = flag('to');
    let from = 0;
    if (to !== undefined) {
      await page.waitForTimeout(SETTLE_MS);
      from = await page.evaluate<number>(setOff(to));
      await page.waitForFunction("window.__trip.load.getState().stage !== 'ready'", undefined, {
        polling: 5,
      });
      await open();
    }
    const until = (await page.evaluate<number>('performance.now()')) - from;
    const sinceThen = (all: [number, string][]): [number, string][] =>
      all.filter(([at]) => at >= from).map(([at, name]) => [at - from, name]);
    const stages = sinceThen(await page.evaluate<[number, string][]>('window.__stages'));
    const steps = sinceThen(await page.evaluate<[number, string][]>(STEPS));
    const { profile } = (await cdp.send('Profiler.stop')) as unknown as { profile: Profiled };
    const { metrics } = await cdp.send('Performance.getMetrics');
    const opened = (metrics.find((one) => one.name === 'NavigationStart')?.value ?? 0) * 1e6;
    const zero = opened + from * 1000;

    const look = flag('look');
    if (look !== undefined) {
      mkdirSync(look, { recursive: true });
      await page.evaluate('window.__frameCost.dry = false');
      const began = Date.now();
      for (const seconds of LOOKS) {
        await page.waitForTimeout(Math.max(0, began + seconds * 1000 - Date.now()));
        await page.screenshot({ path: join(look, `after-${String(seconds)}.png`) });
      }
    }

    const busy = busySlices(profile, zero, until);
    const mine = [...files.values()]
      .map((one) => ({ ...one, from: one.from - zero / 1000, to: one.to - zero / 1000 }))
      .filter((one) => one.to > 0);
    const stageAt = (t: number): string =>
      stages.filter(([from]) => from <= t).at(-1)?.[1] ?? 'the page and its code';
    const table = new Map<string, Record<Kind, number>>();
    for (let i = 0; i < busy.length; i += 1) {
      const t = (i + 0.5) * SLICE_MS;
      const stage = stageAt(t);
      const row = table.get(stage) ?? { work: 0, line: 0, shaders: 0, 'on purpose': 0 };
      table.set(stage, row);
      const worked = Math.min(SLICE_MS, busy[i] ?? 0);
      const waited = mine.some(({ from, to }) => from <= t && to > t)
        ? 'line'
        : stage === 'shaders'
          ? 'shaders'
          : 'on purpose';
      row.work += worked;
      row[waited] += SLICE_MS - worked;
    }
    const s = (ms: number): string => (ms / 1000).toFixed(2).padStart(7);
    console.log(
      `the door stood open ${s(until).trim()} s after ${to === undefined ? 'the page was asked for' : `he set off for ${to}`}`,
    );
    console.log(`  ${'stage'.padEnd(24)}${KINDS.map((kind) => kind.padStart(11)).join('')}`);
    for (const [stage, row] of table)
      console.log(
        `  ${stage.padEnd(24)}${KINDS.map((kind) => s(row[kind]).padStart(11)).join('')}`,
      );
    console.log(`  steps: ${steps.map(([at, name]) => `${name} ${s(at).trim()}`).join(', ')}`);
    if (has('files'))
      for (const one of [...mine].sort((a, b) => b.bytes - a.bytes))
        console.log(
          `FILE ${s(one.from)} ${s(one.to)} ${(one.bytes / 1000).toFixed(0).padStart(5)} kB ${one.name}`,
        );
    const here = mine.filter(({ to }) => to < until);
    const bytes = here.reduce((sum, one) => sum + one.bytes, 0);
    console.log(
      `  ${String(here.length)} files, ${(bytes / 1e6).toFixed(2)} MB; the last to come:`,
    );
    for (const one of here.sort((a, b) => b.to - a.to).slice(0, 12))
      console.log(
        `    ${s(one.from)} to ${s(one.to)}  ${(one.bytes / 1000).toFixed(0).padStart(5)} kB  ${one.name.slice(0, 80)}`,
      );
    /* Files asked for together are one round trip: many rounds with little in each is a chain to shorten. */
    let round: File[] = [];
    const tell = (): void => {
      const [first] = round;
      if (first === undefined) return;
      const kb = round.reduce((sum, one) => sum + one.bytes, 0) / 1000;
      const last = Math.max(...round.map(({ to }) => to));
      const biggest = [...round].sort((x, y) => y.bytes - x.bytes).slice(0, 3);
      console.log(
        `    asked ${s(first.from)}, here ${s(last)}  ${String(round.length).padStart(3)} files ${kb.toFixed(0).padStart(5)} kB  ${biggest.map(({ name }) => name.split('/').at(-1)?.slice(0, 34)).join(', ')}`,
      );
    };
    console.log('  the files in the order they were asked for, a round at a time:');
    for (const one of [...here].sort((x, y) => x.from - y.from)) {
      if (one.from - (round[0]?.from ?? one.from) > 40) {
        tell();
        round = [];
      }
      round.push(one);
    }
    tell();
    const rows = Number(flag('work') ?? '14');
    for (const [i, [from, stage]] of [[0, 'the page and its code'] as const, ...stages].entries()) {
      const to = stages[i]?.[0] ?? until;
      console.log(`  ${stage}, ${s(from).trim()} to ${s(to).trim()} s, worked on:`);
      for (const { ms, where } of spentBetween(profile, zero + from * 1000, zero + to * 1000, rows))
        console.log(`    ${ms.toFixed(0).padStart(6)} ms  ${where}`);
    }
  } finally {
    await browser.close();
    await served.close();
  }
}

await main();
