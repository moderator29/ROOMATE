/**
 * A visit to the Mend, end to end: the desk, the list, the call, the bed,
 * the bill, the door.
 *
 * The walk between the desk and the bed is the one thing not walked here:
 * under software rendering it is minutes of frames that prove nothing the
 * reach test does not, so the page is reopened at the foot of the bed with
 * `?at=`, exactly as the other proof packs do. The stay is in the save, so a
 * reload keeps the player's place in the queue — which is itself under test.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/mend';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 3,
  xp: 320,
  settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'auto', reducedMotion: false },
  stats: { daysSurvived: 4, choresDone: 11, rentPaid: 1, snacksStolen: 6 },
  build: { height: 1.06, girth: 1.08 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

async function open(page: Page, at: string): Promise<void> {
  await page.goto(`/?at=${at}&debug=1&hour=13#play`);
  await page.waitForSelector('canvas', { timeout: 180_000 });
  await expect
    .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
      timeout: 120_000,
    })
    .toContain('the-mend');
}

async function coins(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2') ?? '{}';
    return (JSON.parse(raw) as { coinsMinor?: number }).coinsMinor ?? -1;
  });
}

test('a visit to the Mend, from the desk to the door', async ({ page }) => {
  test.setTimeout(900_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(
    `if (!window.localStorage.getItem('roomate.profile.v2')) window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );

  /* The desk: both ways of being seen, every line priced. */
  await open(page, 'the-mend');
  await page.getByTestId('mend-desk-prompt').click();
  await expect(page.getByTestId('mend-tier-seen-now')).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/01-desk-quote-${size}.png` });

  const before = await coins(page);
  await page.getByTestId('mend-join-seen-now').click();
  await expect(page.getByTestId('mend-bill')).toBeVisible();
  const quoted = await page.getByTestId('mend-bill-total').innerText();
  /* Joining takes nothing: the bill is paid on the way out. */
  expect(await coins(page)).toBe(before);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('mend-stay')).toHaveAttribute('data-stage', 'waiting');
  await page.screenshot({ path: `${OUT}/02-waiting-${size}.png` });

  /* Bed one. The reload keeps the place on the list; the call comes on the game's clock. */
  await open(page, 'the-mend-bed');
  await expect(page.getByTestId('mend-stay')).toBeVisible();
  await expect(page.getByTestId('mend-stay')).toHaveAttribute('data-stage', 'called', {
    timeout: 240_000,
  });
  await page.getByTestId('mend-bed-prompt').click();
  await expect(page.getByTestId('mend-stay')).toHaveAttribute('data-stage', 'treating');
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/03-in-bed-${size}.png` });
  await expect(page.getByTestId('mend-stay')).toHaveAttribute('data-stage', 'discharged', {
    timeout: 240_000,
  });

  /* The door holds while the bill is unpaid. The desk takes the exact bill. */
  await open(page, 'the-mend');
  await page.getByTestId('mend-desk-prompt').click();
  await expect(page.getByTestId('mend-bill-total')).toHaveText(quoted);
  await page.screenshot({ path: `${OUT}/04-bill-${size}.png` });
  const owed = await coins(page);
  await page.getByTestId('mend-pay').click();
  await expect(page.getByTestId('mend-said')).toContainText('Paid in full');
  const paid = owed - (await coins(page));
  /* The bill read on the way in is the bill paid on the way out, to the coin. */
  expect(paid).toBe(Number(quoted.replace(/[^0-9]/g, '')) * 100);
  await page.screenshot({ path: `${OUT}/05-paid-${size}.png` });

  expect(errors).toEqual([]);
});
