/**
 * The card that says what the raccoon is doing, on a phone held sideways.
 *
 * `docs/screens/presence/before-05-sitting-844x390.png` is the fault: the
 * kicker wrapped to two lines, the card grew a line it had no room for, and
 * its bottom edge went off a 390-pixel screen. A landscape screen is short
 * (CLAUDE.md §3), so this measures the card against the viewport rather
 * than leaving it to a screenshot nobody reads with a ruler.
 *
 * Both faces of the card are measured: the walk over and the chore itself.
 */
import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/hud';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
}

/** Measures the card where it stands, and says so in the run's output. */
async function measure(
  page: Page,
  testId: string,
  size: { width: number; height: number },
): Promise<void> {
  const card = page.getByTestId(testId);
  const box = await card.boundingBox();
  if (!box) throw new Error(`${testId} has no box.`);
  const stop = await card
    .getByTestId(/cancel$/)
    .first()
    .boundingBox();
  if (!stop) throw new Error(`${testId} has no way out.`);

  console.log(
    `[doing] ${String(size.width)}x${String(size.height)} ${testId} ` +
      `${box.width.toFixed(0)}x${box.height.toFixed(0)} ` +
      `y ${box.y.toFixed(0)}..${(box.y + box.height).toFixed(0)} of ${String(size.height)}`,
  );

  expect(box.y, `${testId} top edge`).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height, `${testId} bottom edge`).toBeLessThanOrEqual(size.height);
  expect(box.x, `${testId} left edge`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${testId} right edge`).toBeLessThanOrEqual(size.width);
  // The way out is a thumb target, and it has to be on the screen too.
  expect(stop.height, `${testId} way out`).toBeGreaterThanOrEqual(44);
  expect(stop.y + stop.height, `${testId} way out, bottom edge`).toBeLessThanOrEqual(size.height);
}

test('the doing card fits the screen, walking over and doing it', async ({ page }, info) => {
  test.setTimeout(300_000);
  // Held upright the game shows the rotate card over everything, so there is
  // no HUD to measure and nothing to tap. CLAUDE.md §3.
  test.skip(info.project.name === 'phone-upright', 'Upright is the rotate prompt, not a layout.');
  const size = page.viewportSize();
  if (!size) throw new Error('This spec needs a fixed viewport.');
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

  await openFlat(page);

  /*
   * A chore somewhere else in the flat, taken from the action button's own
   * sheet: `choice-far` is a verb the raccoon has to walk to, so the same
   * card is drawn twice — once while he walks over, once while he does it.
   *
   * Not the wheel, which `approach.spec.ts` uses: at 844x390 the ways-out
   * rail is drawn over the wheel's chores item and takes the tap meant for
   * it. That is a real fault and it is written down in `docs/TODO.md`; it
   * is not this card's, and a spec that cannot start is a spec that proves
   * nothing.
   */
  await page.getByTestId('action-button').click({ timeout: 30_000 });
  await page
    .getByTestId('verb-sheet')
    .getByTestId('choice-far')
    // A chore with a wait in it: putting the slippers on is one beat and is
    // over before the card can be measured.
    .filter({ hasText: /dust|read|water/i })
    .first()
    .click({ timeout: 30_000 });

  let seen = 0;
  for (const testId of ['action-approaching', 'action-running'] as const) {
    const card = page.getByTestId(testId);
    if (!(await card.isVisible({ timeout: 20_000 }).catch(() => false))) continue;
    seen += 1;
    await page.screenshot({
      path: `${OUT}/doing-${testId}-${String(size.width)}x${String(size.height)}.png`,
    });
    await measure(page, testId, size);
  }
  expect(seen, 'the card was drawn at least once').toBeGreaterThan(0);

  expect(errors, errors.join('\n')).toEqual([]);
});
