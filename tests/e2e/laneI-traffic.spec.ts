/**
 * Lane I's proof, part two: the road is busy, and it knows what time it is.
 *
 * The simulation's half is proved in `packages/sim/src/transit/traffic.ts` —
 * one seed gives one street, nothing overlaps, nothing drives into a
 * raccoon. This is the visible half, on the traffic harness: vehicles at
 * four hours of the day, the draw-call cost of them, and a vehicle stopping
 * for somebody in the road.
 *
 * This machine has no GPU and renders in software, so a frame rate measured
 * here would be a lie. Draw calls and triangles are not, and they are what
 * the street's budget is written in: 40 draw calls, of which the district
 * spends 21 before a single vehicle is on it.
 */

import { test, expect, type Page } from '@playwright/test';
import { drawCallBudget } from './helpers/budget';

const OUT = 'docs/screens/laneI';

const SHOTS = [
  { file: 'traffic-morning', query: 'hours=8&panel=off' },
  { file: 'traffic-midday', query: 'hours=13&panel=off' },
  { file: 'traffic-night', query: 'hours=3&panel=off' },
  { file: 'traffic-block', query: 'hours=8&view=block&panel=off' },
  /* One with the tool showing: the budget is part of the proof. */
  { file: 'traffic-measured', query: 'hours=8' },
] as const;

function watch(page: Page, errors: string[]): void {
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
}

async function settle(page: Page, seconds = 3): Promise<void> {
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(seconds * 1000);
}

async function readNumber(page: Page, testId: string): Promise<number> {
  const text = (await page.getByTestId(testId).innerText()).replace(/[^0-9]/g, '');
  return Number(text);
}

test('the street at four hours, at five sizes', async ({ page }) => {
  test.setTimeout(180_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors: string[] = [];
  watch(page, errors);

  for (const shot of SHOTS) {
    await page.goto(`/transit.html?${shot.query}`);
    await settle(page);
    await page.screenshot({ path: `${OUT}/${shot.file}-${size}.png` });
  }
  expect(errors).toEqual([]);
});

test('there is traffic in the morning and almost none at three', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  watch(page, errors);

  await page.goto('/transit.html?hours=8');
  await settle(page);
  /* Polled, not read once: the read-out is written from the render loop,
     and this machine renders in software with other specs beside it. */
  await expect
    .poll(async () => readNumber(page, 'harness-traffic'), { timeout: 30_000 })
    .toBeGreaterThan(8);
  const busy = await readNumber(page, 'harness-traffic');

  await page.goto('/transit.html?hours=3');
  await settle(page);
  await expect
    .poll(async () => readNumber(page, 'harness-moved'), { timeout: 30_000 })
    .toBeGreaterThan(0);
  const quiet = await readNumber(page, 'harness-traffic');

  expect(quiet).toBeLessThan(busy / 3);
  expect(errors).toEqual([]);
});

test('the traffic actually moves, and costs few draw calls', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  watch(page, errors);

  await page.goto('/transit.html?hours=8');
  await settle(page);
  /* The fleet's own odometer: it only goes up, and it goes up because
     vehicles are covering ground rather than because pixels differ. */
  await expect
    .poll(async () => readNumber(page, 'harness-moved'), { timeout: 30_000 })
    .toBeGreaterThan(10);
  const covered = await readNumber(page, 'harness-moved');
  await page.waitForTimeout(2000);
  expect(await readNumber(page, 'harness-moved')).toBeGreaterThan(covered);

  const calls = await readNumber(page, 'harness-calls');
  expect(calls).toBeGreaterThan(0);
  expect(calls).toBeLessThanOrEqual(await drawCallBudget(page));
  expect(errors).toEqual([]);
});

test('a vehicle stops for a raccoon standing in the road', async ({ page }) => {
  test.setTimeout(200_000);
  const errors: string[] = [];
  watch(page, errors);

  await page.goto('/transit.html?hours=8&walker=1');
  await settle(page);
  await expect
    .poll(async () => readNumber(page, 'harness-waiting'), { timeout: 150_000 })
    .toBeGreaterThan(0);
  await page.screenshot({
    path: `${OUT}/traffic-stopped-${String(page.viewportSize()?.width)}.png`,
  });
  expect(errors).toEqual([]);
});

test('a van stops short of a raccoon in its path and never overlaps her', async ({ page }) => {
  /* The founder's bug (DECISIONS 92611891): a van drove through a raccoon.
     The read-out is the closest any vehicle's body has come to her since
     the street opened, so one frame of overlap anywhere in the wait fails. */
  test.setTimeout(300_000);
  const errors: string[] = [];
  watch(page, errors);

  await page.goto('/transit.html?hours=8&walker=path');
  await settle(page);
  /* Something has actually come up to her: a body within six metres. The
     first vehicle reaches her two seconds of street time in, honks at
     about seven, and a software renderer runs the street slower than the
     clock. */
  await expect
    .poll(
      async () => {
        const text = await page.getByTestId('harness-clearest').innerText();
        return text.includes('cm') ? Number(text.replace(/[^0-9]/g, '')) : Number.POSITIVE_INFINITY;
      },
      { timeout: 120_000 },
    )
    .toBeLessThan(600);
  await page.waitForTimeout(15_000);
  /* Her radius is 40 cm; a body nearer than 30 cm to her middle is touching. */
  expect(await readNumber(page, 'harness-clearest')).toBeGreaterThan(30);
  expect(errors).toEqual([]);
});
