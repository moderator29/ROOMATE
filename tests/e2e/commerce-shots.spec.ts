/**
 * Glasswharf, Forkyard and the two showrooms, by day and by night.
 *
 * Every vantage is shot at the size the project runs at, once at one in the
 * afternoon and once at nine at night, with a close crop of the middle of
 * the frame where the signs and counters are. Forkyard is then ordered from
 * for real: the prompt, the menu, the count, the pay button, and the coins
 * leaving the purse only when the till has answered.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/commerce';
/** Shots are JPEG (coordinator, 14 December); frames wider than 1280 are scaled down after. */
const JPEG_QUALITY = 84;

/** A player past the welcome, with the sound off. */
const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 3,
  xp: 320,
  settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'auto', reducedMotion: false },
  stats: { daysSurvived: 4, choresDone: 11, rentPaid: 1, snacksStolen: 6 },
  build: { height: 1.06, girth: 1.08 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

const VANTAGES = [
  'glasswharf',
  'glasswharf-fronts',
  'forkyard',
  'forkyard-counter-0',
  'keyturn',
  'short-lease-glasswharf',
];
const LIGHTS = [
  { name: 'day', hours: 13 },
  { name: 'night', hours: 21 },
] as const;

async function arrive(page: Page, at: string, hours: number, wide = false): Promise<string | null> {
  /* `zoom=wide` holds the dollhouse framing, so the fascias are in frame. */
  await page.goto(`/?at=${at}&hours=${String(hours)}${wide ? '&zoom=wide' : ''}&debug=1#play`);
  await page.waitForSelector('canvas', { timeout: 180_000 });
  await expect
    .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
      timeout: 120_000,
    })
    .not.toBeNull();
  await page.waitForTimeout(9000);
  return page.getAttribute('[data-testid=play-screen]', 'data-place');
}

test('commerce places by day and night, and an order at a Forkyard till', async ({ page }) => {
  test.setTimeout(1_200_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(viewport.width)}x${String(viewport.height)}`;
  await mkdir(OUT, { recursive: true });

  let errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    /* Solo: no game server is running, so its socket is refused by design. */
    const text = message.text();
    if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) errors.push(text);
  });
  await page.addInitScript(
    `if (!window.sessionStorage.getItem('seeded')) { window.sessionStorage.setItem('seeded', '1'); window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))}); }`,
  );

  const seen: { at: string; light: string; place: string | null; errors: string[] }[] = [];
  for (const at of VANTAGES) {
    for (const light of LIGHTS) {
      errors = [];
      const place = await arrive(page, at, light.hours);
      seen.push({ at, light: light.name, place, errors: [...errors] });
      await page.screenshot({
        path: `${OUT}/${at}-${light.name}-${size}.jpg`,
        quality: JPEG_QUALITY,
      });
      const w = Math.round(viewport.width / 2);
      const h = Math.round(viewport.height / 2);
      await page.screenshot({
        path: `${OUT}/${at}-${light.name}-${size}-crop.jpg`,
        quality: JPEG_QUALITY,
        clip: { x: Math.round(w / 2), y: Math.round(h / 3), width: w, height: h },
      });
    }
  }

  /* The fronts and the counters, wide enough to read the signs. */
  for (const at of ['glasswharf-fronts', 'forkyard']) {
    for (const light of LIGHTS) {
      errors = [];
      const place = await arrive(page, at, light.hours, true);
      seen.push({ at: `${at}-wide`, light: light.name, place, errors: [...errors] });
      await page.screenshot({
        path: `${OUT}/${at}-wide-${light.name}-${size}.jpg`,
        quality: JPEG_QUALITY,
      });
    }
  }

  /* The order, at the first counter, by day. */
  await arrive(page, 'forkyard-counter-0', 13);
  const prompt = page.getByTestId('order-prompt');
  await expect(prompt).toBeVisible({ timeout: 30_000 });
  await expect(prompt).toHaveAttribute('data-open', 'yes');
  await page.screenshot({ path: `${OUT}/order-prompt-${size}.jpg`, quality: JPEG_QUALITY });
  await prompt.click();
  const panel = page.getByTestId('order-panel');
  await expect(panel).toBeVisible();
  const first = panel.locator('[data-testid^=menu-]').first();
  await first.click();
  await page.getByRole('button', { name: 'One more' }).click();
  await expect(page.getByTestId('order-count')).toHaveText('2');
  await page.screenshot({ path: `${OUT}/order-panel-${size}.jpg`, quality: JPEG_QUALITY });
  await page.getByTestId('order-pay').click();
  await expect(page.getByTestId('order-line')).toContainText('Order in', { timeout: 15_000 });
  await expect(page.getByTestId('toast-host')).toContainText('paid');
  await page.screenshot({ path: `${OUT}/order-paid-${size}.jpg`, quality: JPEG_QUALITY });
  const purse = await page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    return raw === null ? -1 : (JSON.parse(raw) as { coinsMinor: number }).coinsMinor;
  });
  expect(purse).toBeLessThan(PROFILE.coinsMinor);

  await writeFile(
    `${OUT}/commerce-${size}.json`,
    `${JSON.stringify({ size, seen, purse }, null, 2)}\n`,
  );
  for (const record of seen) expect(record.errors, `${record.at} ${record.light}`).toEqual([]);
  for (const record of seen) expect(record.place, record.at).not.toBeNull();
});
