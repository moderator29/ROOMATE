/**
 * Market Row, photographed by day and by night, at the five sizes from
 * CLAUDE.md §3.
 *
 * The founder's note of 8 December asked for a night view by name, and
 * `docs/refs/city/README.md` sets the four things it has to answer:
 * density, lighting, signage and life. None of those can be argued from a
 * draw-call count, so this walks the game — not the harness — out onto the
 * pavement and takes the picture, twice over, at two vantages each.
 *
 * Two developer parameters do the work that a player's thumb would:
 * `?at=` stands at a shop counter on the Row, which `venue-shots.spec.ts`
 * already relies on, and `?debug=1&hour=` holds the street's clock still so
 * the same street can be shot at eleven and at half past nine without
 * waiting out a sim day. Both are dev-only. Nothing else is staged: the
 * crowd is the crowd, the traffic is the traffic, the shop signs light
 * because the hour says so.
 *
 * No frame rate is claimed. This machine renders in software and has no
 * GPU, so what is measured is draw calls and triangles, and the budget is
 * forty calls (`docs/FEEL.md` §6).
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo, where } from './helpers/walk';

const OUT = 'docs/screens/street';

/** `docs/FEEL.md` §6. The living layer is 4 to 6 of them. */
const DRAW_CALL_BUDGET = 40;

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
 * Two vantages, because one misled this project for a whole day.
 *
 * `corner-shop` is a kiosk with the carriageway and a crossing behind it;
 * `market-stalls` is the hall at the other end of the Row, looking back
 * along the frontages. Both stand out of doors — the grocer does not, it
 * has an interior and `?at=` takes you inside it.
 *
 * Each carries the way out to the road, because the shops face different
 * ways and one vector walked the raccoon into the back of a building.
 */
const VANTAGES = [
  { venue: 'corner-shop', out: { x: 1, z: -1 } },
  { venue: 'market-stalls', out: { x: 1, z: 1 } },
] as const;

/** Late morning, and an hour after the lamps have come up. */
const HOURS = [
  { name: 'day', hour: 11 },
  { name: 'night', hour: 21.5 },
] as const;

/**
 * How far to step off the counter before the shutter.
 *
 * `?at=` puts the raccoon's nose against a shop front, and the camera sits
 * behind him — so the picture is a wall. A few paces out into the road and
 * the pavement, the crossing, the traffic and whoever is about are all in
 * shot, which is what the street has to be judged on.
 */
const STEP_OUT = 7;

interface Cost {
  readonly drawCalls: number;
  readonly triangles: number;
}

async function costOf(page: Page): Promise<Cost> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return { drawCalls: stats?.drawCalls ?? 0, triangles: stats?.triangles ?? 0 };
  });
}

test('Market Row, by day and by night', async ({ page }, info) => {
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

  const costs: Record<string, Cost> = {};

  for (const when of HOURS) {
    for (const vantage of VANTAGES) {
      await page.goto(`/?at=${vantage.venue}&debug=1&hour=${when.hour}#play`);
      await page.waitForSelector('canvas', { timeout: 120_000 });
      /* Checked before the shutter: a picture that says it is the street
         while showing a bedroom is `docs/FEEL.md` §10 in our own proof. */
      await expect
        .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
          timeout: 60_000,
        })
        .toBe('mainland/riverside/market-row');
      /* Off the shop front and out towards the road. */
      await page.waitForTimeout(1500);
      const at = await where(page);
      await walkTo(
        page,
        { x: at.x + vantage.out.x * STEP_OUT, z: at.z + vantage.out.z * STEP_OUT },
        1.5,
        24,
      );
      /* Checked again: a walk that wandered through a door would make this
         a picture of somewhere else wearing the street's file name. */
      expect(await page.getAttribute('[data-testid=play-screen]', 'data-place')).toBe(
        'mainland/riverside/market-row',
      );
      /* The crowd streams in and the district settles its instance buffers. */
      await page.waitForTimeout(5000);

      const name = `${when.name}-${vantage.venue}-${size}`;
      await page.screenshot({ path: `${OUT}/${name}.png` });
      costs[`${when.name}-${vantage.venue}`] = await costOf(page);
    }
  }

  await writeFile(`${OUT}/cost-${size}.json`, `${JSON.stringify({ size, ...costs }, null, 2)}\n`);

  for (const [what, cost] of Object.entries(costs)) {
    expect(cost.drawCalls, `draw calls, ${what}, ${size}`).toBeLessThanOrEqual(DRAW_CALL_BUDGET);
    expect(cost.drawCalls, `something was drawn, ${what}, ${size}`).toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});
