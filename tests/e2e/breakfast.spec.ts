/**
 * A new raccoon's first morning, the whole of it: the scene, the question,
 * the errand to The Late Shelf with his own coins, and home with it. And the
 * page closed in the middle, at the question and on the way. One part to a
 * test, each begun from what the part before it leaves on the device.
 *
 * It starts with an empty browser, which no other spec does
 * (`HAD_BREAKFAST` in `playwright.config.ts`).
 */

import { expect, test, type Page } from '@playwright/test';

/* At one dot to a pixel: it is the morning that is checked here, not the drawing of it. */
test.use({ storageState: { cookies: [], origins: [] }, deviceScaleFactor: 1 });

/* `BREAKFAST_OPENS` is off: this page alone has it on (`state/firstMorning.ts`). */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(`localStorage.setItem('roomate.try.breakfast', 'on')`);
});

const SCENE = '[data-testid="showcase-on"]';
const ANSWERS = ['own-it', 'excuse', 'blame', 'amends'] as const;

function listen(page: Page): string[] {
  const said: string[] = [];
  page.on('pageerror', (error) => said.push(error.message));
  return said;
}

const saved = (page: Page, key: string): Promise<unknown> =>
  page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? 'null') as unknown, key);

/** The device as he left it: how far the morning had got, and which step of the errand is next. */
async function left(page: Page, breakfast: 'asked' | 'errand', step: number | null): Promise<void> {
  const flat = {
    clock: { day: 1, minuteOfDay: 8 * 60 + 12 },
    household: {
      balance: 25_000,
      cleanliness: 80,
      rentPaidThroughDay: 0,
      choresDone: 0,
      lateFeesMinor: 0,
    },
    needs: { hunger: 60, energy: 80, hygiene: 80, social: 70, sanity: 80 },
    comedy: {
      director: {
        seed: 7,
        rng: { seed: 7 },
        day: 1,
        firedToday: 0,
        quietUntil: 0,
        nextCheckAt: 0,
        lastFiredDay: {},
      },
      memory: { bits: [], nicknames: [], scars: [] },
      calledBackDay: 1,
      binHours: 0,
      fittings: [],
      at: null,
      breakfast,
    },
  };
  const story = {
    version: 1,
    active: step === null ? null : { id: 'c1-breakfast', step, count: 0, opened: true },
    done: [],
    owed: [],
    paid: [],
    flags: [],
    choices: {},
    trust: {},
  };
  await page.addInitScript(
    ([flatSave, storySave]) => {
      if (localStorage.getItem('roomate.flat.v1') !== null) return;
      localStorage.setItem('roomate.flat.v1', flatSave ?? '');
      localStorage.setItem('roomate.story.v1', storySave ?? '');
    },
    [JSON.stringify(flat), JSON.stringify(story)],
  );
}

/** The loading door has come, and gone. */
async function doorOpen(page: Page): Promise<void> {
  const door = page.getByTestId('game-reveal');
  await door.waitFor({ state: 'attached', timeout: 60_000 });
  await door.waitFor({ state: 'detached', timeout: 200_000 });
}

const once = (name: string): void => {
  test.skip(name !== 'phone-upright', 'a rule, checked once');
};

test('the first morning: the scene comes up by itself, and asks', async ({ page }, info) => {
  test.skip(!['phone-upright', 'phone-upright-small'].includes(info.project.name), 'upright');
  test.setTimeout(400_000);
  const said = listen(page);
  await page.goto('/#play');
  await expect(page.getByTestId('comedy-choice')).toBeVisible({ timeout: 200_000 });
  await expect(page.getByTestId('flat-coach')).toHaveCount(0);

  /* Four answers, each whole and on the screen. */
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  for (const kind of ANSWERS) {
    const key = page.getByTestId(`comedy-answer-${kind}`);
    await key.click({ trial: true });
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
  expect(said).toEqual([]);
});

test('closed at the question, it opens on it; answered, there is one next thing', async ({
  page,
}, info) => {
  once(info.project.name);
  test.setTimeout(300_000);
  await left(page, 'asked', null);
  await page.goto('/#play');
  await expect(page.locator(SCENE)).toHaveCount(1, { timeout: 200_000 });
  await expect(page.getByTestId('comedy-choice')).toBeVisible({ timeout: 200_000 });
  /* Nobody says it all again. */
  await expect(page.getByTestId('scene-line')).toHaveCount(0);

  await page.getByTestId('comedy-answer-amends').tap();

  /* One next thing, and no lesson before he walks. */
  await expect(page.locator(SCENE)).toHaveCount(0, { timeout: 150_000 });
  const pill = page.getByTestId('story-card');
  await expect(pill).toBeVisible({ timeout: 20_000 });
  await expect(pill).toContainText('Buy breakfast');
  await expect(page.getByTestId('flat-coach')).toHaveCount(0);
  await pill.tap();
  await expect(page.getByTestId('story-way')).toBeVisible();
});

test('closed on the errand, it opens on the errand, and the map loses nothing', async ({
  page,
}, info) => {
  once(info.project.name);
  test.setTimeout(400_000);
  await left(page, 'errand', 0);
  await page.goto('/#map');
  await page.waitForTimeout(4_000);
  await page.goto('/#play');
  await doorOpen(page);
  await expect(page.getByTestId('story-card')).toContainText('Buy breakfast');
  /* Long enough for a scene to open, if one were going to. */
  await page.waitForTimeout(3_000);
  await expect(page.locator(SCENE)).toHaveCount(0);
  expect(await saved(page, 'roomate.flat.v1')).toMatchObject({ comedy: { breakfast: 'errand' } });
});

test('cereal at The Late Shelf, with his own coins, and a word from Mirek', async ({
  page,
}, info) => {
  once(info.project.name);
  test.setTimeout(400_000);
  await left(page, 'errand', 0);
  await page.goto('/?at=corner-shop&debug=1#play');
  await doorOpen(page);
  await page.getByTestId('counter-prompt').tap({ timeout: 60_000 });
  const purse = page.getByTestId('counter-purse');
  const coins = async (): Promise<number> => Number((await purse.innerText()).replace(/\D/g, ''));
  const before = await coins();
  await page.getByTestId('stock-breakfast-cereal').tap();
  await page.getByTestId('counter-buy').tap();
  await expect(page.getByTestId('keeper-line')).toHaveText('Cereal. For 3B. Again.');
  const paid = before - (await coins());
  expect(paid).toBeGreaterThan(20);
  expect(paid).toBeLessThan(50);
  expect(await saved(page, 'roomate.story.v1')).toMatchObject({
    active: { id: 'c1-breakfast', step: 2 },
  });
});

test('home with it: one last word, once, and the story goes on', async ({ page }, info) => {
  once(info.project.name);
  test.setTimeout(400_000);
  await left(page, 'errand', 2);
  await page.goto('/#play');
  await expect(page.getByTestId('scene-line')).toContainText('Do not put your name on it.', {
    timeout: 250_000,
  });
  await expect(page.getByTestId('comedy-choice')).toHaveCount(0);
  await expect(page.locator(SCENE)).toHaveCount(0, { timeout: 90_000 });
  expect(await saved(page, 'roomate.story.v1')).toMatchObject({
    active: null,
    done: ['c1-breakfast'],
  });
});
