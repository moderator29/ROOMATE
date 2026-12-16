import { expect, type Page } from '@playwright/test';

/**
 * The opening comedy beat ("The Inspection"): it stages itself within the
 * first moments of a sitting (the catch-cam, then "Your move") and puts
 * every button away until it is answered. That is the beat's own rule
 * (`ComedyLayer.tsx`), not a fault in whatever the spec is measuring.
 *
 * Waits for the choice to come, answers it the way a player would, and
 * waits for the buttons to come back. If no beat comes in `waitMs`, there
 * is nothing to answer and the spec carries on.
 */
export async function answerAnyBeat(page: Page, waitMs = 60_000): Promise<void> {
  const choice = page.getByTestId('comedy-choice');
  const came = await choice
    .waitFor({ state: 'visible', timeout: waitMs })
    .then(() => true)
    .catch(() => false);
  if (came) {
    /* Forced: a loaded test machine draws too few frames for "stable". */
    await choice.locator('[data-testid^="comedy-answer-"]').first().click({ force: true });
  }
  await expect(page.locator('html[data-comedy-staged]')).toHaveCount(0, { timeout: 60_000 });
}
