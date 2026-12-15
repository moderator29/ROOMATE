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
 * GPU, so what is measured is draw calls and triangles, against the budget
 * of the graphics tier the frame was drawn at (`content/perf/budgets.ts`).
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { MARKET_ROW, SCENE_BUDGETS } from '../../packages/content/dist/index.js';
import { generateDistrict } from '../../packages/world/dist/index.js';
import { walkTo, where, type Where } from './helpers/walk';

const OUT = 'docs/screens/street';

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
 */
const VANTAGES = ['corner-shop', 'market-stalls'] as const;

/**
 * Where the road is, from the district's own data.
 *
 * A fixed vector per shop was guesswork and it was wrong twice over: the
 * shops face different ways, so one walk went into the back of a building
 * and the other stopped on the pavement it started on — and a frame shot
 * from a pavement is a frame of the building behind it, which is half of
 * why the founder said there was no road in the picture.
 *
 * The generator knows where every carriageway is. The walk asks it, and
 * goes and stands in the nearest one. Imported from the built package by
 * path because a Playwright spec is compiled on its own and does not
 * resolve the workspace's names.
 */
const LAYOUT = generateDistrict(MARKET_ROW);

/**
 * How far past the centre line to aim, in metres.
 *
 * Not short of it: in it. A raccoon standing on the crown of the road has
 * both kerbs, the paint and the buildings beyond in frame, and the traffic
 * holds for him while he is there — which is the street answering him, and
 * the thing a frame of the pavement could never show.
 */
const LANE_PAST = 1.5;

function roadSpotNear(at: Where): Where {
  let best: Where = at;
  let bestGap = Number.POSITIVE_INFINITY;
  for (const street of LAYOUT.streets) {
    const alongX = street.axis === 'x';
    const from = alongX ? street.from.x : street.from.z;
    const to = alongX ? street.to.x : street.to.z;
    const here = alongX ? at.x : at.z;
    const along = Math.min(Math.max(here, Math.min(from, to)), Math.max(from, to));
    const centre = alongX ? street.from.z : street.from.x;
    const spot: Where = alongX ? { x: along, z: centre } : { x: centre, z: along };
    const gap = Math.hypot(spot.x - at.x, spot.z - at.z);
    if (gap >= bestGap) continue;
    bestGap = gap;
    /* Towards the middle of the road, stopping a lane short of the line. */
    const step = Math.max(0.001, gap);
    best = {
      x: at.x + ((spot.x - at.x) / step) * (gap + LANE_PAST),
      z: at.z + ((spot.z - at.z) / step) * (gap + LANE_PAST),
    };
  }
  return best;
}

/** How far he has to get off the shop front for the frame to be a street. */
const WENT = 2;

/** Late morning, and an hour after the lamps have come up. */
const HOURS = [
  { name: 'day', hour: 11 },
  { name: 'night', hour: 21.5 },
] as const;

interface Cost {
  readonly tier: string;
  readonly drawCalls: number;
  readonly triangles: number;
}

async function costOf(page: Page): Promise<Cost> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number | string> | undefined;
    const count = (key: string): number => {
      const value = stats?.[key];
      return typeof value === 'number' ? value : 0;
    };
    const tier = stats?.['tier'];
    return {
      tier: typeof tier === 'string' ? tier : 'low',
      drawCalls: count('drawCalls'),
      triangles: count('triangles'),
    };
  });
}

/** The budget for the tier the frame was drawn at: `content/perf/budgets.ts`. */
function budgetOf(cost: Cost): number {
  const tier = cost.tier === 'mid' || cost.tier === 'high' ? cost.tier : 'low';
  return SCENE_BUDGETS[tier].outdoor.drawCalls;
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
      await page.goto(`/?at=${vantage}&debug=1&hour=${when.hour}#play`);
      await page.waitForSelector('canvas', { timeout: 120_000 });
      /* Checked before the shutter: a picture that says it is the street
         while showing a bedroom is `docs/FEEL.md` §10 in our own proof. */
      await expect
        .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
          timeout: 60_000,
        })
        .toBe('mainland/riverside/market-row');
      /* Off the shop front and out into the nearest carriageway. */
      await page.waitForTimeout(1500);
      const start = await where(page);
      await walkTo(page, roadSpotNear(start), 1.6, 40);
      const reached = await where(page);
      expect(
        Math.hypot(reached.x - start.x, reached.z - start.z),
        `walked off the shop front, ${vantage}`,
      ).toBeGreaterThanOrEqual(WENT);
      /* Checked again: a walk that wandered through a door would make this
         a picture of somewhere else wearing the street's file name. */
      expect(await page.getAttribute('[data-testid=play-screen]', 'data-place')).toBe(
        'mainland/riverside/market-row',
      );
      /* The crowd streams in and the district settles its instance buffers. */
      await page.waitForTimeout(5000);

      const name = `${when.name}-${vantage}-${size}`;
      /* CSS pixels at quality 72: a phone frame is 844 wide, not 1,688. */
      await page.screenshot({
        path: `${OUT}/${name}.jpg`,
        type: 'jpeg',
        quality: 72,
        scale: 'css',
      });
      costs[`${when.name}-${vantage}`] = await costOf(page);
    }
  }

  await writeFile(`${OUT}/cost-${size}.json`, `${JSON.stringify({ size, ...costs }, null, 2)}\n`);

  for (const [what, cost] of Object.entries(costs)) {
    expect(cost.drawCalls, `draw calls, ${what}, ${size}, ${cost.tier}`).toBeLessThanOrEqual(
      budgetOf(cost),
    );
    expect(cost.drawCalls, `something was drawn, ${what}, ${size}`).toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});
