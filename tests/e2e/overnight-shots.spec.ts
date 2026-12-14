/**
 * The Overnight, the city hotel (Lane 27, `docs/design/LEISURE.md`):
 * photographed by day and by night at every playing size, and checked in
 * through the desk with the purse watched.
 *
 * Each vantage is a spot a player can walk to (`world/leisure/
 * overnightStands.ts`, dev only). The frames go to `docs/screens/lane27/`
 * with the draw calls and triangles beside them; nothing here claims a
 * frame rate.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/lane27';

/** A player past the welcome, with the sound off and coins for a night. */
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

interface Vantage {
  readonly file: string;
  readonly at: string;
  readonly hour: number;
}

const VANTAGES: readonly Vantage[] = [
  { file: 'front-day', at: 'the-overnight-front', hour: 13 },
  { file: 'lobby-day', at: 'the-overnight-lobby', hour: 15 },
  { file: 'desk-day', at: 'the-overnight', hour: 15 },
  { file: 'floor-9-day', at: 'the-overnight-9', hour: 12 },
  { file: 'room-904-day', at: 'the-overnight-904', hour: 13 },
  { file: 'roof-day', at: 'the-overnight-roof', hour: 14 },
  { file: 'roof-bar-day', at: 'the-overnight-terrace', hour: 14 },
  { file: 'front-night', at: 'the-overnight-front', hour: 21 },
  { file: 'lobby-night', at: 'the-overnight-lobby', hour: 21 },
  { file: 'roof-night', at: 'the-overnight-roof', hour: 21 },
];

async function counters(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => {
    const perf = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return {
      drawCalls: perf?.['drawCalls'] ?? -1,
      triangles: perf?.['triangles'] ?? -1,
    };
  });
}

async function open(page: Page, at: string, hour: number): Promise<void> {
  await page.goto(`/?at=${at}&debug=1&hour=${String(hour)}&hours=${String(hour)}#play`);
  await page.waitForSelector('canvas', { timeout: 180_000 });
  await expect
    .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
      timeout: 120_000,
    })
    .not.toBeNull();
  await page.waitForTimeout(9000);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
});

test('the Overnight by day and by night', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright shows the rotate card.');
  test.setTimeout(1_200_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await mkdir(OUT, { recursive: true });

  let errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    /* No game server runs beside a screenshot pass: playing offline is expected. */
    if (message.type() === 'error' && !message.text().includes('ERR_CONNECTION_REFUSED')) {
      errors.push(message.text());
    }
  });

  const seen: Record<string, unknown>[] = [];
  for (const vantage of VANTAGES) {
    errors = [];
    await open(page, vantage.at, vantage.hour);
    const place = await page.getAttribute('[data-testid=play-screen]', 'data-place');
    seen.push({ ...vantage, place, ...(await counters(page)), errors: [...errors] });
    await page.screenshot({ path: `${OUT}/${vantage.file}-${size}.jpg` });
  }
  await writeFile(`${OUT}/overnight-${size}.json`, `${JSON.stringify({ size, seen }, null, 2)}\n`);
  for (const frame of seen) expect(frame['errors'], String(frame['file'])).toEqual([]);
});

test('the whole tower from across the road, by day and by night', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright shows the rotate card.');
  test.setTimeout(600_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  for (const [hour, tag] of [
    [13, 'day'],
    [21, 'night'],
  ] as const) {
    await open(page, 'the-overnight-across', hour);
    /* The camera ladder's widest stop: pulled back until the roof is in. */
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    for (let i = 0; i < 12; i += 1) {
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/tower-${tag}-${size}.jpg` });
  }
});

test('checking in moves the purse by exactly the quote, once', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'The flow is proved once, on the main target.');
  test.setTimeout(600_000);
  await open(page, 'the-overnight', 16);
  await page.getByTestId('overnight-desk-prompt').click();
  await expect(page.getByTestId('overnight-desk')).toBeVisible();
  const total = await page.getByTestId('overnight-total-double').innerText();
  const before = await page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    return raw === null ? -1 : (JSON.parse(raw) as { coinsMinor: number }).coinsMinor;
  });
  const button = page.getByTestId('overnight-checkin-double');
  await button.click();
  await expect(page.getByTestId('overnight-key')).toBeVisible();
  await page.screenshot({ path: `${OUT}/checked-in-844x390.jpg` });
  const after = await page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    return raw === null ? -1 : (JSON.parse(raw) as { coinsMinor: number }).coinsMinor;
  });
  const quoted = Number(total.replace(/[^0-9]/gu, '')) * 100;
  expect(before - after).toBe(quoted);
  /* Once checked in, the desk sells no second room. */
  await expect(page.getByTestId('overnight-checkin-double')).toHaveCount(0);
});

test('the lift, from the lobby to the ninth floor and up to the roof pool', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright shows the rotate card.');
  test.setTimeout(900_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const place = async (): Promise<string | null> =>
    page.getAttribute('[data-testid=play-screen]', 'data-place');

  await open(page, 'the-overnight-lifts', 15);
  await page.getByTestId('lift-call').click();
  await expect(page.getByTestId('lift-panel')).toBeVisible();
  await expect(page.getByTestId('lift-floor-G')).toHaveAttribute('data-state', 'here');
  await expect(page.getByTestId('lift-floor-9')).toHaveAttribute('data-state', 'open');
  await page.screenshot({ path: `${OUT}/lift-panel-${size}.jpg` });

  /* A floor the card does not open answers, and nothing moves. */
  await page.getByTestId('lift-floor-5').click();
  await expect(page.getByTestId('lift-refused')).toContainText('nine');

  await page.getByTestId('lift-floor-9').dispatchEvent('click');
  /* The car on the shared lift machine: doors, ride, the indicator counting. */
  await expect(page.getByTestId('overnight-lift-ride')).toBeVisible();
  await expect
    .poll(async () => page.getByTestId('overnight-lift-floor').innerText(), { timeout: 60_000 })
    .not.toBe('G');
  await page.screenshot({ path: `${OUT}/lift-riding-${size}.jpg` });
  await expect.poll(place, { timeout: 60_000 }).toMatch(/the-overnight\/f9$/u);
  await expect(page.getByTestId('overnight-lift-ride')).toHaveCount(0);
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${OUT}/lift-arrive-9-${size}.jpg` });

  await page.getByTestId('lift-call').click();
  await page.getByTestId('lift-floor-R').dispatchEvent('click');
  await expect.poll(place, { timeout: 60_000 }).toMatch(/the-overnight\/roof$/u);
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${OUT}/lift-arrive-roof-${size}.jpg` });
});

test('held upright, the game asks to be turned', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'Only the upright phone shows the card.');
  test.setTimeout(300_000);
  await page.goto('/?at=the-overnight&hours=15#play');
  await page.waitForTimeout(8000);
  await page.screenshot({ path: `${OUT}/rotate-card-390x844.jpg` });
});
