/**
 * The draw-call budget for the frame a spec is looking at.
 *
 * Budgets are per graphics tier and per kind of scene
 * (`packages/content/src/perf/budgets.ts`, Lane 23): the shadow map and the
 * post stack on mid and high cost passes the old forty-call street never
 * counted. The tier is the one the renderer reports it is drawing at; a
 * page that draws without the city pipeline (a harness) is held to low.
 */

import type { Page } from '@playwright/test';
import { SCENE_BUDGETS } from '../../../packages/content/dist/index.js';

type Tier = keyof typeof SCENE_BUDGETS;

export async function drawCallBudget(page: Page): Promise<number> {
  const reported = await page.evaluate(
    () => (window.__roomatePerf as { tier?: string } | undefined)?.tier,
  );
  const tier: Tier = reported === 'mid' || reported === 'high' ? reported : 'low';
  return SCENE_BUDGETS[tier].outdoor.drawCalls;
}
