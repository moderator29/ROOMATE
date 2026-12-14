/**
 * Nosy, the copilot, in the running game (`docs/design/COPILOT.md`).
 *
 * At each of the four playing sizes: the key sits on the edge clear of every
 * other control, the sheet comes in from the side and leaves the middle of
 * the screen to the game, a chip gets a real answer, and a journey offered
 * by Nosy does nothing until the confirm card's own key is pressed. The
 * shots land in `docs/screens/copilot/`.
 */

import { test, expect, type Page } from '@playwright/test';

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const SHOTS = 'docs/screens/copilot';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  await page.waitForTimeout(4000);
}

async function box(page: Page, testId: string): Promise<Box | null> {
  return page.getByTestId(testId).first().boundingBox();
}

function overlap(a: Box, b: Box): number {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

test.describe('Nosy, the copilot', () => {
  test.setTimeout(300_000);
  test.skip(
    ({ viewport }) => viewport !== null && viewport.height > viewport.width,
    'upright is the rotate card',
  );

  test('the key sits on the edge, clear of every other control', async ({ page }, info) => {
    await openFlat(page);
    const key = await box(page, 'nosy-key');
    expect(key, 'the Nosy key is drawn').not.toBeNull();
    if (key === null) return;
    expect(key.width).toBeGreaterThanOrEqual(44);
    expect(key.height).toBeGreaterThanOrEqual(44);
    for (const other of [
      'pause-button',
      'hud-corner',
      'hud-actions',
      'hud-strip',
      'hud-cards',
      'joystick',
      'go-slot',
    ]) {
      const b = await box(page, other);
      if (b === null) continue;
      expect(overlap(key, b), `Nosy key over ${other}`).toBe(0);
    }
    const view = page.viewportSize();
    if (view === null) return;
    expect(key.x + key.width, 'on the right edge').toBeGreaterThan(view.width - 80);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-key.png` });
  });

  test('the sheet leaves the middle, answers a chip, and holds a journey for the confirm', async ({
    page,
  }, info) => {
    await openFlat(page);
    await page.getByTestId('nosy-key').click();
    const sheet = page.getByTestId('nosy-sheet');
    await expect(sheet).toBeVisible();
    await page.waitForTimeout(400);

    const view = page.viewportSize();
    const panel = await sheet.boundingBox();
    expect(panel).not.toBeNull();
    if (view === null || panel === null) return;
    // The camera keeps the raccoon at the centre; the sheet must start right of it.
    expect(panel.x, 'the sheet stays clear of the middle').toBeGreaterThan(view.width / 2 + 40);
    // Full height on a phone; a floating panel under the top row from 1000px.
    expect(panel.height).toBeGreaterThanOrEqual(view.height * (view.width >= 1000 ? 0.8 : 1) - 1);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-sheet-open.png` });

    await page.getByTestId('nosy-chip-eat').click();
    const answer = page.getByTestId('nosy-answer').last();
    await expect(answer).toHaveAttribute('data-kind', 'answer');
    await expect(answer.getByTestId('nosy-card-place').first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-answer-places.png` });

    // A journey is consequential: the tap only brings the confirm card.
    const go = answer.getByTestId('nosy-action-go-here').first();
    await expect(go).toHaveAttribute('data-confirm', 'required');
    await go.click();
    await expect(page.getByTestId('nosy-confirm')).toBeVisible();
    await expect(page.getByTestId('nosy-confirm-way').first()).toBeVisible();
    expect(new URL(page.url()).hash, 'nothing moved: still playing').toBe('#play');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-confirm.png` });

    await page.getByTestId('nosy-confirm-no').click();
    await expect(page.getByTestId('nosy-confirm')).toHaveCount(0);
    expect(new URL(page.url()).hash).toBe('#play');

    // Only the confirm card's own key plans the trip, on the game's own map.
    await go.click();
    await page.getByTestId('nosy-confirm-yes').click();
    await expect.poll(() => new URL(page.url()).hash).toBe('#map');
  });

  test('money, a missing place, and the privacy panel', async ({ page }, info) => {
    await openFlat(page);
    await page.getByTestId('nosy-key').click();
    const input = page.getByTestId('nosy-input');
    await input.fill('How do I make rent?');
    // Typing stays in the field: the sheet once pulled focus back on every key.
    await expect(input).toBeFocused();
    await page.getByTestId('nosy-send').click();
    await expect(page.getByTestId('nosy-card-money').last()).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-answer-rent.png` });

    await input.fill('where is the airport');
    await input.press('Enter');
    await expect(page.getByTestId('nosy-answer').last()).toHaveAttribute('data-kind', 'not-found');
    await expect(page.getByTestId('nosy-answer').last()).not.toContainText('airport');

    await page.getByTestId('nosy-privacy-open').click();
    await expect(page.getByTestId('nosy-privacy')).toBeVisible();
    await page.getByTestId('nosy-switch-money').click();
    await expect(page.getByTestId('nosy-switch-money')).toHaveAttribute('aria-checked', 'false');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-privacy.png` });

    await page.getByTestId('nosy-privacy-back').click();
    await input.fill('what is my balance');
    await input.press('Enter');
    await expect(page.getByTestId('nosy-answer').last()).not.toContainText('You have');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('nosy-sheet')).toHaveCount(0);
    await expect(page.getByTestId('play-screen')).toBeVisible();
  });
});
