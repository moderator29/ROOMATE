/**
 * The crowd, photographed at the two hours lane S changed.
 *
 * Three in the morning used to be empty by construction — every citizen
 * role was at a `home` stop from half past midnight until half past six —
 * and one in the afternoon used to be a street of raccoons, because
 * `CROWD_KINDS` had one row. Neither of those can be argued from a test, so
 * this walks the game out of the market hall at both hours and takes the
 * picture, and records what the frame cost.
 *
 * No frame rate is claimed: this machine renders in software and has no
 * GPU. What is measured is draw calls and triangles, and the budget is
 * forty calls (`docs/FEEL.md` §6) — the townsfolk's round head is the
 * crowd's second head mesh and the first call it has ever added.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { drawCallBudget } from './helpers/budget';
import { walkTo, where } from './helpers/walk';

const OUT = 'docs/screens/laneS';
const ROW = 'mainland/riverside/market-row';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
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

/**
 * The hours the night roles, the townsfolk and the work garment changed.
 *
 * Nine in the morning is the garment's hour: the hall and the stalls are
 * open, their keepers are behind their counters, and the traders whose
 * market stop is their job are on it. Three in the morning is still worth
 * shooting because it is the hour that used to be empty by construction,
 * and it is now also the hour the whole garment layer costs nothing —
 * nobody out at three is on duty but the one trader doing the day's first
 * trade.
 */
const HOURS = [
  { name: 'small-hours', hour: 3 },
  { name: 'morning-trade', hour: 9 },
  { name: 'afternoon', hour: 13 },
] as const;

/**
 * Paces off the hall's counters, out towards the road.
 *
 * The market hall is the vantage, not the corner shop: its door and its four
 * stalls are five of the nine counters the crowd can queue at, so if people
 * are standing at counters anywhere in the Row they are standing here.
 */
const STEP_OUT = 7;

async function costOf(page: Page): Promise<{ drawCalls: number; triangles: number }> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return { drawCalls: stats?.drawCalls ?? 0, triangles: stats?.triangles ?? 0 };
  });
}

test('the crowd at three in the morning and one in the afternoon', async ({ page }, info) => {
  test.setTimeout(600_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );

  const costs: Record<string, { drawCalls: number; triangles: number }> = {};

  /* The game itself, walked out of the corner shop and onto the pavement. */
  for (const when of HOURS) {
    await page.goto(`/?at=market-stalls&debug=1&hour=${when.hour}#play`);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await expect
      .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
        timeout: 60_000,
      })
      .toBe(ROW);
    await page.waitForTimeout(1500);
    const at = await where(page);
    await walkTo(page, { x: at.x + STEP_OUT, z: at.z + STEP_OUT }, 1.5, 24);
    expect(await page.getAttribute('[data-testid=play-screen]', 'data-place')).toBe(ROW);
    /* The crowd streams in and the district settles its instance buffers. */
    await page.waitForTimeout(5000);

    await page.screenshot({ path: `${OUT}/${when.name}-${size}.png` });
    costs[when.name] = await costOf(page);
  }

  await writeFile(`${OUT}/cost-${size}.json`, `${JSON.stringify({ size, ...costs }, null, 2)}\n`);

  for (const [what, cost] of Object.entries(costs)) {
    expect(cost.drawCalls, `draw calls, ${what}, ${size}`).toBeLessThanOrEqual(
      await drawCallBudget(page),
    );
    expect(cost.drawCalls, `something was drawn, ${what}, ${size}`).toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});
