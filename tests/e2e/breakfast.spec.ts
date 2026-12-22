/**
 * A new raccoon's first morning, the whole of it: the scene, the question,
 * the errand to The Late Shelf with his own coins, and home with it. And the
 * page closed in the middle, at the question and on the way.
 *
 * It starts with an empty browser, which no other spec does
 * (`HAD_BREAKFAST` in `playwright.config.ts`).
 */

import { expect, test, type Page } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const SCENE = '[data-testid="showcase-on"]';
const ANSWERS = ['own-it', 'excuse', 'blame', 'amends'] as const;

function listen(page: Page): string[] {
  const said: string[] = [];
  page.on('pageerror', (error) => said.push(error.message));
  return said;
}

const saved = (page: Page, key: string): Promise<unknown> =>
  page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? 'null') as unknown, key);

/** Through the door and to the question. */
async function asked(page: Page): Promise<void> {
  await page.goto('/#play');
  await expect(page.getByTestId('comedy-choice')).toBeVisible({ timeout: 150_000 });
}

test('the first morning, from the door to breakfast on the table', async ({ page }, info) => {
  test.skip(
    !['phone-upright', 'phone-upright-small'].includes(info.project.name),
    'played upright',
  );
  test.setTimeout(600_000);
  const said = listen(page);
  await asked(page);
  /* No lesson and no key of the game's is up while it plays. */
  await expect(page.getByTestId('flat-coach')).toHaveCount(0);

  /* Four answers, each whole and on the screen. */
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  for (const kind of ANSWERS) {
    const key = page.getByTestId(`comedy-answer-${kind}`);
    const box = await key.boundingBox();
    if (box === null) throw new Error(`${kind} is not there`);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(await key.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(
      0,
    );
  }
  await page.getByTestId('comedy-answer-amends').tap();

  /* One next thing, at eight in the morning, and no lesson before he walks. */
  await expect(page.locator(SCENE)).toHaveCount(0, { timeout: 120_000 });
  const pill = page.getByTestId('story-card');
  await expect(pill).toBeVisible({ timeout: 20_000 });
  await expect(pill).toContainText('Buy breakfast');
  await expect(page.getByTestId('flat-coach')).toHaveCount(0);
  await pill.tap();
  await expect(page.getByTestId('story-way')).toBeVisible();
  await page.keyboard.press('Escape');

  /* At the counter, with his own coins, at the shop's price. */
  await page.goto('about:blank');
  await page.goto('/?at=corner-shop&debug=1#play');
  const counter = page.getByTestId('counter-prompt');
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 200_000 });
  await counter.tap({ timeout: 60_000 });
  const purse = page.getByTestId('counter-purse');
  const before = Number((await purse.innerText()).replace(/\D/g, ''));
  await page.getByTestId('stock-breakfast-cereal').tap();
  await page.getByTestId('counter-buy').tap();
  await expect(page.getByTestId('keeper-line')).toHaveText('Cereal. For 3B. Again.');
  const paid = before - Number((await purse.innerText()).replace(/\D/g, ''));
  expect(paid).toBeGreaterThan(20);
  expect(paid).toBeLessThan(50);
  expect(await saved(page, 'roomate.story.v1')).toMatchObject({
    active: { id: 'c1-breakfast', step: 2 },
  });

  /* Home with it: the last word, and only then the story's next. */
  await page.goto('about:blank');
  await page.goto('/#play');
  await expect(page.locator(SCENE)).toHaveCount(1, { timeout: 150_000 });
  await expect(page.getByTestId('comedy-choice')).toHaveCount(0);
  await expect(page.getByTestId('scene-line')).toContainText('Do not put your name on it.', {
    timeout: 60_000,
  });
  await expect(page.locator(SCENE)).toHaveCount(0, { timeout: 90_000 });
  expect(await saved(page, 'roomate.story.v1')).toMatchObject({
    active: null,
    done: ['c1-breakfast'],
  });
  expect(said).toEqual([]);
});

test('closed at the question, it comes back on the question; closed after it, on the errand', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'phone-upright', 'a rule, checked once');
  test.setTimeout(500_000);
  await asked(page);
  /* The flat writes itself down every so often. */
  await expect
    .poll(() => saved(page, 'roomate.flat.v1'), { timeout: 30_000 })
    .toMatchObject({ comedy: { breakfast: 'asked' } });
  await page.goto('about:blank');
  const since = Date.now();
  await asked(page);
  expect(await page.getByTestId('comedy-choice').getByRole('listitem').count()).toBe(4);
  test
    .info()
    .annotations.push({ type: 'back on it after', description: `${Date.now() - since} ms` });
  await page.getByTestId('comedy-answer-excuse').tap();
  await expect(page.locator(SCENE)).toHaveCount(0, { timeout: 120_000 });
  await expect
    .poll(() => saved(page, 'roomate.flat.v1'), { timeout: 30_000 })
    .toMatchObject({ comedy: { breakfast: 'errand' } });

  /* A look at the map loses nothing. */
  await page.goto('/#map');
  await page.waitForTimeout(3_000);
  await page.goto('/#play');
  await expect(page.getByTestId('story-card')).toContainText('Buy breakfast', { timeout: 150_000 });
  await expect(page.locator(SCENE)).toHaveCount(0);
  expect(await saved(page, 'roomate.flat.v1')).toMatchObject({ comedy: { breakfast: 'errand' } });
});
