/**
 * The proof shots for the work screens, at the five sizes in CLAUDE.md §3.
 *
 * Four states, because those are the four things a player sees: the board
 * with no permit yet, the board with one, a shift mid-beat, and the payslip.
 */

import { expect, test, type Page } from '@playwright/test';
import { seedWork } from './laneM-seed.ts';

const DIR = 'docs/screens/laneM';

function sizeName(width: number, height: number): string {
  return `${String(width)}x${String(height)}`;
}

async function shot(page: Page, name: string): Promise<void> {
  const size = page.viewportSize();
  const tag = size === null ? 'unknown' : sizeName(size.width, size.height);
  await page.screenshot({ path: `${DIR}/${name}-${tag}.png` });
}

/*
 * One seed per page: the seed is an init script and it runs on every load,
 * so a second one added to the same page does not replace the first.
 */
test('the board before the permit', async ({ page }) => {
  await seedWork(page, { permit: false });
  await page.goto('/?work=hall-porter&clock=1:6:0#work');
  await expect(page.getByTestId('work-no-permit')).toBeVisible();
  await shot(page, 'board-no-permit');
});

test('the work board, a shift and a payslip, at every size', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  // With the permit, standing in the market hall on the hour.
  await seedWork(page);
  await page.goto('/?work=hall-porter&clock=1:6:0#work');
  await expect(page.getByTestId('shift-hall-porter')).toBeVisible();
  await shot(page, 'board');

  // On the books, so the Roster shows what it expects.
  await page.getByTestId('sign-on-hall-books').click();
  await expect(page.getByTestId('roster-signed')).toBeVisible();
  await shot(page, 'roster');

  // The shift itself: a prompt and three answers.
  // The porter's shift is a game (`porter.spec.ts`); the sorter still answers on the card.
  await page.goto('/?work=crate-sort&clock=1:12:0#work');
  await page.getByTestId('start-crate-sort').click();
  await expect(page.getByTestId('beat-prompt')).toBeVisible();
  await shot(page, 'shift-beat');

  // The reply to an answer, before the next beat.
  await page
    .getByTestId(/^option-/)
    .first()
    .click();
  await expect(page.getByTestId('beat-reply')).toBeVisible();
  await shot(page, 'shift-reply');

  // The payslip, every deduction and share shown.
  for (let beat = 0; beat < 3; beat += 1) {
    await page.getByTestId('beat-next').click();
    const options = page.getByTestId(/^option-/);
    if ((await options.count()) > 0) await options.first().click();
  }
  await expect(page.getByTestId('pay-slip')).toBeVisible();
  await shot(page, 'payslip');

  expect(errors).toEqual([]);
});
