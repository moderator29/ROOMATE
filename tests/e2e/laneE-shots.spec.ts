/**
 * Screenshots of the money screens at the five sizes in CLAUDE.md section 3,
 * phone first.
 *
 * The same seeded save the behaviour spec uses, so the shots show a player
 * who has lived here a while: a ledger with days in it, somebody to send to,
 * a request each way, coins put by and a paper that has lapsed.
 */

import { test, expect } from '@playwright/test';
import { seed } from './jarSeed';

const OUT = 'docs/screens/laneE';

interface Shot {
  readonly hash: string;
  readonly testId: string;
  readonly file: string;
}

/** Sending Coin is shut unless the build opens it (`state/sendCoin.ts`). */
const SENDING = process.env['VITE_SEND_COIN'] === '1';

const SCREENS: readonly Shot[] = [
  { hash: '#jar', testId: 'jar-screen', file: 'jar' },
  ...(SENDING
    ? [
        { hash: '#send', testId: 'send-screen', file: 'send' },
        { hash: '#ask', testId: 'ask-screen', file: 'ask' },
      ]
    : []),
  { hash: '#trail', testId: 'trail-screen', file: 'trail' },
  { hash: '#stash', testId: 'stash-screen', file: 'stash' },
  { hash: '#papers', testId: 'papers-screen', file: 'papers' },
];

test.describe('the money screens', () => {
  test.setTimeout(120_000);

  test('every money screen at this size, with a clean console', async ({ page }, testInfo) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    testInfo.annotations.push({ type: 'size', description: size });
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    await seed(page);

    for (const screen of SCREENS) {
      await page.goto(`/${screen.hash}`);
      await expect(page.getByTestId(screen.testId)).toBeVisible();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/${screen.file}-${size}.png` });
    }

    if (SENDING) {
      // The guard sheet, which is the one screen the founder has to read.
      await page.goto('/#send');
      await page.getByTestId('send-to').fill('freeloader');
      await page.getByTestId('send-amount').fill('600');
      await page.getByTestId('send-submit').click();
      await expect(page.getByTestId('send-guard')).toBeVisible();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/send-guard-${size}.png` });

      // And the receipt it leads to.
      await page.getByTestId('send-confirm').click();
      await expect(page.getByTestId('send-receipt')).toBeVisible();
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/send-receipt-${size}.png` });
    }

    // A line of the Trail, opened.
    await page.goto('/#trail');
    await page.getByTestId('trail-line-4').click();
    await expect(page.getByTestId('trail-sheet')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/trail-line-${size}.png` });

    // A goal, open, with the bar part way along it.
    await page.goto('/#stash');
    await page.getByTestId('goal-label').fill('A better chair');
    await page.getByTestId('goal-target').fill('240');
    await page.getByTestId('goal-open').click();
    await expect(page.getByTestId('stash-goal-1')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/stash-goal-${size}.png` });

    // The Jar once there is something to save for.
    await page.goto('/#jar');
    await expect(page.getByTestId('jar-goal-bar')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/jar-goal-${size}.png` });

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });
});
