/**
 * Walks through the front door to its menu, as a player does: past the
 * first-run intro (Skip), then the tap that starts the game and unlocks
 * audio. Returns once the gold key (`play-button`) is on screen.
 *
 * A browser context starts with empty storage, so every spec sees the
 * first-run intro; this is the one place that knows how to get past it.
 */

import { expect, type Page } from '@playwright/test';

export async function throughTheDoor(page: Page, timeout = 60_000): Promise<void> {
  const play = page.getByTestId('play-button');
  const press = page.getByTestId('front-press');
  const skip = page.getByTestId('front-skip');
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout });
  await expect(play.or(press).or(skip)).toBeVisible({ timeout });
  if (await skip.isVisible()) await skip.click();
  if (!(await play.isVisible())) {
    await expect(press.or(play)).toBeVisible({ timeout });
    if (await press.isVisible()) await press.click();
  }
  await expect(play).toBeVisible({ timeout });
}
