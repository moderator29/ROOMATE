/**
 * The hall porter's shift is a game: it opens over the board, it is played
 * with a thumb, and the shift pays its wage however it went.
 *
 * The thumb here follows what is falling, read off the run the client
 * leaves on the window in development. `gamepace` runs the rules faster,
 * because software rendering draws a few frames a second.
 */

import { expect, test, type Page } from '@playwright/test';
import { seedWork } from './laneM-seed.ts';

test.skip(({ viewport }) => (viewport?.width ?? 0) !== 390, 'phone only');
test.setTimeout(600_000);

async function openPorter(page: Page): Promise<void> {
  await seedWork(page);
  await page.goto('/?work=hall-porter&clock=1:6:0&gamepace=6#work');
  await page.getByTestId('start-hall-porter').click({ timeout: 90_000 });
  await expect(page.getByTestId('porter-start')).toBeVisible({ timeout: 120_000 });
}

/** A thumb that goes where the next one lands. */
async function lendAThumb(page: Page): Promise<void> {
  await page.evaluate(`setInterval(() => {
    const now = window.gameHandle;
    const one = now?.run.state.throws[now.run.state.next];
    if (now && one && now.run.state.phaseTick > one.tick) now.hand.x = one.landsAt / 1.15;
  }, 16)`);
}

test('a porter plays the shift and is paid for it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openPorter(page);
  await lendAThumb(page);
  await page.getByTestId('porter-start').click();

  const result = page.getByTestId('porter-result');
  await expect(result).toBeVisible({ timeout: 400_000 });
  await page.getByTestId('porter-finish').click();

  /* The slip comes up over the bay, and the wage runs up to what the shift pays. */
  await expect(page.getByTestId('pay-slip')).toBeVisible();
  await expect(page.getByTestId('slip-total')).toHaveAttribute('data-counted', 'true', {
    timeout: 30_000,
  });
  await page.getByTestId('slip-done').click();
  await expect(page.getByTestId('porter-game')).toHaveCount(0);
  await expect(page.getByTestId('work-screen')).toBeVisible();
  expect(errors).toEqual([]);
});

test('dragging anywhere moves the porter, and pausing stops the vans', async ({ page }) => {
  await openPorter(page);
  await page.getByTestId('porter-start').click();
  const thumb = (): Promise<number> => page.evaluate('window.gameHandle.hand.x');
  const tick = (): Promise<number> => page.evaluate('window.gameHandle.run.tick');

  await page.mouse.move(190, 600);
  await page.mouse.down();
  await page.mouse.move(255, 610);
  await page.mouse.up();
  expect(await thumb()).toBeCloseTo(0.5, 1);

  await page.getByTestId('porter-pause').click();
  await expect(page.getByTestId('porter-resume')).toBeVisible();
  const held = await tick();
  await page.waitForTimeout(1500);
  expect(await tick()).toBe(held);

  await page.getByTestId('porter-leave').click();
  await expect(page.getByTestId('work-screen')).toBeVisible();
  await expect(page.getByTestId('pay-slip')).toHaveCount(0);
});

test('a bay that cannot be drawn hands the shift to the card', async ({ page }) => {
  await seedWork(page);
  await page.route('**/ph-rubber-duck-toy.glb*', (route) => route.abort());
  await page.goto('/?work=hall-porter&clock=1:6:0#work');
  await page.getByTestId('start-hall-porter').click({ timeout: 90_000 });
  await page.getByRole('button', { name: 'Work it on paper' }).click({ timeout: 120_000 });
  await expect(page.getByTestId('beat-prompt')).toBeVisible();
});

test('a portrait that has arrived has no drawing left behind it', async ({ page }) => {
  await seedWork(page);
  await page.goto('/#create');
  const arrived = page.locator('[data-portrait="rendered"]');
  await expect(arrived.first()).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('[data-portrait="rendered"] > svg')).toHaveCount(0);
  expect(await arrived.locator('img').count()).toBeGreaterThan(0);
});
