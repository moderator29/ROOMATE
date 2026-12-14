/**
 * What the job is.
 *
 * The founder's note of 8 December: a career is a description, an employer,
 * a workplace, hours, pay, what it asks of you and where it leads — not a
 * button that pays. This walks the sheet that answers that, and it checks
 * the two halves that could go stale without anybody noticing: the ladder
 * must point somewhere real, and the top of it must say so rather than
 * leave a blank.
 */

import { expect, test, type Page } from '@playwright/test';
import { seedWork } from './laneM-seed.ts';

const DIR = 'docs/screens/laneF';

async function board(page: Page): Promise<void> {
  await seedWork(page);
  await page.goto('/?work=hall-porter&clock=1:6:0#work');
  await expect(page.getByTestId('shift-hall-porter')).toBeVisible();
}

test('a job reads as a job, not as a button', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await board(page);
  await page.getByTestId('about-hall-porter').click();

  const sheet = page.getByTestId('job-sheet');
  await expect(sheet).toBeVisible();
  // Everything the founder asked a job to say, each from real data.
  await expect(sheet.getByText('At Market hall', { exact: true })).toBeVisible();
  await expect(page.getByTestId('job-xp')).toBeVisible();
  await expect(page.getByTestId('job-permit')).toContainText('permit');
  await expect(page.getByTestId('job-level')).toBeVisible();
  await expect(page.getByTestId('job-beats').getByRole('listitem')).toHaveCount(3);
  await expect(page.getByTestId('job-next')).toBeVisible();
  await expect(page.getByTestId('job-books')).toBeVisible();

  const size = page.viewportSize();
  await page.screenshot({
    path: `${DIR}/job-sheet-${size === null ? 'unknown' : `${String(size.width)}x${String(size.height)}`}.png`,
  });

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the top of the ladder says so instead of showing a blank', async ({ page }) => {
  await board(page);
  // The showroom floor is the best paid shift on the Row.
  await page.getByTestId('about-showroom-floor').click();
  await expect(page.getByTestId('job-next')).toContainText('Nothing above');
});

test('reading a job is not taking one', async ({ page }) => {
  await board(page);
  await page.getByTestId('about-hall-porter').click();
  await expect(page.getByTestId('job-sheet')).toBeVisible();
  await page.getByTestId('job-sheet').getByRole('button').first().click();
  // Still on the board, no shift running, nothing paid.
  await expect(page.getByTestId('work-screen')).toBeVisible();
  await expect(page.getByTestId('beat-prompt')).toHaveCount(0);
});
