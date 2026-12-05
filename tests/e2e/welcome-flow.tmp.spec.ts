import { test, expect } from '@playwright/test';

test('a brand new player walks the whole journey', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(`window.localStorage.clear()`);
  await page.goto('/#welcome');

  const screen = page.getByTestId('welcome-screen');
  await expect(screen).toHaveAttribute('data-step', 'hello');
  await page.getByTestId('welcome-action').click();
  await expect(screen).toHaveAttribute('data-step', 'account');
  await page.getByTestId('welcome-action').click();
  await expect(screen).toHaveAttribute('data-step', 'character');

  await page.getByTestId('welcome-action').click();
  await expect(page.getByTestId('create-screen')).toBeVisible();
  // Walk the four creation steps.
  for (let i = 0; i < 3; i += 1) await page.getByTestId("next-step").click();
  await page.getByTestId("name-field").locator("input").fill('Scrapper');
  await page.getByTestId("start-button").click();

  await expect(screen).toHaveAttribute('data-step', 'world');
  await page.getByTestId('welcome-action').click();
  await expect(screen).toHaveAttribute('data-step', 'household');
  await page.getByTestId('welcome-action').click();

  await expect(page.getByTestId('flat-screen')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId('flat-coach')).toContainText('Learn to move', { timeout: 45_000 });

  // A reload resumes on the same step, and never on the first card.
  await page.reload();
  await expect(page.getByTestId('flat-coach')).toContainText('Learn to move', { timeout: 45_000 });
});
