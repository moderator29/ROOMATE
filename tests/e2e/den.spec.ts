/**
 * The Den, the Mileposts and the Lights Out card: behaviour first, then the
 * screenshots at the five sizes in CLAUDE.md section 3.
 *
 * Behaviour, not appearance, is what the first half proves: a setting that
 * is still set after a reload, light that actually changes the colours on
 * screen, text size that actually changes the text, hints that come back,
 * and a card that lands once at the end of a day and never twice.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/laneF';

const PROFILE_KEY = 'roomate.profile.v2';
const DAYS_KEY = 'roomate.days.v1';

/** A player who has lived here a while, so the Den has something to draw. */
const SEEDED_PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  xp: 640,
  handle: 'tinroof',
  blurb: 'Pays rent late, washes up early',
  streak: { days: 5, best: 5, lastDay: 4 },
  counters: { coinsEarned: 4200, friendsMade: 1, placesVisited: 2 },
  lightsOutDay: 0,
  settings: {
    masterVolume: 0.9,
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
    haptics: true,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
    theme: 'night',
    music: true,
    sound: true,
    nameplates: true,
    lightsOut: true,
    whoCanSend: 'anyone',
    whoCanAsk: 'friends',
  },
  stats: { daysSurvived: 5, choresDone: 12, rentPaid: 1, snacksStolen: 2 },
  build: { height: 1.06, girth: 1.08 },
  welcome: { done: [], skipped: true },
  coached: true,
};

/** One finished day, as the flat's own watcher would have written it. */
const SEEDED_DAY = {
  day: 5,
  score: 68,
  grade: 'B',
  line: 'Nothing broke.',
  choresDone: 3,
  cleanliness: 62,
  balanceStart: 40_000,
  balanceEnd: 52_000,
  purseEarned: 900,
  rentPaid: false,
  daysUntilRent: 4,
  lowestNeed: 'hunger',
  lowestNeedValue: 41,
  mates: [],
  ledger: [
    { minute: 540, label: 'A chore, done', amount: 4500 },
    { minute: 900, label: 'Instant noodles', amount: -1200 },
  ],
};

/**
 * Put a player in storage before the first load, and only then.
 *
 * The script runs on every navigation, a reload included, so it writes only
 * when there is nothing there. Seeding on every load would hand the player
 * their starting profile back after a reload, and every test here that
 * proves something survived one would pass while proving nothing.
 */
async function seed(page: Page, profile: object = SEEDED_PROFILE, days: object[] = []): Promise<void> {
  const one = JSON.stringify(JSON.stringify(profile));
  const week = JSON.stringify(JSON.stringify(days));
  await page.addInitScript(
    `if (window.localStorage.getItem('${PROFILE_KEY}') === null) {` +
      `window.localStorage.setItem('${PROFILE_KEY}', ${one});` +
      `window.localStorage.setItem('${DAYS_KEY}', ${week});` +
      `}`,
  );
}

/** What the browser actually painted, so a token swap can be proved. */
async function paintedBackground(page: Page): Promise<string> {
  return page.evaluate<string>('getComputedStyle(document.body).backgroundColor');
}

async function rootFontSize(page: Page): Promise<string> {
  return page.evaluate<string>('getComputedStyle(document.documentElement).fontSize');
}

test.describe('the Den', () => {
  test.setTimeout(120_000);

  test('keeps a setting through a reload', async ({ page }) => {
    await seed(page);
    await page.goto('/#den');
    await expect(page.getByTestId('den-screen')).toBeVisible();

    await page.getByTestId('den-choice-textSize').click();
    await page.getByTestId('den-option-textSize-larger').click();
    await expect(page.getByTestId('den-choice-textSize-value')).toHaveText('Largest');

    await page.reload();
    await expect(page.getByTestId('den-screen')).toBeVisible();
    await expect(page.getByTestId('den-choice-textSize-value')).toHaveText('Largest');
  });

  test('text size actually changes the size of the text', async ({ page }) => {
    await seed(page);
    await page.goto('/#den');
    await expect(page.getByTestId('den-screen')).toBeVisible();
    const before = await rootFontSize(page);

    await page.getByTestId('den-choice-textSize').click();
    await page.getByTestId('den-option-textSize-larger').click();
    await expect(page.getByTestId('den-choice-textSize-value')).toHaveText('Largest');

    const after = await rootFontSize(page);
    expect(parseFloat(after)).toBeGreaterThan(parseFloat(before));
  });

  test('light changes the colours on screen, both ways', async ({ page }) => {
    await seed(page);
    await page.goto('/#den');
    await expect(page.getByTestId('den-screen')).toBeVisible();
    const night = await paintedBackground(page);

    await page.getByTestId('den-choice-theme').click();
    await page.getByTestId('den-option-theme-day').click();
    await expect(page.getByTestId('den-choice-theme-value')).toHaveText('Always day');
    const day = await paintedBackground(page);
    expect(day).not.toBe(night);

    await page.getByTestId('den-choice-theme').click();
    await page.getByTestId('den-option-theme-night').click();
    expect(await paintedBackground(page)).toBe(night);
  });

  test('refuses a handle the wallet could not reach, and keeps a good one', async ({ page }) => {
    await seed(page);
    await page.goto('/#den');
    await page.getByTestId('den-open-username').click();
    await expect(page.getByTestId('den-handle-sheet')).toBeVisible();

    await page.getByTestId('den-handle-field').fill('no');
    await page.getByTestId('den-handle-save').click();
    await expect(page.getByTestId('den-handle-sheet')).toBeVisible();
    await expect(page.getByText('That is not a handle this game can reach.')).toBeVisible();

    await page.getByTestId('den-handle-field').fill('gutter-cat');
    await page.getByTestId('den-handle-save').click();
    await expect(page.getByTestId('den-handle-sheet')).toBeHidden();
    await expect(page.getByTestId('den-handle')).toHaveText('gutter-cat');

    await page.reload();
    await expect(page.getByTestId('den-handle')).toHaveText('gutter-cat');
  });

  test('brings the hints back', async ({ page }) => {
    await seed(page);
    await page.goto('/#den');
    await expect(page.getByTestId('den-screen')).toBeVisible();
    expect(await page.evaluate(`JSON.parse(window.localStorage.getItem('${PROFILE_KEY}')).coached`)).toBe(
      true,
    );

    await page.getByTestId('den-do-hints').click();
    expect(await page.evaluate(`JSON.parse(window.localStorage.getItem('${PROFILE_KEY}')).coached`)).toBe(
      false,
    );
    await expect(page.getByText('The hints will teach you again in the flat.')).toBeVisible();
  });

  test('asks twice before it deletes a raccoon', async ({ page }) => {
    await seed(page);
    await page.goto('/#den');
    await page.getByTestId('den-do-wipe').click();
    await expect(page.getByTestId('den-ask-wipe')).toBeVisible();
    await page.getByTestId('den-do-wipe-go').click();
    await expect(page.getByTestId('den-ask-again-wipe')).toBeVisible();
    // Backing out of the second question changes nothing.
    await page.getByTestId('den-do-wipe-keep-2').click();
    await expect(page.getByTestId('den-handle')).toHaveText('tinroof');
  });

  test('draws the road already walked', async ({ page }) => {
    await seed(page);
    await page.goto('/#mileposts');
    await expect(page.getByTestId('mileposts-screen')).toBeVisible();
    await expect(page.getByTestId('milepost-first-day')).toBeVisible();
    await expect(page.getByTestId('mileposts-ahead')).toBeVisible();
  });
});

test.describe('Lights Out', () => {
  test.setTimeout(120_000);

  test('lands once at the end of a day, and not again', async ({ page }) => {
    await seed(page, SEEDED_PROFILE, [SEEDED_DAY]);
    await page.goto('/#home');
    const card = page.getByTestId('lights-out');
    await expect(card).toBeVisible();
    await expect(page.getByTestId('lights-out-chores')).toBeVisible();

    await page.getByTestId('lights-out-close').click();
    await expect(card).toBeHidden();

    await page.reload();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await expect(card).toBeHidden();
  });

  test('stays away once the Den switches it off', async ({ page }) => {
    await seed(page, { ...SEEDED_PROFILE, settings: { ...SEEDED_PROFILE.settings, lightsOut: false } }, [
      SEEDED_DAY,
    ]);
    await page.goto('/#home');
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await expect(page.getByTestId('lights-out')).toBeHidden();
  });
});

test.describe('the Den, at every size', () => {
  test.setTimeout(120_000);

  test('draws with a clean console', async ({ page }, testInfo) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    testInfo.annotations.push({ type: 'size', description: size });
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));

    await seed(page);
    await page.goto('/#den');
    await expect(page.getByTestId('den-screen')).toBeVisible();
    // The Den draws the live raccoon: the model has to land before the shutter.
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/den-${size}.png`, fullPage: true });

    await page.getByTestId('den-choice-theme').click();
    await page.getByTestId('den-option-theme-day').click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/den-day-${size}.png`, fullPage: true });
    await page.getByTestId('den-choice-theme').click();
    await page.getByTestId('den-option-theme-night').click();

    await page.getByTestId('den-choice-quality').click();
    await expect(page.getByTestId('den-picker-quality')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/den-picker-${size}.png` });
    await page.keyboard.press('Escape');

    await page.getByTestId('den-open-username').click();
    await expect(page.getByTestId('den-handle-sheet')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/den-handle-${size}.png` });
    await page.keyboard.press('Escape');

    await page.goto('/#mileposts');
    await expect(page.getByTestId('mileposts-screen')).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/mileposts-${size}.png`, fullPage: true });

    await page.evaluate(
      `window.localStorage.setItem('${DAYS_KEY}', ${JSON.stringify(JSON.stringify([SEEDED_DAY]))})`,
    );
    // A hash change is not a load, and the week is read from storage at
    // load, so the card needs a real one before it can see the day.
    await page.goto('/#home');
    await page.reload();
    await expect(page.getByTestId('lights-out')).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/lights-out-${size}.png` });

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });
});
