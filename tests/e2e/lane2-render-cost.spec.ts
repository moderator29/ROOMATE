/**
 * What the street costs to draw, at each graphics tier.
 *
 * `docs/QUALITY-BAR.md` scales the pipeline by tier, and a budget for one
 * tier says nothing about another: the shadow map and the post stack add
 * passes the old forty-call budget never counted. This machine renders in
 * software and has no GPU, so no frame rate is claimed. What is measured is
 * what a GPU would be handed per frame: draw calls across every pass,
 * triangles, post passes, and textures and geometries resident. The numbers
 * are written beside the street screenshots, one file per size, so a change
 * that doubles them shows up in review.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const OUT = 'docs/screens/street';

interface Cost {
  readonly tier: string;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly postPasses: number;
  readonly textures: number;
  readonly geometries: number;
}

const QUALITIES = [
  { quality: 'low', tier: 'low' },
  { quality: 'medium', tier: 'mid' },
  { quality: 'high', tier: 'high' },
] as const;

function profile(quality: string): string {
  return JSON.stringify({
    name: 'Maple',
    characterId: 'boss',
    created: true,
    coinsMinor: 400_000,
    settings: { muted: true, quality },
    welcome: { done: [], skipped: true },
    coached: true,
  });
}

test('the street costs what each tier says it costs', async ({ page }, info) => {
  test.setTimeout(900_000);
  const size = `${String(info.project.use.viewport?.width ?? 0)}x${String(info.project.use.viewport?.height ?? 0)}`;
  await mkdir(OUT, { recursive: true });
  const costs: Record<string, Cost> = {};

  for (const { quality, tier } of QUALITIES) {
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile(quality))})`,
    );
    await page.goto('/?at=corner-shop&debug=1&hour=11#play');
    await expect
      .poll(
        async () =>
          page.evaluate(() => (window.__roomatePerf as { tier?: string } | undefined)?.tier),
        {
          timeout: 180_000,
        },
      )
      .toBe(tier);
    /* The surfaces stream in after the first frames; the sample is a second long. */
    await page.waitForTimeout(6000);
    costs[tier] = await page.evaluate(() => {
      const stats = window.__roomatePerf as unknown as Cost;
      return {
        tier: stats.tier,
        drawCalls: stats.drawCalls,
        triangles: stats.triangles,
        postPasses: stats.postPasses,
        textures: stats.textures,
        geometries: stats.geometries,
      };
    });
  }

  await writeFile(
    `${OUT}/render-cost-${size}.json`,
    `${JSON.stringify({ size, measured: 'software renderer, no frame rate claimed', costs }, null, 2)}\n`,
  );

  expect(costs.low?.postPasses).toBe(0);
  for (const cost of Object.values(costs)) expect(cost.drawCalls).toBeGreaterThan(0);
  /* Each tier up costs more, never less: the ladder is a ladder. */
  expect(costs.mid?.drawCalls ?? 0).toBeGreaterThanOrEqual(costs.low?.drawCalls ?? 0);
  expect(costs.high?.postPasses ?? 0).toBeGreaterThanOrEqual(costs.mid?.postPasses ?? 0);
});
