import { expect, test } from '@playwright/test';

/**
 * A screen opened from the game is over it, not in its place. Leaving the map
 * or the wallet used to build the whole 3D world again behind the loading
 * door: 32 to 42 seconds on a slowed machine (22 December).
 */
test('the map and the wallet give back the very same world', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'One size is enough: no layout is at stake.');
  test.setTimeout(170_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?debug=1#play');
  const world = page.locator('[data-testid="play-screen"] canvas[data-engine]');
  await expect(world).toBeAttached({ timeout: 90_000 });
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 90_000 });
  await page.evaluate(`(() => {
    document.querySelector('[data-testid="play-screen"] canvas[data-engine]').dataset.first = 'yes';
    window.__doors = 0;
    new MutationObserver(() => {
      if (document.querySelector('[data-testid="game-reveal"]')) window.__doors += 1;
    }).observe(document.body, { childList: true, subtree: true });
  })()`);

  for (const screen of ['map', 'jar']) {
    await page.evaluate(`location.hash = '#${screen}'`);
    await expect(page.locator('[data-page="rest"]')).toHaveCount(1, { timeout: 30_000 });
    await expect(world).toBeHidden();
    await page.goBack();
    await expect(page.locator('[data-page="here"] [data-testid="play-screen"]')).toBeVisible();
    await expect(world).toHaveAttribute('data-first', 'yes');
  }
  expect(await page.evaluate('window.__doors')).toBe(0);
  expect(errors).toEqual([]);
});
