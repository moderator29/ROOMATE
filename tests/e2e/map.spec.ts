/**
 * The map as a navigation product (Lane 15, `docs/design/MAP.md`).
 *
 * Driven the way a player uses it, at the four playing sizes, phone
 * landscape first: the levels from city to street, filters, search, nearby
 * first, the place panel with real distance and time, saving a place, "Go
 * here", the confirmation, the journey and the arrival. Money is read from
 * the browser's own storage, never off the screen: what was announced is
 * what moved.
 *
 * Every step is also photographed into `docs/screens/map/`.
 */

import sharp from 'sharp';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/map';

const DISTRICT = 'mainland/riverside/market-row';
const MARKET_HALL = `${DISTRICT}/block-b/market-hall`;
const GROCER = `${DISTRICT}/block-d/green-crate`;
const SHOWROOM = `${DISTRICT}/block-g/long-room`;
const LAMPSIDE = 'mainland/riverside/lampside';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 54_000,
  settings: { muted: true, masterVolume: 0, soundVolume: 0, musicVolume: 0, stickSide: 'left' },
  welcome: { done: ['hello'], skipped: true },
  coached: true,
};

async function seed(page: Page, coinsMinor: number): Promise<void> {
  const profile = JSON.stringify(JSON.stringify({ ...PROFILE, coinsMinor }));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${profile});`);
}

async function purseOf(page: Page): Promise<number> {
  const state = await page.context().storageState();
  for (const origin of state.origins) {
    const entry = origin.localStorage.find((item) => item.name === 'roomate.profile.v2');
    if (entry === undefined) continue;
    const parsed: unknown = JSON.parse(entry.value);
    return (parsed as { coinsMinor?: number }).coinsMinor ?? -1;
  }
  return -1;
}

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) errors.push(text);
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Widest a review photograph is kept, in pixels (the team's shot rule). */
const SHOT_MAX_WIDTH = 1280;

/** A photograph for review: JPEG at quality 80, at most 1280 wide, replacing the last one. */
async function shoot(page: Page, name: string): Promise<void> {
  const path = `${OUT}/${name}.jpg`;
  const width = page.viewportSize()?.width ?? 0;
  if (width <= SHOT_MAX_WIDTH) {
    await page.screenshot({ path, type: 'jpeg', quality: 80 });
    return;
  }
  const shot = await page.screenshot({ type: 'png' });
  await sharp(shot).resize({ width: SHOT_MAX_WIDTH }).jpeg({ quality: 80 }).toFile(path);
}

/** Let a camera flight or a sheet's slide finish before a photograph. */
const settle = (page: Page): Promise<void> => page.waitForTimeout(600);

test.describe.configure({ timeout: 150_000 });

test('the map reads the city, the district and the street, and finds places', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors = watchConsole(page);
  await seed(page, 54_000);

  await page.goto('/#map');
  const map = page.getByTestId('map-screen');
  await expect(map).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('map-list')).toBeVisible();
  await expect(page.getByTestId('map-player')).toBeAttached();
  await settle(page);
  await shoot(page, `district-nearby-${size}`);

  /* Nearby first: the list is in walking order from where the player stands. */
  const rows = page.getByTestId('map-list').locator('[data-testid^="row-"]');
  expect(await rows.count()).toBeGreaterThan(5);

  /* The city: districts by name, the one being built said honestly. */
  await page.getByTestId('map-level-city').click();
  await expect(map).toHaveAttribute('data-level', 'city');
  await expect(page.getByTestId(`mark-${LAMPSIDE}`)).toContainText('Not open yet');
  await settle(page);
  await shoot(page, `city-${size}`);

  /* The street: every shop on it, stops included. */
  await page.getByTestId('map-level-local').click();
  await expect(map).toHaveAttribute('data-level', 'local');
  await settle(page);
  await shoot(page, `street-${size}`);

  /* The map's keys are paper: an unchosen level is ink, not a ghost, and a
     pressed key sinks. Dark text reads under 0.45 lightness. */
  const lightness = (rgb: string): number => {
    const [r = 0, g = 0, b = 0] = (rgb.match(/\d+/g) ?? []).map(Number);
    return (r + g + b) / (3 * 255);
  };
  const quiet = page.getByTestId('map-level-city');
  expect(lightness(await quiet.evaluate((el) => getComputedStyle(el).color))).toBeLessThan(0.45);
  const zoom = page.getByTestId('map-zoom-in');
  const resting = await zoom.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(lightness(resting)).toBeGreaterThan(0.8);
  const box = await zoom.boundingBox();
  if (box === null) throw new Error('The zoom key has no box.');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(300);
  const pressed = await zoom.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(pressed).not.toBe(resting);
  await shoot(page, `keys-pressed-${size}`);
  await page.mouse.up();
  await page.getByTestId('map-level-local').click();
  await settle(page);

  /* A filter keeps only what it names. */
  await page.getByTestId('map-filter-food').click();
  await expect(page.getByTestId(`row-${MARKET_HALL}`)).toBeVisible();
  await expect(page.getByTestId(`row-${GROCER}`)).toBeVisible();
  await expect(page.getByTestId(`row-${SHOWROOM}`)).toHaveCount(0);
  await shoot(page, `filter-food-${size}`);
  await page.getByTestId('map-filter-food').click();

  /* Search reads real records: a sofa is at the homeware showroom. */
  await page.getByTestId('map-search').fill('sofa');
  await expect(
    page.getByTestId('map-list').locator('[data-testid^="row-"]').first(),
  ).toHaveAttribute('data-testid', `row-${SHOWROOM}`);
  await shoot(page, `search-${size}`);
  await page.getByTestId('map-search').fill('zebra piano');
  await expect(page.getByTestId('map-empty')).toBeVisible();
  await page.getByTestId('map-search').fill('');

  /* The place panel: real distance and walk, hours, and one clear action. */
  await page.getByTestId(`row-${GROCER}`).click();
  const panel = page.getByTestId('place-panel');
  await expect(panel).toBeVisible();
  await expect(page.getByTestId('panel-name')).toHaveText('The Green Crate');
  await expect(page.getByTestId('panel-distance')).toContainText('m');
  await expect(page.getByTestId('panel-walk')).toContainText('min');
  await expect(page.getByTestId('panel-open')).toContainText(/Open until|Shut, opens/);
  await expect(page.getByTestId('panel-go')).toBeEnabled();
  await expect(map).toHaveAttribute('data-level', 'destination');
  await settle(page);
  await shoot(page, `place-panel-${size}`);

  /* Saved, and found again under Saved. */
  await page.getByTestId('panel-save').click();
  await expect(page.getByTestId('panel-save')).toHaveAttribute('aria-label', 'Remove from saved');
  await page.getByTestId('panel-back').click();
  await page.getByTestId('map-tab-saved').click();
  await expect(page.getByTestId(`row-${GROCER}`)).toBeVisible();
  await expect(page.getByTestId('map-list').locator('[data-testid^="row-"]')).toHaveCount(1);

  /* Escape walks back a step on a desktop: panel first, then out of the map. */
  await page.getByTestId(`row-${GROCER}`).click();
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(map).toBeVisible();

  expect(errors).toEqual([]);
});

test('go here: confirm, pay only on setting off, travel, arrive at the door', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors = watchConsole(page);
  await seed(page, 54_000);

  await page.goto('/#map');
  await expect(page.getByTestId('map-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`row-${MARKET_HALL}`).click();
  await expect(page.getByTestId(`new-${MARKET_HALL}`)).toContainText('First visit pays');
  const panelWalk = await page.getByTestId('panel-walk').innerText();
  await page.getByTestId('panel-go').click();

  /* The confirmation: the ways there, priced and timed, nothing charged yet. */
  const go = page.getByTestId('go-panel');
  await expect(go).toBeVisible();
  await expect(page.getByTestId('travel-walk')).toBeVisible();
  await expect(page.getByTestId('travel-taxi')).toBeVisible();
  await expect(go).toContainText('Nothing is charged until you set off.');
  await settle(page);
  await shoot(page, `go-confirm-${size}`);
  /* "Confirm and go" spends: it is the screen's one gold key (wave 90). */
  await expect(page.getByTestId('go-confirm')).toHaveCSS('background-color', 'rgb(232, 181, 74)');
  expect(await purseOf(page)).toBe(54_000);

  /* The confirm step and the panel agree: one walk, measured once. */
  const walkMinutes = Number(await page.getByTestId('fare-walk').getAttribute('data-minutes'));
  expect(walkMinutes).toBeGreaterThan(0);
  await expect(page.getByTestId('travel-walk')).toContainText(panelWalk);
  const taxi = page.getByTestId('travel-taxi');
  const fare = Number(await page.getByTestId('fare-taxi').getAttribute('data-fare-minor'));
  expect(fare).toBeGreaterThan(0);
  await taxi.click();
  await expect(taxi).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('go-confirm').click();
  const card = page.getByTestId('journey-card');
  await expect(card).toBeVisible();
  /* The journey happens on the map: the player rides the route, wearing its mode. */
  await expect(page.getByTestId('map-traveller')).toBeAttached();
  await expect(card).toContainText('Market hall');
  await shoot(page, `go-travelling-${size}`);

  const arrival = page.getByTestId('arrival-card');
  await expect(arrival).toBeVisible({ timeout: 20_000 });
  await expect(arrival).toContainText('Market hall');
  const clock = await page.getByTestId('arrival-clock').innerText();
  expect(clock).toContain('14:');
  expect(clock).not.toContain('14:00');
  await settle(page);
  await shoot(page, `go-arrived-${size}`);

  /* The fare left the purse and the first-visit reward came in: both real. */
  const paid = page.getByTestId('arrival-discovery');
  await expect(paid).toBeVisible();
  const reward = Number(await paid.getAttribute('data-discovery-minor'));
  expect(reward).toBeGreaterThan(0);
  expect(await purseOf(page)).toBe(54_000 - fare + reward);

  /* Landed on the street, at the hall's door. */
  await expect(page.locator('[data-arrival-place]')).toHaveAttribute(
    'data-arrival-place',
    DISTRICT,
  );
  await page.getByTestId('arrival-walkin').click();
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', DISTRICT, {
    timeout: 60_000,
  });

  expect(errors).toEqual([]);
});

test('a fare the purse cannot take is refused, walking stays free', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const errors = watchConsole(page);
  await seed(page, 500);
  await page.goto('/#map');
  await expect(page.getByTestId('map-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`row-${MARKET_HALL}`).click();
  await page.getByTestId('panel-go').click();
  await expect(page.getByTestId('travel-taxi')).toBeDisabled();
  await expect(page.getByTestId('travel-walk')).toBeEnabled();
  await expect(page.getByTestId('travel-walk')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('go-back').click();
  await expect(page.getByTestId('place-panel')).toBeVisible();
  expect(await purseOf(page)).toBe(500);
  expect(errors).toEqual([]);
});
