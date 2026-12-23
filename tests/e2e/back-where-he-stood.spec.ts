import { expect, test, type Page } from '@playwright/test';

/**
 * Leaving the game takes its world down (Home draws a scene of its own), so
 * coming back builds it again. He used to be put on the flat's first spot;
 * he stands where he stood, facing the same way.
 */

interface Stands {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

const stands = (page: Page): Promise<Stands> =>
  page.evaluate(() => {
    const at = window.__roomatePerf;
    return { x: at?.x ?? 0, z: at?.z ?? 0, facing: at?.facing ?? 0 };
  });

const inHisFlat = async (page: Page): Promise<void> => {
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 90_000 });
};

test('he comes back to the game on the spot he left it', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'One size is enough: no layout is at stake.');
  test.setTimeout(170_000);
  await page.goto('/?debug=1#play');
  await inHisFlat(page);
  const first = await stands(page);
  await page.keyboard.down('ArrowDown');
  await page.waitForFunction(
    ({ x, z }) => {
      const at = window.__roomatePerf;
      return at !== undefined && Math.hypot(at.x - x, at.z - z) > 0.7;
    },
    first,
    { timeout: 30_000 },
  );
  await page.keyboard.up('ArrowDown');
  /* Settled: two looks in a row at the same spot. */
  let before = await stands(page);
  await expect(async () => {
    const was = before;
    before = await stands(page);
    expect(before).toEqual(was);
  }).toPass({ timeout: 20_000, intervals: [1_500] });

  await page.evaluate(() => {
    window.location.hash = '#home';
  });
  await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('play-screen')).toHaveCount(0);
  await page.evaluate(() => {
    const seen = window.__roomatePerf;
    if (seen !== undefined) Object.assign(seen, { x: 0, z: 0 });
  });
  await page.goBack();
  await inHisFlat(page);
  await expect.poll(async () => (await stands(page)).x, { timeout: 30_000 }).not.toBe(0);
  const after = await stands(page);
  expect(
    Math.hypot(after.x - before.x, after.z - before.z),
    'metres from where he stood',
  ).toBeLessThan(0.02);
  expect(Math.cos(after.facing - before.facing), 'facing the same way').toBeGreaterThan(0.999);
  await page.screenshot({ path: info.outputPath('back.jpg'), type: 'jpeg', quality: 80 });
});
