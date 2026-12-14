/**
 * Estate life, end to end (W-12 in `docs/IDEAS.md`): a visitor is let in at
 * the gate, a stranger is turned away politely, and a court is booked and
 * paid for from the wallet.
 *
 *   E2E_BASE_URL=http://localhost:5131 \
 *   pnpm exec playwright test estate-gate --project=phone --workers=1 --trace off
 *
 * Runs on the yard page (`/recs.html?scene=estate`), where the module stands
 * until its owners adopt it. The rules are the sim's own (`recs/estate.ts`).
 */

import { expect, test } from '@playwright/test';

test('a visitor is let in, a stranger is not, and a court is booked and paid', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'phone-upright', 'The yard is a landscape page.');
  test.setTimeout(180_000);
  await page.goto('/recs.html?scene=estate&hours=12&day=5&people=off');
  const stage = page.getByTestId('estate-stage');
  await expect(page.getByTestId('estate-panel')).toBeVisible({ timeout: 60_000 });
  await expect(stage).toHaveAttribute('data-admitted', 'false');

  /* Nobody at Longview is expecting this visitor: turned away, politely, and logged. */
  await page.getByTestId('ask-longview').click();
  await expect(page.getByTestId('guard-line')).toHaveText(/^Sorry/);
  await expect(stage).toHaveAttribute('data-admitted', 'false');
  await expect(page.getByTestId('gate-log')).toContainText('Turned away');

  /* The Boss at Stonefold is: let in, the barrier lifts, and the log says so. */
  await page.getByTestId('ask-stonefold').click();
  await expect(page.getByTestId('guard-line')).toHaveText(
    'They said you were coming. Bay two is free.',
  );
  await expect(stage).toHaveAttribute('data-admitted', 'true');
  await expect(page.getByTestId('gate-log').locator('li').first()).toContainText('In');

  /* The court costs a guest 40. The wallet opens at 120 and ends at exactly 80. */
  await page.getByTestId('tab-club').click();
  await expect(page.getByTestId('wallet')).toHaveText('120');
  await page.getByTestId('facility-court').click();
  await expect(page.getByTestId('price')).toHaveText('40');
  await page.getByTestId('slot-15').click();
  await expect(page.getByTestId('booking-notice')).toHaveText('The court, 15:00. Booked. Paid 40.');
  await expect(page.getByTestId('wallet')).toHaveText('80');
  await expect(page.getByTestId('slot-15')).toBeDisabled();

  /* The gym at 20 an hour, four times: the fifth is refused and the wallet does not move. */
  await page.getByTestId('facility-gym').click();
  for (const hour of [12, 13, 14, 15]) await page.getByTestId(`slot-${hour}`).click();
  await expect(page.getByTestId('wallet')).toHaveText('0');
  await page.getByTestId('slot-16').click();
  await expect(page.getByTestId('booking-notice')).toHaveAttribute('data-tone', 'out');
  await expect(page.getByTestId('wallet')).toHaveText('0');
  await expect(page.getByTestId('slot-16')).toBeEnabled();
});
