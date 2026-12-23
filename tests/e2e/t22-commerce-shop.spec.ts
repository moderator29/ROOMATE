/**
 * The shop view: a counter, a keeper and real shelves, at the playing sizes.
 *
 * Stills wait for the keeper to be standing there and for the goods in view
 * to be on their shelves, never for a number of seconds.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = process.env['STILLS_OUT'] ?? 'docs/screens/t22-commerce/after';
const SLOW = 60_000;

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 4_200,
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
};

const FLAT = {
  clock: { day: 4, minuteOfDay: 18 * 60 },
  household: {
    balance: 25_000,
    cleanliness: 70,
    rentPaidThroughDay: 0,
    choresDone: 2,
    lateFeesMinor: 0,
  },
  needs: { hunger: 38, energy: 60, hygiene: 60, social: 50, sanity: 65 },
};

async function openShop(page: Page, coinsMinor = PROFILE.coinsMinor): Promise<void> {
  await page.addInitScript(
    ([profile, flat]) => {
      if (window.sessionStorage.getItem('seeded') !== null) return;
      window.sessionStorage.setItem('seeded', '1');
      window.localStorage.setItem('roomate.profile.v2', profile ?? '');
      window.localStorage.setItem('roomate.flat.v1', flat ?? '');
    },
    [JSON.stringify({ ...PROFILE, coinsMinor }), JSON.stringify(FLAT)],
  );
  await page.goto('/#shop');
  await drawn(page);
}

/** He is behind the counter, and every shelf in view has its goods and its wood. */
async function drawn(page: Page): Promise<void> {
  await expect(page.locator('[data-testid="shop-counter"] [data-ready="true"]')).toBeVisible({
    timeout: SLOW,
  });
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const seen = (one: Element): boolean => {
            const box = one.getBoundingClientRect();
            return box.top < window.innerHeight && box.bottom > 0;
          };
          return [...document.querySelectorAll('[data-art],[data-wood]')].filter(
            (one) =>
              seen(one) &&
              (one.getAttribute('data-art') === 'loading' ||
                one.getAttribute('data-wood') === 'loading'),
          ).length;
        }),
      { timeout: SLOW },
    )
    .toBe(0);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

const SIZES = (process.env['SHOP_SIZES'] ?? '390x844,360x740,844x390,820x1180,1180x820,1440x900')
  .split(',')
  .map((size) => size.split('x').map(Number) as [number, number]);

for (const [width, height] of SIZES) {
  test(`the shop at ${String(width)}x${String(height)}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-upright', 'Sizes are set here, once.');
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await mkdir(OUT, { recursive: true });
    await page.setViewportSize({ width, height });
    await openShop(page);
    const shoot = (name: string): Promise<Buffer> =>
      page.screenshot({
        path: `${OUT}/${name}-${String(width)}x${String(height)}.jpg`,
        type: 'jpeg',
        quality: 88,
      });
    await expect(page.getByTestId('shop-keeper-line')).toBeVisible();
    await page.waitForTimeout(700);
    await shoot('shop');
    /* A thing's shade reaches past it, and once took its neighbour's taps. */
    await page.getByRole('tab', { name: 'For the flat' }).click();
    await expect(page.getByTestId('shop-buy-laundry-basket')).toBeVisible();
    expect(
      await page.locator('[data-testid^="shop-buy-"]').evaluateAll((goods) =>
        goods
          .filter((good) => {
            good.scrollIntoView({ block: 'center', inline: 'center' });
            const box = good.getBoundingClientRect();
            const hit = document.elementFromPoint(
              box.left + box.width / 2,
              box.top + box.height / 2,
            );
            return hit === null || !good.contains(hit);
          })
          .map((good) => good.getAttribute('data-testid')),
      ),
    ).toEqual([]);
    await page.getByRole('tab').first().click();
    if (width === 390 && process.env['SHOP_FRAMES'] !== undefined) {
      await page.getByTestId('shop-buy-tinned-fish').scrollIntoViewIfNeeded();
      await page.getByTestId('shop-buy-tinned-fish').click();
      /* The shelf's half of a tap: up, over and down again, held at each. */
      const picked = page.locator('[data-testid="shop-item-tinned-fish"] img').last();
      for (const ms of [90, 180, 420]) {
        await picked.evaluate((thing, at) => {
          for (const one of thing.getAnimations()) {
            one.pause();
            one.currentTime = at;
          }
        }, ms);
        await shoot(`tap-${String(ms)}`);
      }
      await picked.evaluate((thing) => {
        for (const one of thing.getAnimations()) one.finish();
      });
      /* Held still from its first moment, so a software-drawn frame catches the flight. */
      await page.evaluate(`{
        const play = Element.prototype.animate;
        Element.prototype.animate = function (...asked) {
          const one = play.apply(this, asked);
          if (this.getAttribute('data-testid') === 'shop-flight') one.pause();
          return one;
        };
      }`);
      await page.getByTestId('shop-confirm').click();
      const flight = page.getByTestId('shop-flight');
      await expect(flight).toBeAttached();
      for (const share of [0.12, 0.4, 0.62, 0.86]) {
        await flight.evaluate((thing, at) => {
          for (const one of thing.getAnimations()) {
            one.currentTime = Number(one.effect?.getComputedTiming().duration ?? 0) * at;
          }
        }, share);
        await shoot(`flight-${String(share * 100)}`);
      }
      await flight.evaluate((thing) => {
        for (const one of thing.getAnimations()) one.finish();
      });
      await expect(flight).toHaveCount(0);
      await shoot('sold');
      /* A second tin on a held clock, let go a little at a time: the purse counting down. */
      await page.clock.install();
      await page.clock.pauseAt(Date.now() + 60_000);
      await page.getByTestId('shop-confirm').click();
      const paid = Number(await page.getByTestId('shop-purse').innerText());
      const seen = [paid];
      for (const at of [1, 2, 3, 4]) {
        await page.clock.runFor(at === 4 ? 700 : 90);
        seen.push(Number(await page.getByTestId('shop-purse').innerText()));
        await shoot(`count-${String(at)}`);
      }
      await page.clock.resume();
      expect(seen.at(-1)).toBe(6);
      expect([...seen].sort((a, b) => b - a)).toEqual(seen);
      await page.getByRole('tab', { name: 'For the flat' }).click();
      await drawn(page);
      await page.getByTestId('shop-buy-laundry-basket').click();
      for (let at = 0; at < 4; at += 1) await shoot(`refused-${String(at)}`);
      await page.waitForTimeout(900);
      await shoot('shop-flat');
    }
    expect(errors, errors.join(' | ')).toEqual([]);
  });
}

test('nothing leaves the counter until the purse has said yes, and a refusal moves nothing', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'phone-upright', 'Once.');
  test.setTimeout(150_000);
  await openShop(page);
  /* A device that will not save: the purse says no. */
  await page.evaluate(`{
    const keep = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'roomate.things.v1' && !window.allowed) throw new Error('full');
      keep.call(this, key, value);
    };
  }`);
  await page.getByTestId('shop-confirm').click();
  await expect(page.getByTestId('shop-till-failure')).toBeVisible();
  await expect(page.getByTestId('shop-confirm')).toHaveText('Try again');
  await expect(page.getByTestId('shop-purse')).toHaveText('42');
  await expect(page.getByTestId('shop-flight')).toHaveCount(0);

  /* The same press again, once it will: one charge, and the purse counts down. */
  await page.evaluate(() => {
    Object.assign(window, { allowed: true });
  });
  await page.getByTestId('shop-confirm').click();
  await expect(page.getByTestId('shop-purse')).toHaveText('7');
  await expect(page.getByTestId('shop-held')).toHaveText('1 in your bag');
  await expect(page.getByTestId('shop-till-failure')).toHaveCount(0);
  await expect(page.getByTestId('shop-flight')).toHaveCount(0, { timeout: SLOW });
});

test('with less motion asked for, the shop is still and still sells', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'Once.');
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openShop(page);
  await page.getByTestId('shop-confirm').click();
  await expect(page.getByTestId('shop-purse')).toHaveText('7');
  await expect(page.getByTestId('shop-held')).toHaveText('1 in your bag');
  await expect(page.getByTestId('shop-flight')).toHaveCount(0, { timeout: SLOW });
});
