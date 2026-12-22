/**
 * Draws moments of The World's shots, for looking at:
 *
 *   flock -w 1500 /tmp/roomate-render.lock timeout 170 npx tsx tools/film4/stage.ts \
 *     --shots row,lake [--at 0,0.5,1] [--size 960x540] [--url http://127.0.0.1:21234] [--out <dir>]
 *
 * Shots that share a page and a query share one load of it, and pages follow
 * one another while the turn lasts; what did not fit is named. Before each
 * picture the last second is played small, so legs, arms and
 * faces are where the film will have them. The final takes are drawn by
 * `tools/film/`. Software GL: nothing here says anything about a frame rate.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import type { StillSpec } from '../../apps/client/src/stills/stillStage.ts';
import { flag, launch, seedScript } from '../perf/browser.ts';
import { worktreePort } from '../dev/worktree.ts';
import { takeClock } from './pageClock.ts';
import type { ActedShot } from './shot.ts';
import { ACTED } from './shots/index.ts';

type Stage = typeof globalThis & {
  __filmStep?: (ms?: number) => void;
  roomateStill?: {
    set: (spec: StillSpec) => void;
    world: () => string;
    tally: () => { readonly programs: number; readonly cast: number };
    find: () => unknown;
    parts: () => string[];
    floor: (x: number, y: number, z: number) => number | null;
  };
};

const FPS = 24;
const SMALL = { width: 320, height: 180 } as const;
const LEAD_S = 1;
/** Seconds into a turn after which no further page is opened: a load and its pictures take about one minute. */
const LAST_LOAD_S = 95;

const set = (page: Page, spec: StillSpec): Promise<void> =>
  page.evaluate((s) => (globalThis as Stage).roomateStill?.set(s), spec);
const step = (page: Page, ms = 1000 / FPS): Promise<void> =>
  page.evaluate((m) => (globalThis as Stage).__filmStep?.(m), ms);

async function load(page: Page, url: string, first: ActedShot, since: () => number): Promise<void> {
  let flying = 0;
  page.on('request', () => (flying += 1));
  page.on('requestfinished', () => (flying -= 1));
  page.on('requestfailed', () => (flying -= 1));
  await page.goto(`${url}/${first.page}?film=still&${first.query}`);
  const spec = first.at(0);
  const game = first.page.startsWith('index.html');
  let quiet = 0;
  let staged = false;
  let was = -1;
  let same = 0;
  for (let frames = 0; frames < 24 || quiet < (game ? 2 : 10); frames += 1) {
    if (since() > 90)
      throw new Error(`never loaded: ${String(flying)} in flight, staged ${String(staged)}`);
    try {
      await step(page, 1000 / 60);
      if (!staged) {
        staged = await page.evaluate(() => (globalThis as Stage).roomateStill !== undefined);
        if (staged) await set(page, spec);
      }
      const [world, cast] = await page.evaluate(() => {
        const still = (globalThis as Stage).roomateStill;
        return [still?.world() ?? 'code', still?.tally().cast ?? 0] as const;
      });
      same = flying === was ? same + 1 : 0;
      was = flying;
      const waits = game ? world !== 'ready' : flying > 0 && same < 30;
      quiet = waits || !staged || cast < (spec.cast?.length ?? 0) ? 0 : quiet + 1;
    } catch (error) {
      if (!String(error).includes('Execution context')) throw error;
      staged = false;
      flying = 0;
      await page.waitForLoadState('domcontentloaded');
    }
    await page.waitForTimeout(50);
  }
}

async function main(): Promise<void> {
  const ids = (flag('shots') ?? '').split(',');
  const shots = ids.map((id) => {
    const shot = ACTED.find((s) => s.id === id);
    if (shot === undefined) throw new Error(`no shot ${id}`);
    return shot;
  });
  const groups = new Map<string, ActedShot[]>();
  for (const shot of shots) {
    const key = `${shot.page}?${shot.query}`;
    groups.set(key, [...(groups.get(key) ?? []), shot]);
  }
  const marks = (flag('at') ?? '0,0.5,1').split(',').map(Number);
  const [width = 960, height = 540] = (flag('size') ?? '960x540').split('x').map(Number);
  const url = flag('url') ?? `http://127.0.0.1:${String(worktreePort())}`;
  const out = resolve(flag('out') ?? '/tmp/claude-0/s/831840337654/scratchpad/film-world/stills');
  mkdirSync(out, { recursive: true });
  const began = Date.now();
  const since = (): number => (Date.now() - began) / 1000;
  const browser = await launch();
  /** One page of the game: loaded, and every moment asked of it drawn. */
  const visit = async (first: ActedShot, group: readonly ActedShot[]): Promise<void> => {
    const context = await browser.newContext({ viewport: SMALL, deviceScaleFactor: 1 });
    await context.addInitScript({ content: `var __name = (f) => f; (${takeClock.toString()})();` });
    await context.addInitScript({ content: seedScript('high') });
    await context.addInitScript({
      content: `document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = 'body *:not(:has(canvas)):not(canvas) { visibility: hidden !important; }';
        document.head.appendChild(style);
      });`,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(160_000);
    const problems = new Set<string>();
    page.on('pageerror', (e) => problems.add(e.message.slice(0, 200)));
    page.on('console', (m) => {
      if (m.type() === 'error') problems.add(m.text().slice(0, 200));
    });
    try {
      const from = since();
      await load(page, url, first, () => since() - from);
      console.log(`loaded ${since().toFixed(0)}s`);
      if (process.argv.includes('--find'))
        console.log(
          JSON.stringify(
            await page.evaluate(() => {
              const still = (globalThis as Stage).roomateStill;
              return [still?.parts(), still?.find()];
            }),
          ).slice(0, 3000),
        );
      for (const floor of (flag('floors') ?? '').split(';').filter((f) => f !== '')) {
        const [x = 0, y = 0, z = 0] = floor.split(',').map(Number);
        const under = await page.evaluate((p) => (globalThis as Stage).roomateStill?.floor(...p), [
          x,
          y,
          z,
        ] as [number, number, number]);
        console.log(`floor ${floor}: ${String(under)}`);
      }
      for (const shot of group)
        for (const mark of marks) {
          const end = Math.round(shot.seconds * mark * FPS);
          const from = Math.max(0, end - Math.round(LEAD_S * FPS));
          await page.setViewportSize(SMALL);
          for (let f = from; f < end; f += 1) {
            await set(page, shot.at(f / FPS));
            await step(page);
          }
          await set(page, shot.at(end / FPS));
          if (end === 0) for (let i = 0; i < 12; i += 1) await step(page);
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(250);
          const shutter = Date.now();
          const data = await page.evaluate(() => {
            const stage = globalThis as Stage;
            stage.__filmStep?.(1);
            stage.__filmStep?.(1);
            return document.querySelector('canvas')?.toDataURL('image/jpeg', 0.92) ?? '';
          });
          const name = `${shot.id}-${String(Math.round(mark * 100)).padStart(3, '0')}.jpg`;
          writeFileSync(join(out, name), Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
          console.log(
            `${name} ${since().toFixed(0)}s, last two frames ${String(Date.now() - shutter)} ms`,
          );
        }
    } finally {
      for (const p of [...problems].slice(0, 6)) console.log('page:', p);
      await context.close();
    }
  };
  try {
    for (const group of groups.values()) {
      const first = group[0];
      if (first === undefined) continue;
      if (since() > LAST_LOAD_S) console.log(`no time for ${group.map((s) => s.id).join()}`);
      else
        await visit(first, group).catch((error: unknown) => {
          console.log(`${first.id}: ${String(error).slice(0, 300)}`);
        });
    }
  } finally {
    await browser.close();
  }
}

await main();
