/**
 * The screens make a noise too.
 *
 * The founder, 10 December: *"Don't forget sounds and story mode in all
 * areas and flow."* The flat was already loud — beds, room tones, scattered
 * life, a voice for every verb — but half the game happens on a screen, and
 * the Larder, the pay slip, the kerb and the forecourt were silent. Not
 * because a control should make a noise (it must not, by the 9 December
 * ruling) but because the *thing that happens* should: food goes in the
 * chiller, a pot is plated up, a cab door shuts.
 *
 * So this spec refuses to assert about tables. It drives a real browser,
 * unlocks the audio with the Play button the way a phone makes you, and
 * reads the bus's own state through `?debug=1` — the same probe
 * `sound.spec.ts` uses. It asks for the *named* sound rather than a bigger
 * play count, because the flat scatters ambience of its own the whole time
 * and a count would pass on a floorboard.
 *
 * What it cannot prove: that any of it sounds good. There are no speakers
 * on a test runner.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { throughTheDoor } from './helpers/frontDoor.ts';

const OUT = 'docs/screens/flow-sound';

/** A returning player with a full purse, so no screen stops to teach. */
const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 500_000,
  xp: 120,
  stats: { daysSurvived: 2, choresDone: 4, rentPaid: 0, snacksStolen: 0 },
  build: { height: 1.06, girth: 1.08 },
  coached: true,
  welcome: { done: [], skipped: true },
};

/** The shape `bus.ts` hangs off the window under `?debug=1`. */
interface Probe {
  unlocked: boolean;
  playing: string[];
  played: number;
}

async function probe(page: Page): Promise<Probe> {
  await page.waitForFunction('typeof window.__roomateAudio === "function"', null, {
    timeout: 20_000,
  });
  const value: unknown = await page.evaluate('window.__roomateAudio()');
  if (typeof value !== 'object' || value === null) throw new Error('no audio probe on the page');
  return value as Probe;
}

function upright(page: Page): boolean {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  return viewport.height > viewport.width;
}

/**
 * Start at the title, press Play, and land in the flat with the audio
 * unlocked — then step across to a screen *without reloading*, because a
 * reload locks the audio again and no automated click can unlock it twice.
 */
async function openUnlocked(page: Page, hash: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(`
    window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
    window.localStorage.removeItem('roomate.larder.v2');
    window.localStorage.removeItem('roomate.things.v1');
    window.localStorage.removeItem('roomate.audio');
  `);
  await page.goto('/?debug=1&larder=cooker#title');
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
  await throughTheDoor(page);
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
  await expect.poll(async () => (await probe(page)).unlocked, { timeout: 20_000 }).toBe(true);
  await page.evaluate(`window.location.hash = ${JSON.stringify(hash)}`);
  return errors;
}

/** Was this sound heard in the couple of seconds after an action? */
async function heard(page: Page, sound: string): Promise<void> {
  await expect
    .poll(async () => (await probe(page)).playing.includes(sound), {
      /*
       * Generous, because this container renders in software and four
       * viewports can be running at once: the sound is named, so a long
       * window cannot pass on something else. Nothing in the flat's
       * scattered life shares a name with a kitchen sound.
       */
      timeout: 15_000,
      intervals: [80, 80, 80, 120, 120, 200, 200, 400, 400, 800, 800, 1_600, 1_600],
    })
    .toBe(true);
}

/** Wait until the screen has stopped answering: no toast left on it. */
async function waitForQuietToasts(page: Page): Promise<void> {
  await expect(page.getByTestId('toast-host').locator('> *')).toHaveCount(0, { timeout: 30_000 });
}

test.describe.configure({ mode: 'serial' });

/** Buy one of the first suggestion for a kind of food, from the list tab. */
async function buyFor(page: Page, tag: string, times = 1): Promise<void> {
  await page.getByTestId('larder-tab-list').click();
  const panel = page.getByTestId(`buy-${tag}`);
  await expect(panel).toBeVisible();
  const first = panel.locator('[data-testid^="buy-item-"]').first();
  for (let bought = 0; bought < times; bought += 1) await first.click();
}

/** Shopping, put away, cooked: the state the kitchen's sounds happen in. */
async function shopAndStore(page: Page): Promise<void> {
  await buyFor(page, 'starch');
  await buyFor(page, 'veg', 2);
  await buyFor(page, 'flavour');
  await page.getByTestId('larder-tab-stock').click();
  await expect(page.getByTestId('larder-bag')).toBeVisible();
}

test.describe('the flows outside the flat are audible', () => {
  test.setTimeout(240_000);

  test('the kitchen is heard at every step of the food loop', async ({ page }) => {
    test.skip(upright(page), 'The rotate card is over every screen on an upright phone.');
    const errors = await openUnlocked(page, '#larder');
    await expect(page.getByTestId('larder-screen')).toBeVisible({ timeout: 30_000 });
    await shopAndStore(page);

    // Shopping going away is the chiller door, borrowed from the flat's own
    // `raid` voice rather than written out a second time.
    await page.getByTestId('larder-putaway-all').click();
    await heard(page, 'fridgeOpen');

    // The toasts are the screen answering a thumb, and on a short phone
    // they sit over the tabs. Wait them out rather than click through one.
    await waitForQuietToasts(page);

    // The pot is heard for as long as the ring is on.
    await page.getByTestId('larder-tab-cook').click();
    const start = page.getByTestId('cook-pot-of-plenty');
    await expect(start).toBeEnabled({ timeout: 10_000 });
    await start.click();
    await expect(page.getByTestId('cook-sheet')).toBeVisible();
    await heard(page, 'kettle');
    await expect(page.getByTestId('cook-status')).toContainText(/pot of plenty/i, {
      timeout: 20_000,
    });

    // And it is not left simmering behind a closed sheet.
    await page.getByTestId('cook-close').click();
    await expect
      .poll(async () => (await probe(page)).playing.includes('kettle'), { timeout: 10_000 })
      .toBe(false);

    // A bowl eaten is crockery: `VERB_SOUND.eat`, the cooker's own voice.
    await page.getByTestId('larder-tab-stock').click();
    const eat = page.locator('[data-testid^="larder-eat-"]').first();
    await expect(eat).toBeVisible({ timeout: 10_000 });
    await eat.click();
    await heard(page, 'glass');

    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('the Larder photographed at every playing size', async ({ page }, info) => {
    test.skip(upright(page), 'The rotate card is over every screen on an upright phone.');
    const errors = await openUnlocked(page, '#larder');
    await expect(page.getByTestId('larder-screen')).toBeVisible({ timeout: 30_000 });
    await shopAndStore(page);
    await page.getByTestId('larder-putaway-all').click();
    /* Or the frame is a photograph of three notifications over a cupboard. */
    await waitForQuietToasts(page);
    await mkdir(OUT, { recursive: true });
    await page.screenshot({ path: `${OUT}/larder-${info.project.name}.png` });

    await page.getByTestId('larder-tab-cook').click();
    const start = page.getByTestId('cook-pot-of-plenty');
    await expect(start).toBeEnabled({ timeout: 10_000 });
    await start.click();
    await expect(page.getByTestId('cook-sheet')).toBeVisible();
    await expect(page.getByTestId('cook-pot')).toBeVisible();
    /* The sheet slides in; photographing it halfway shows a sheet that is
       half transparent and a pot nobody can read. */
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/cooking-${info.project.name}.png` });

    expect(errors, errors.join('\n')).toEqual([]);
  });
});
