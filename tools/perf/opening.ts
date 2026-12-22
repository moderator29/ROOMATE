/**
 * What a new player waits for: from "Play ROOMATE" to the door, through it to
 * the first picture of the breakfast, and through the scene to the flat.
 *
 *   npx tsx tools/perf/opening.ts --base-url http://localhost:4173 [--runs 3] [--throttle 4]
 *
 * It plays a production build as a stranger on an upright phone with the
 * processor slowed, and prints for each stretch how long it was, what came
 * down the wire, and the longest single stall of the page's own thread. The
 * middle run of three is the one to quote. Software GL: nothing here is a
 * frame rate on a device.
 */

import { writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { flag, launch } from './browser.ts';

const base = flag('base-url') ?? 'http://localhost:4173';
const runs = Number(flag('runs') ?? '3');
const throttle = Number(flag('throttle') ?? '4');
const out = flag('out');
const shots = flag('shots');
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

async function play(): Promise<{ stretches: Stretch[]; notes: Notes; wire: Wire[] }> {
  const browser = await launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.addInitScript(NOTEBOOK);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  const urls = new Map<string, string>();
  const wire: Wire[] = [];
  let began = 0;
  cdp.on('Network.requestWillBeSent', (one) => urls.set(one.requestId, one.request.url));
  cdp.on('Network.loadingFinished', (one) => {
    wire.push({
      at: one.timestamp * 1000 - began,
      bytes: one.encodedDataLength,
      url: (urls.get(one.requestId) ?? '').replace(base, ''),
    });
  });
  await page.goto(base);
  await attached(page, '[data-testid="site-hero-play"]');
  await page.waitForTimeout(3_000);
  /* The network's clock and the page's are two: this is the difference. */
  const { timestamp } = await clockOf(cdp);
  began = timestamp * 1000 - (await page.evaluate(() => performance.now()));
  for (const [i, one] of wire.entries()) wire[i] = { ...one, at: one.at - began };
  const from = await page.evaluate(() => performance.now());
  /* What a stuck run was looking at. */
  const watching = setInterval(() => {
    void page
      .evaluate<Notes>('window.__opening')
      .then(({ marks }) => {
        console.log(marks.at(-1));
      })
      .catch(() => undefined);
  }, 15_000);
  await page.getByTestId('site-hero-play').click();
  await attached(page, '[data-testid="showcase-on"][data-phase="choosing"]');
  const answer = page.getByTestId('comedy-answer-own-it');
  await answer.waitFor({ timeout: PATIENCE_MS });
  await page.waitForTimeout(1_500);
  await answer.click();
  await attached(page, '[data-testid="showcase-on"]', 'detached');
  await page.waitForTimeout(4_000);
  const notes = await page.evaluate<Notes>('window.__opening');
  if (shots !== undefined) await page.screenshot({ path: `${shots}/end.png` });
  clearInterval(watching);
  await browser.close();

  const when = (name: string): number =>
    notes.marks.find(([at, one]) => at >= from && one.startsWith(name))?.[0] ?? Number.NaN;
  const firstPicture = Math.max(
    when('scene intro'),
    when('door revealing'),
    orZero(when('curtain gone')),
  );
  const points: readonly (readonly [string, number])[] = [
    ['play to the door', from],
    ['door to the first picture', when('door holding')],
    ['the scene', firstPicture],
    ['the question and its answer', when('scene choosing')],
    ['the ending', when('scene ending')],
    ['back to the flat', when('scene handback')],
    ['end', (notes.marks.at(-1)?.[0] ?? 0) + 4_000],
  ];
  const stretches = points.slice(0, -1).map(([name, a], i) => {
    const b = points[i + 1]?.[1] ?? a;
    const stalls = notes.stalls.filter(([at, ms]) => at + ms > a && at < b).map(([, ms]) => ms);
    const files = wire.filter((one) => one.at >= a && one.at < b);
    return {
      name,
      seconds: round((b - a) / 1000),
      kb: Math.round(files.reduce((sum, one) => sum + one.bytes, 0) / 1024),
      files: files.length,
      longestStallMs: Math.round(Math.max(0, ...stalls)),
      stalledMs: Math.round(stalls.reduce((sum, ms) => sum + ms, 0)),
    };
  });
  return { stretches, notes, wire: wire.filter((one) => one.at >= from) };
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

const played = [];
for (let run = 0; run < runs; run += 1) {
  const one = await play();
  played.push(one);
  console.log(`run ${String(run + 1)}`);
  console.table(one.stretches);
}
if (out !== undefined) writeFileSync(out, JSON.stringify(played, null, 1));
