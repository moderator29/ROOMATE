/**
 * The pill that feeds him: on the screen, under the thumb, and it works.
 *
 * It was once drawn off the bottom left corner of the phone, because one
 * element both placed itself and took a control's `position: relative`, and
 * whichever stylesheet landed last won. So it is measured twice here: as the
 * page loaded, and again after a late sheet has brought that rule once more,
 * as every place fetched on the way does.
 *
 * Then the whole errand, once, the way a player does it: walk up to the
 * counter, tap the pill, order, pay, and be less hungry.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';
import { walkTo, where } from './helpers/walk.ts';

const SIZES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 844, height: 390 },
] as const;

/** What a thumb is already using down there. */
const TAKEN = ['joystick', 'go-key', 'action-button'] as const;
/** The room a slow machine needs to build the food court from cold. */
const ARRIVES = 150_000;

const FLAT = {
  clock: { day: 4, minuteOfDay: 13 * 60 },
  household: {
    balance: 25_000,
    cleanliness: 70,
    rentPaidThroughDay: 0,
    choresDone: 2,
    lateFeesMinor: 0,
  },
  needs: { hunger: 38, energy: 60, hygiene: 60, social: 50, sanity: 65 },
};

async function atTheCounter(page: Page, stickSide: 'left' | 'right'): Promise<Locator> {
  const profile = {
    name: 'Scrapper',
    characterId: 'boss',
    created: true,
    coinsMinor: 125_000,
    settings: { stickSide, muted: true },
    welcome: { done: [], skipped: true },
    coached: true,
  };
  await page.addInitScript(
    ([saved, flat]) => {
      window.localStorage.setItem('roomate.profile.v2', saved ?? '');
      window.localStorage.setItem('roomate.flat.v1', flat ?? '');
    },
    [JSON.stringify(profile), JSON.stringify(FLAT)],
  );
  await page.goto('/?at=forkyard-counter-0&hours=13&debug=1#play');
  const pill = page.getByTestId('order-prompt');
  await expect(pill).toHaveAttribute('data-open', 'yes', { timeout: ARRIVES });
  await expect(page.getByTestId('scene-loading')).toHaveCount(0, { timeout: ARRIVES });
  /* The opening scene puts every button away until it is answered. */
  await answerAnyBeat(page, 20_000);
  await expect(pill).toBeVisible();
  return pill;
}

/** One more place arrives, and its stylesheet brings the control's own rule again. */
async function aLateSheetLands(pill: Locator): Promise<void> {
  await pill.evaluate((button) => {
    const reach = [...button.classList].find((name) => name.includes('reach'));
    if (reach === undefined) throw new Error('the pill is no longer a control with a reach');
    const late = document.createElement('style');
    late.textContent = `.${reach} { position: relative; }`;
    document.head.append(late);
  });
}

/**
 * What is wrong with where the pill stands, or nothing. Read in one go: a
 * comedy beat may put every button away between two questions.
 */
async function wrongWith(page: Page): Promise<string> {
  return page.evaluate((taken) => {
    const find = (id: string): Element | null => document.querySelector(`[data-testid="${id}"]`);
    const pill = find('order-prompt');
    if (pill === null || pill.closest('[inert]') !== null) return 'away';
    const own = pill.getBoundingClientRect();
    const at = `${String(own.x)},${String(own.y)} ${String(own.width)}x${String(own.height)}`;
    if (own.left < 0 || own.top < 0) return `off the top or the left: ${at}`;
    if (own.right > window.innerWidth || own.bottom > window.innerHeight) {
      return `off the right or the bottom: ${at}`;
    }
    if (own.height < 44) return `too small for a thumb: ${at}`;
    for (const id of taken) {
      const box = find(id)?.getBoundingClientRect();
      if (box === undefined || box.width === 0) continue;
      const clear =
        own.right <= box.left ||
        box.right <= own.left ||
        own.bottom <= box.top ||
        box.bottom <= own.top;
      if (!clear)
        return `over ${id}: ${at} [stick ${document.documentElement.dataset['stick'] ?? 'unset'}]`;
    }
    const hit = document.elementFromPoint(own.x + own.width / 2, own.y + own.height / 2);
    return pill.contains(hit) ? '' : `covered: ${at}`;
  }, TAKEN);
}

async function atEverySize(page: Page, pill: Locator, stick: string): Promise<void> {
  for (const order of ['as it loaded', 'after a late sheet']) {
    if (order !== 'as it loaded') await aLateSheetLands(pill);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      /* It rises into place, and everything moves when the phone is turned. */
      await expect
        .poll(() => wrongWith(page), {
          message: `${String(size.width)}x${String(size.height)}, stick ${stick}, ${order}`,
          timeout: 30_000,
        })
        .toBe('');
    }
  }
}

/** How full he is, as his own status key says it. */
async function hunger(page: Page): Promise<number> {
  const said = await page.getByTestId('hud-status-toggle').getAttribute('aria-label');
  return Number(/Hunger (\d+)/.exec(said ?? '')?.[1] ?? Number.NaN);
}

/* One pixel a pixel: this is about where things stand, on a machine that draws with its CPU. */
test.use({ hasTouch: true, deviceScaleFactor: 1 });

test.beforeEach(({ page: _ }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'Sizes are set here, once.');
  test.setTimeout(170_000);
});

test('the pill is under the thumb when the stick is on the left', async ({ page }) => {
  await atEverySize(page, await atTheCounter(page, 'left'), 'left');
});

test('he walks up to a counter, orders, pays and is fed', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize(SIZES[0]);
  const pill = await atTheCounter(page, 'left');

  /* Away from the till, where there is nothing to press, and back to it. */
  const till = await where(page);
  await page.keyboard.down('ArrowDown');
  await expect(pill).toHaveCount(0, { timeout: 20_000 });
  await page.keyboard.up('ArrowDown');
  await walkTo(page, till, 0.5);
  await expect(pill).toBeVisible();
  await page.screenshot({ path: 'test-results/order-pill-390x844.jpg', quality: 86 });

  const before = await hunger(page);
  expect(before).toBeGreaterThan(0);

  await pill.tap();
  await expect(page.getByTestId('order-panel')).toBeVisible();
  await page.locator('[data-testid="order-menu"] button').first().click();
  await page.getByTestId('order-pay').click();
  await expect(page.getByTestId('order-line')).toContainText('Eaten');
  await page.screenshot({ path: 'test-results/order-paid-390x844.jpg', quality: 86 });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('order-panel')).toHaveCount(0);

  await expect.poll(() => hunger(page), { timeout: 20_000 }).toBeGreaterThan(before + 10);
  await page.screenshot({ path: 'test-results/order-fed-390x844.jpg', quality: 86 });
  expect(errors, errors.join(' | ')).toEqual([]);
});

test('the pill is under the other thumb when the stick is on the right', async ({ page }) => {
  await atEverySize(page, await atTheCounter(page, 'right'), 'right');
});
