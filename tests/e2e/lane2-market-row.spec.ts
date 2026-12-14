/**
 * Market Row from the pavement, by day and by night, at the tier the device
 * would pick for itself.
 *
 * The reference is `docs/refs/benchmark/2026-12-14-quality-bar/5c27d63f-02.jpg`
 * and, at night, `ref-night-corner-cafe.jpg`. The street-level view is the
 * debug camera (`?view=street`), standing where a pedestrian stands; the play
 * camera is Lane 3's. Beside each pair of shots goes what the frame cost:
 * draw calls over every pass, triangles, and texture memory. No frame rate:
 * this machine renders in software.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const OUT = 'docs/screens/street';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  created: true,
  coinsMinor: 400_000,
  settings: { muted: true, quality: 'auto' },
  welcome: { done: [], skipped: true },
  coached: true,
});

const WHEN = [
  { name: 'day', hour: 11 },
  { name: 'night', hour: 22 },
] as const;

interface Cost {
  readonly tier: string;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly textures: number;
  readonly textureBytes: number;
  /** Where the triangles come from (`world/StreetCostProbe.tsx`). */
  readonly heaviest: readonly {
    name: string;
    triangles: number;
    meshes: number;
    casters: number;
  }[];
}

test('Market Row from the pavement, day and night', async ({ page }, info) => {
  test.setTimeout(900_000);
  const size = `${String(info.project.use.viewport?.width ?? 0)}x${String(info.project.use.viewport?.height ?? 0)}`;
  await mkdir(OUT, { recursive: true });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const costs: Record<string, Cost> = {};
  for (const { name, hour } of WHEN) {
    await page.goto(`/?at=corner-shop&debug=1&hour=${String(hour)}&view=street&face=250#play`);
    await expect
      .poll(
        async () =>
          page.evaluate(() => (window.__roomatePerf as { tier?: string } | undefined)?.tier),
        { timeout: 240_000 },
      )
      .not.toBe('none');
    /* The surfaces and the sky stream in after the first frames. */
    await page.waitForTimeout(9000);
    await page.screenshot({ path: `${OUT}/market-row-${name}-${size}.jpg`, quality: 72 });
    costs[name] = await page.evaluate(async () => {
      const stats = window.__roomatePerf as unknown as { tier: string };
      /* Lane 23's probe (`perf/useBudgetProbe.ts`), behind `?debug=1`. */
      const probe = (
        window as unknown as {
          __roomateBudget?: {
            sample: (frames?: number) => Promise<{
              drawCalls: number;
              triangles: number;
              textures: number;
              textureBytes: number;
            }>;
          };
        }
      ).__roomateBudget;
      const sample = await probe?.sample(30);
      /* `world/StreetCostProbe.tsx`, behind `?debug=1`. */
      const costProbe = (
        window as unknown as {
          __roomateStreetCost?: (
            top?: number,
          ) => { name: string; triangles: number; meshes: number; casters: number }[];
        }
      ).__roomateStreetCost;
      const heaviest = costProbe?.(12) ?? [];
      return {
        heaviest,
        tier: stats.tier,
        drawCalls: sample?.drawCalls ?? 0,
        triangles: sample?.triangles ?? 0,
        textures: sample?.textures ?? 0,
        textureBytes: sample?.textureBytes ?? 0,
      };
    });
  }

  await writeFile(
    `${OUT}/market-row-cost-${size}.json`,
    `${JSON.stringify({ size, measured: 'software renderer, no frame rate claimed', costs }, null, 2)}\n`,
  );
  for (const cost of Object.values(costs)) expect(cost.drawCalls).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
