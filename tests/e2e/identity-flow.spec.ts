/**
 * The identity system in the running game (docs/design/IDENTITY.md).
 *
 * Proves the two flow hand-overs of the first deliverable ease rather than
 * pop, that the controls on screen are family members, and photographs the
 * result at every playing size into `docs/screens/lane25/`.
 *
 *  - First page to game: pressing Play raises the flow veil over the title,
 *    the world mounts behind the game-reveal veil, and that veil lifts.
 *  - Game to phone: the phone slides in on the identity enter timing and
 *    leaves on the shorter exit timing, both read from the motion tokens.
 */

import { test, expect, type Page } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function seed(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
}

function size(page: Page): string {
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  return `${String(view.width)}x${String(view.height)}`;
}

/**
 * A frame for review, as a JPEG at CSS pixels: the screenshot folders are
 * JPEG only since 14 December, when the PNGs filled the disk.
 */
async function shoot(page: Page, name: string): Promise<void> {
  await page.screenshot({
    path: `docs/screens/lane25/${name}-${size(page)}.jpg`,
    type: 'jpeg',
    quality: 82,
    scale: 'css',
  });
}

/** A motion token's value, as the page resolves it. */
async function token(page: Page, name: string): Promise<string> {
  return page.evaluate(
    (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
    name,
  );
}

/**
 * The animation an element is styled with, as computed. Read from style
 * rather than from the running animation, because a 260 ms entrance on a
 * software renderer can be over before the next protocol call lands.
 */
async function motionOf(
  page: Page,
  testId: string,
): Promise<{ name: string; ms: number; easing: string }> {
  return page.getByTestId(testId).evaluate((el) => {
    const style = getComputedStyle(el);
    const raw = style.animationDuration.trim();
    const ms = raw.endsWith('ms') ? Number.parseFloat(raw) : Number.parseFloat(raw) * 1000;
    return { name: style.animationName, ms, easing: style.animationTimingFunction };
  });
}

test.beforeEach(({ page }) => {
  const view = page.viewportSize();
  test.skip(view !== null && view.height > view.width, 'Upright only proves the rotate card.');
});

test('first page to game hands over under the veil', async ({ page }) => {
  test.setTimeout(120_000);
  await seed(page);
  await page.goto('/#title');
  const play = page.getByRole('button', { name: 'Play', exact: true });
  await expect(play).toBeVisible({ timeout: 30_000 });
  /* The player's raccoon stands in the right half once its model has drawn. */
  await expect(page.getByTestId('title-raccoon').locator('canvas')).toBeVisible({
    timeout: 30_000,
  });
  await page.waitForTimeout(6000);
  await shoot(page, 'title');

  await play.click();
  /* The veil rises over the title as the screens swap… */
  await expect(page.getByTestId('flow-veil')).toBeAttached();
  /* …the world mounts behind the reveal veil, which then lifts away. */
  await expect(page.getByTestId('play-screen')).toBeAttached({ timeout: 60_000 });
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.getByTestId('flow-veil')).toHaveCount(0);
  await page.waitForTimeout(2500);
  await shoot(page, 'game');
});

test('game to phone eases in and out on the motion tokens', async ({ page }) => {
  test.setTimeout(120_000);
  await seed(page);
  await page.goto('/#play');
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 30_000 });

  const enter = await token(page, '--motion-enter');
  const exit = await token(page, '--motion-exit');
  const easeEnter = await token(page, '--ease-enter');
  const easeExit = await token(page, '--ease-exit');

  await page.getByTestId('phone-key').first().click();
  const opening = await motionOf(page, 'phone');
  expect(opening.name).toContain('phoneIn');
  expect(opening.ms).toBe(Number.parseFloat(enter));
  expect(opening.easing).toBe(easeEnter);

  await page.waitForTimeout(600);
  await shoot(page, 'phone');

  /*
   * Pressed, then caught by a mutation observer inside the page the moment
   * the phone takes its leaving class: the exit is 180 ms, shorter than a
   * frame of a large software-rendered viewport, so polling can miss it.
   */
  const watching = page.evaluate(
    () =>
      new Promise<{ name: string; ms: number; easing: string }>((resolve) => {
        const phone = document.querySelector('[data-testid="phone"]');
        if (phone === null) return;
        const observer = new MutationObserver(() => {
          const style = getComputedStyle(phone);
          if (!style.animationName.includes('phoneOut')) return;
          observer.disconnect();
          const raw = style.animationDuration.trim();
          const ms = raw.endsWith('ms') ? Number.parseFloat(raw) : Number.parseFloat(raw) * 1000;
          resolve({ name: style.animationName, ms, easing: style.animationTimingFunction });
        });
        observer.observe(phone, { attributes: true, attributeFilter: ['class'] });
      }),
  );
  await page.getByTestId('phone-close').click();
  const closing = await watching;
  expect(closing?.name).toContain('phoneOut');
  expect(closing?.ms).toBe(Number.parseFloat(exit));
  expect(closing?.easing).toBe(easeExit);
  /* An exit is always quicker than its entrance. */
  expect(Number.parseFloat(exit)).toBeLessThan(Number.parseFloat(enter));
  await expect(page.getByTestId('phone')).toHaveCount(0);

  /* Every icon drawn on the game screen belongs to the family. */
  const strays = await page.evaluate(
    () => document.querySelectorAll('svg.lucide:not([data-icon="family"])').length,
  );
  expect(strays).toBe(0);
});

test('story card, stage and decision wear the family', async ({ page }) => {
  test.setTimeout(180_000);
  /* A save with chapter one's first two missions done, so the tab is on offer. */
  const story = JSON.stringify({
    version: 1,
    active: null,
    done: ['c1-key-and-note', 'c1-fridge'],
    owed: [],
    paid: ['c1-key-and-note', 'c1-fridge'],
    flags: [],
    choices: {},
    trust: {},
  });
  await seed(page);
  await page.addInitScript(
    `window.localStorage.setItem('roomate.story.v1', ${JSON.stringify(story)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 30_000 });

  await page.getByTestId('go-key').click();
  await page.getByTestId('go-to-late-shelf').click();
  const offer = page.getByTestId('story-offer');
  await expect(offer).toHaveAttribute('data-mission', 'c1-tab', { timeout: 60_000 });
  await page.waitForTimeout(800);
  await shoot(page, 'story-offer');

  await offer.click();
  await expect(page.getByTestId('story-title')).toBeVisible();
  await expect(page.getByTestId('story-skip-scene')).toBeVisible();
  await page.waitForTimeout(700);
  await shoot(page, 'story-title');

  const stage = page.getByTestId('story-stage');
  for (let i = 0; i < 12; i += 1) {
    if ((await stage.getAttribute('data-stage')) === 'decision') break;
    await stage.click({ position: { x: 200, y: 160 } });
    await page.waitForTimeout(150);
  }
  await expect(page.getByTestId('story-decision')).toBeVisible();
  await page.waitForTimeout(500);
  await shoot(page, 'story-decision');

  /* Every choice on the stage is a family row: v2's row surface and corner. */
  const option = page.locator('[data-testid^="story-option-"]').first();
  const radius = await option.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  expect(radius).toBe(await token(page, '--radius-m'));
});
