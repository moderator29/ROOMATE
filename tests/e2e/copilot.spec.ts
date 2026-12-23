/**
 * Nosy, the copilot, in the running game (`docs/design/COPILOT.md`).
 *
 * At each of the four playing sizes: the key sits on the edge clear of every
 * other control, the sheet comes in from the side and leaves the middle of
 * the screen to the game, a chip gets a real answer, and a journey offered
 * by Nosy does nothing until the confirm card's own key is pressed. The
 * shots land in `docs/screens/copilot/`.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const SHOTS = 'docs/screens/copilot';

/** The repository's rule since the disk filled: shots are JPEG, at most 1280 wide. */
const SHOT_MAX_WIDTH = 1280;

async function shoot(
  target: Page | Locator,
  name: string,
  clip?: { x: number; y: number; width: number; height: number },
  /* Close crops keep the device's pixels, so edges and type can be judged. */
  scale: 'css' | 'device' = 'css',
): Promise<void> {
  const raw = await target.screenshot({
    type: 'png',
    scale,
    ...(clip === undefined ? {} : { clip }),
  });
  await sharp(raw)
    .resize({ width: SHOT_MAX_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`${SHOTS}/${name}.jpg`);
}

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
  /* Held upright the key waits in pause and on the phone (`upright.spec.ts`). */
  test.skip(
    ({ viewport }) => viewport !== null && viewport.height > viewport.width,
    'upright has no key on the HUD',
  );

  test('the key sits on the edge, clear of every other control', async ({ page }, info) => {
    await openFlat(page);
    const key = await box(page, 'nosy-key');
    expect(key, 'the Nosy key is drawn').not.toBeNull();
    if (key === null) return;
    // Design system v2: 36 to 40 to the eye, 44 to the thumb through its reach margin.
    expect(key.width).toBeGreaterThanOrEqual(36);
    const reach = (44 - key.width) / 2;
    for (const [x, y] of [
      [key.x - reach + 0.5, key.y + key.height / 2],
      [key.x + key.width / 2, key.y + key.height + reach - 0.5],
    ] as const) {
      const hit = await page.evaluate(
        ([px, py]) =>
          (document.elementFromPoint(px, py)?.closest('[data-testid="nosy-key"]') ?? null) !== null,
        [x, y] as const,
      );
      expect(hit, `the key answers at ${String(x)}, ${String(y)}`).toBe(true);
    }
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
    await shoot(page, `${info.project.name}-key`);
    const crop = {
      x: Math.max(0, key.x - 120),
      y: Math.max(0, key.y - 70),
      width: Math.min(220, view.width - Math.max(0, key.x - 120)),
      height: 150,
    };
    await shoot(page, `${info.project.name}-crop-key`, crop, 'device');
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
    // The HUD steps back while Nosy is open: no control is half under the sheet.
    await expect(page.getByTestId('hud-actions')).toBeHidden();
    await shoot(page, `${info.project.name}-sheet-open`);

    await page.getByTestId('nosy-chip-eat').click();
    const answer = page.getByTestId('nosy-answer').last();
    await expect(answer).toHaveAttribute('data-kind', 'answer');
    await expect(answer.getByTestId('nosy-card-place').first()).toBeVisible();
    await shoot(page, `${info.project.name}-answer-places`);
    await shoot(sheet, `${info.project.name}-crop-sheet`, undefined, 'device');

    // A journey is consequential: the tap only brings the confirm card.
    const go = answer.getByTestId('nosy-action-go-here').first();
    await expect(go).toHaveAttribute('data-confirm', 'required');
    await go.click();
    await expect(page.getByTestId('nosy-confirm')).toBeVisible();
    await expect(page.getByTestId('nosy-confirm-way').first()).toBeVisible();
    expect(new URL(page.url()).hash, 'nothing moved: still playing').toBe('#play');
    await page.waitForTimeout(300);
    await shoot(page, `${info.project.name}-confirm`);
    await shoot(
      page.getByTestId('nosy-confirm'),
      `${info.project.name}-crop-confirm`,
      undefined,
      'device',
    );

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
    await shoot(page, `${info.project.name}-answer-rent`);

    await input.fill('where is the bowling alley');
    await input.press('Enter');
    await expect(page.getByTestId('nosy-answer').last()).toHaveAttribute('data-kind', 'not-found');
    await expect(page.getByTestId('nosy-answer').last()).not.toContainText('bowling');

    await page.getByTestId('nosy-privacy-open').click();
    await expect(page.getByTestId('nosy-privacy')).toBeVisible();
    // Smarter answers is off until the player turns it on.
    await expect(page.getByTestId('nosy-switch-smarter')).toHaveAttribute('aria-checked', 'false');
    await page.getByTestId('nosy-switch-money').click();
    await expect(page.getByTestId('nosy-switch-money')).toHaveAttribute('aria-checked', 'false');
    await page.waitForTimeout(300);
    await shoot(page, `${info.project.name}-privacy`);

    await page.getByTestId('nosy-privacy-back').click();
    await input.fill('what is my balance');
    await input.press('Enter');
    await expect(page.getByTestId('nosy-answer').last()).not.toContainText('You have');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('nosy-sheet')).toHaveCount(0);
    // And the HUD comes back as it was.
    await expect(page.getByTestId('hud-actions')).toBeVisible();
    await expect(page.getByTestId('play-screen')).toBeVisible();
  });
});
