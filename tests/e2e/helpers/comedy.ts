import { expect, type Page } from '@playwright/test';

/**
 * A comedy scene can start at any moment once the player has walked, and
 * while its answer is owed the HUD rests (`ComedyLayer.tsx`). That is the
 * game's own rule, not a fault in whatever the spec is measuring, so a spec
 * that is about something else answers it the way a player would: here, now
 * and whenever one comes up for the rest of the page's life.
 */
export async function answerAnyBeat(page: Page): Promise<void> {
  const choice = page.getByTestId('comedy-choice');
  await page.addLocatorHandler(choice, async () => {
    /* Forced: a loaded test machine draws too few frames for "stable". */
    await choice.locator('[data-testid^="comedy-answer-"]').first().click({ force: true });
  });
  await expect(page.locator('html[data-comedy-staged]')).toHaveCount(0, { timeout: 60_000 });
}
