/**
 * What a new player waits for: from "Play ROOMATE" to the door, through it to
 * the first picture of the breakfast, and through the scene to the flat.
 *
 *   npx tsx tools/perf/opening.ts --base-url http://localhost:4173 [--part start|end] [--runs 1] [--throttle 4]
 *
 * It plays a production build as a stranger on an upright phone with the
 * processor slowed, and prints for each stretch how long it was, what came
 * down the wire, and the longest single stall of the page's own thread. The
 * middle run of three is the one to quote. Software GL: nothing here is a
 * frame rate on a device.
 */

import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { flag, launch } from './browser.ts';

const base = flag('base-url') ?? 'http://localhost:4173';
const runs = Number(flag('runs') ?? '1');
const throttle = Number(flag('throttle') ?? '4');
const out = flag('out');
/** What the first half saved, for the second to open on. */
const LEFT_AT = flag('left-at') ?? join(tmpdir(), 'roomate-opening.json');
const PATIENCE_MS = 170_000;

/** The page's own notebook: its long tasks, and when each thing was first on screen. */
const NOTEBOOK = `
  window.__opening = { stalls: [], marks: [] };
  new PerformanceObserver((list) => {
    for (const one of list.getEntries()) window.__opening.stalls.push([one.startTime, one.duration]);
  }).observe({ type: 'longtask', buffered: true });
  const mark = (name) => {
    const { marks } = window.__opening;
    if (marks.at(-1)?.[1] !== name) marks.push([performance.now(), name]);
  };
  const seen = { door: '', scene: '', line: '', curtain: false };
  const look = () => {
    const q = (id) => document.querySelector('[data-testid="' + id + '"]');
    const door = q('game-reveal')?.dataset.phase ?? '';
    if (door !== seen.door) mark('door ' + (door || 'gone'));
    seen.door = door;
    const curtain = q('flat-curtain') !== null;
    if (curtain !== seen.curtain) mark(curtain ? 'curtain up' : 'curtain gone');
    seen.curtain = curtain;
    const scene = q('showcase-on')?.dataset.phase ?? '';
    if (scene !== seen.scene) mark('scene ' + (scene || 'over'));
    seen.scene = scene;
    const line = [...document.querySelectorAll('[data-testid="scene-line"]')]
      .map((one) => one.textContent).join(' ').trim();
    if (line !== seen.line && line !== '') mark('line ' + line);
    seen.line = line;
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
`;

interface Notes {
  readonly stalls: readonly (readonly [number, number])[];
  readonly marks: readonly (readonly [number, string])[];
}
interface Wire {
  readonly at: number;
  readonly bytes: number;
  readonly url: string;
}
interface Played {
  readonly stretches: readonly Stretch[];
  readonly notes: Notes;
  readonly wire: readonly Wire[];
}
interface Stretch {
  readonly name: string;
  readonly seconds: number;
  readonly kb: number;
  readonly files: number;
  readonly longestStallMs: number;
  readonly stalledMs: number;
}

const attached = (page: Page, css: string, state: 'attached' | 'detached' = 'attached') =>
  page.locator(css).first().waitFor({ state, timeout: PATIENCE_MS });

/** One half of the morning, so a run fits in a turn on a shared machine. */
type Part = 'start' | 'end';

const POINTS: Readonly<Record<Part, readonly (readonly [string, string])[]>> = {
  start: [
    ['play to the door', 'pressed'],
    ['door to the first picture', 'door holding'],
    ['the scene', 'first picture'],
    ['the question comes up', 'scene choosing'],
  ],
  end: [
    ['the answer to the end of the scene', 'scene ending'],
    ['back to the flat', 'scene handback'],
    ['the first seconds of playing', 'scene over'],
  ],
};

async function play(part: Part): Promise<Played> {
  const browser = await launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
    /* The second half opens where the first was left: on the question. */
    ...(part === 'end' ? { storageState: LEFT_AT } : {}),
  });
  const page = await context.newPage();
  await page.addInitScript(NOTEBOOK);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  const urls = new Map<string, string>();
  const wire: Wire[] = [];
  cdp.on('Network.requestWillBeSent', (one) => urls.set(one.requestId, one.request.url));
  cdp.on('Network.loadingFinished', (one) => {
    wire.push({
      at: one.timestamp * 1000,
      bytes: one.encodedDataLength,
      url: (urls.get(one.requestId) ?? '').replace(base, ''),
    });
  });
  await page.goto(part === 'start' ? base : `${base}/#play`);
  if (part === 'start') {
    await attached(page, '[data-testid="site-hero-play"]');
    await page.waitForTimeout(3_000);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  /* The network's clock and the page's are two: this is the difference. */
  const { timestamp } = await clockOf(cdp);
  const began = timestamp * 1000 - (await page.evaluate(() => performance.now()));
  const from = await page.evaluate(() => performance.now());
  if (part === 'start') await page.getByTestId('site-hero-play').click();
  const answer = page.getByTestId('comedy-answer-own-it');
  await answer.waitFor({ timeout: PATIENCE_MS });
  await page.waitForTimeout(2_000);
  if (part === 'start') {
    await page.waitForFunction(
      () => (localStorage.getItem('roomate.flat.v1') ?? '').includes('"asked"'),
      undefined,
      { timeout: 60_000 },
    );
    await context.storageState({ path: LEFT_AT });
  } else {
    await answer.click();
    await attached(page, '[data-testid="showcase-on"]', 'detached');
    await page.waitForTimeout(5_000);
  }
  const notes = await page.evaluate<Notes>('window.__opening');
  const end = await page.evaluate(() => performance.now());
  await browser.close();

  const when = (name: string): number =>
    notes.marks.find(([at, one]) => at >= from && one.startsWith(name))?.[0] ?? Number.NaN;
  const times: Readonly<Record<string, number>> = {
    pressed: from,
    'first picture': Math.max(when('scene intro'), when('door gone'), orZero(when('curtain gone'))),
  };
  const points = [
    ...POINTS[part].map(([name, mark]) => [name, times[mark] ?? when(mark)] as const),
    ['', end] as const,
  ];
  const stretches = points.slice(0, -1).map(([name, a], i) => {
    const b = points[i + 1]?.[1] ?? a;
    const stalls = notes.stalls.filter(([at, ms]) => at + ms > a && at < b).map(([, ms]) => ms);
    const files = wire.filter((one) => one.at - began >= a && one.at - began < b);
    return {
      name,
      seconds: round((b - a) / 1000),
      kb: Math.round(files.reduce((sum, one) => sum + one.bytes, 0) / 1024),
      files: files.length,
      longestStallMs: Math.round(Math.max(0, ...stalls)),
      stalledMs: Math.round(stalls.reduce((sum, ms) => sum + ms, 0)),
    };
  });
  return {
    stretches,
    notes,
    wire: wire.map((one) => ({ ...one, at: one.at - began })).filter((one) => one.at >= from),
  };
}

const orZero = (value: number): number => (Number.isNaN(value) ? 0 : value);
const round = (value: number): number => Math.round(value * 10) / 10;

/** The network's own clock, now. */
async function clockOf(
  cdp: Awaited<ReturnType<ReturnType<Page['context']>['newCDPSession']>>,
): Promise<{ timestamp: number }> {
  await cdp.send('Performance.enable');
  const { metrics } = await cdp.send('Performance.getMetrics');
  return { timestamp: metrics.find((one) => one.name === 'Timestamp')?.value ?? 0 };
}

const part: Part = flag('part') === 'end' ? 'end' : 'start';
const played: Played[] = [];
for (let run = 0; run < runs; run += 1) {
  const one = await play(part);
  played.push(one);
  console.log(`${part}, run ${String(run + 1)}`);
  console.table(one.stretches);
  /* Each stall by what was going on: the last thing to change on the screen before it. */
  for (const [at, ms] of one.notes.stalls.filter(([, long]) => long > 200)) {
    const last = one.notes.marks.filter(([t]) => t <= at).at(-1)?.[1] ?? 'the page';
    console.log(`${String(Math.round(ms))} ms, ${String(round(at / 1000))} s, after: ${last}`);
  }
}
if (out !== undefined) writeFileSync(out, JSON.stringify(played, null, 1));
