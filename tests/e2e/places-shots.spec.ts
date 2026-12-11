/**
 * The location selector, and the reward for finding somewhere new.
 *
 * The founder's complaint, which the audit of 10 December calls accurate:
 * the destinations wear near-identical marks, the list reads as a list
 * rather than a city, and nothing says what a place is for before the fare
 * is paid. So this spec photographs the list at the four playing sizes and
 * asserts the three things a photograph cannot: that two places on one
 * street carry different marks, that each row says what its place is for,
 * and that the city can be read by what a player needs.
 *
 * Then the part that must never be taken on trust — a first visit that pays.
 * The money is checked in the browser's own storage, not off the screen: a
 * card that said a reward had been paid while the purse had not moved is
 * precisely what the founder forbade, and only storage can tell the two
 * apart.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/places';

const DISTRICT = 'mainland/riverside/market-row';
const MARKET_BLOCK = `${DISTRICT}/block-b`;
const MARKET_HALL = `${MARKET_BLOCK}/market-hall`;
const GROCER = `${DISTRICT}/block-d/green-crate`;
const CLOTHING = `${DISTRICT}/block-e/second-thread`;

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

async function seed(page: Page): Promise<void> {
  const profile = JSON.stringify(JSON.stringify(PROFILE));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${profile});`);
}

/** The purse as it was really saved, rather than as a screen described it. */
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

/** The map, open on the district: the view that holds the whole street. */
async function openTheStreet(page: Page): Promise<void> {
  await page.goto('/#map');
  await expect(page.getByTestId('map-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('map-levels').getByText('District', { exact: true }).click();
  await page.getByTestId(`inside-${MARKET_BLOCK}`).click();
  await expect(page.getByTestId(`place-${MARKET_HALL}`)).toBeVisible();
}

test.describe.configure({ timeout: 120_000 });

test('the street says what each place is for, and no two wear the same mark', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors = watchConsole(page);
  await seed(page);

  await page.goto('/#map');
  await expect(page.getByTestId('map-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('map-levels').getByText('District', { exact: true }).click();
  await expect(page.getByTestId(`place-${DISTRICT}/block-d`)).toBeVisible();
  await page.getByTestId(`inside-${DISTRICT}/block-d`).click();
  await expect(page.getByTestId(`place-${GROCER}`)).toBeVisible();

  /* What it is, and what you can do there — before anything is paid. */
  await expect(page.getByTestId(`purpose-${GROCER}`)).toHaveText('Food');
  await expect(page.getByTestId(`for-${GROCER}`)).toContainText('Buy food');
  /* And what finding it pays, as a promise about a place not yet reached. */
  await expect(page.getByTestId(`new-${GROCER}`)).toContainText('First visit pays');
  await page.screenshot({ path: `${OUT}/street-grocer-${size}.png` });

  /* Two shops on one street, two different marks. This is the complaint. */
  const grocerMark = page.getByTestId(`mark-${GROCER}`);
  await expect(grocerMark).toHaveAttribute('data-purpose', 'food');
  await page.getByTestId('map-up').click();
  await page.getByTestId(`inside-${DISTRICT}/block-e`).click();
  await expect(page.getByTestId(`mark-${CLOTHING}`)).toHaveAttribute('data-purpose', 'clothes');
  await expect(page.getByTestId(`purpose-${CLOTHING}`)).toHaveText('Clothes');

  expect(errors).toEqual([]);
});

test('the city can be read by what a player needs', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await seed(page);
  await page.goto('/#map');
  await expect(page.getByTestId('map-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('map-levels').getByText('District', { exact: true }).click();

  const filter = page.getByTestId('map-filter');
  await expect(filter).toBeVisible();
  await page.screenshot({ path: `${OUT}/district-all-${size}.png` });

  /* Things to do: the square is one, the blocks of shops are not. */
  await filter.getByTestId('segment-activities').click();
  await expect(page.getByTestId(`place-${DISTRICT}/fairlight-square`)).toBeVisible();
  await expect(page.getByTestId(`place-${MARKET_BLOCK}`)).toHaveCount(0);
  await page.screenshot({ path: `${OUT}/district-activities-${size}.png` });
});

test('a first visit pays, once, and the purse agrees with the card', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors = watchConsole(page);
  await seed(page);
  await openTheStreet(page);

  /* The chooser says what the place is for, where the fare is paid. */
  await page.getByTestId(`go-${MARKET_HALL}`).click();
  await expect(page.getByTestId('travel-brief')).toContainText('Food');
  await expect(page.getByTestId('travel-pays')).toContainText('First visit pays');
  /* The sheet slides in; a photograph taken mid-slide is a ghost of itself. */
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/leaving-brief-${size}.png`, animations: 'disabled' });

  const before = await purseOf(page);
  await page.getByTestId('depart-walk').click();
  const paid = page.getByTestId('arrival-discovery');
  await expect(paid).toBeVisible({ timeout: 30_000 });
  await expect(paid).toContainText('First visit here');
  await page.screenshot({ path: `${OUT}/arrival-reward-${size}.png` });

  /* The announced amount is the amount that moved. Nothing else is allowed. */
  const announced = Number(await paid.getAttribute('data-discovery-minor'));
  expect(announced).toBeGreaterThan(0);
  expect(await purseOf(page)).toBe(before + announced);

  /* And the row now says it has been found, rather than offering again. */
  await page.getByTestId('arrival-stay').click();
  await expect(page.getByTestId(`seen-${MARKET_HALL}`)).toContainText('Been here');
  await expect(page.getByTestId(`new-${MARKET_HALL}`)).toHaveCount(0);

  expect(errors).toEqual([]);
});
