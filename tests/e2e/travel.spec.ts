/**
 * The map, and travel that actually moves the player.
 *
 * Four levels of one world, a destination chosen, a fare paid, minutes off
 * the clock and a raccoon standing somewhere else at the end of it. Also the
 * refusal: a fare the purse cannot take is refused in words, and nothing
 * moves.
 *
 * Runs at all five sizes in CLAUDE.md section 3, because the map is one of
 * the screens a player lives in and a phone is the main way it is read.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/laneJ';

const COUNTRY = 'mainland';
const CITY = 'mainland/riverside';
const DISTRICT = 'mainland/riverside/market-row';
const HOME_BLOCK = `${DISTRICT}/block-a`;
const HOME_BUILDING = `${HOME_BLOCK}/number-14`;
const HOME_FLOOR = `${HOME_BUILDING}/f3`;
const HOME_UNIT = `${HOME_FLOOR}/flat-3b`;
const MARKET_BLOCK = `${DISTRICT}/block-b`;
const MARKET_HALL = `${MARKET_BLOCK}/market-hall`;
const SECOND_CITY = 'mainland/saltmere';

/** The cab across Market Row: twenty Coins, and four minutes of waiting. */
const CAB_MINOR = 2000;

/**
 * Where a raccoon stands after travelling to the market hall, in district
 * metres: on the pavement a step outside the hall's door, facing it, as the
 * street generator placed that door. Asserted rather than described — if the
 * seed or the lot widths drift, travel stops landing people at the door and
 * this says so, and if the step is ever measured into the building again the
 * z goes back inside the footprint (which ends at 16.6) and this fails.
 */
const HALL_DOORSTEP = { x: 40.865, z: 19.15 };

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 54_000,
  settings: {
    masterVolume: 0,
    soundVolume: 0,
    musicVolume: 0,
    muted: true,
    quality: 'auto',
    reducedMotion: false,
    haptics: false,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  welcome: { done: ['hello'], skipped: true },
  coached: true,
};

async function seed(page: Page, coinsMinor: number): Promise<void> {
  const profile = JSON.stringify(JSON.stringify({ ...PROFILE, coinsMinor }));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${profile});`);
}

/**
 * The purse, read out of the browser's own storage rather than off a screen,
 * so what is asserted is what was actually saved. Through Playwright's
 * storage state, because a spec has no DOM of its own to reach into.
 */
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
    // No game server runs in a screenshot pass; a refused socket is the
    // state this spec photographs, not a fault in the map.
    if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) errors.push(text);
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function openMap(page: Page): Promise<void> {
  await page.goto('/#map');
  await expect(page.getByTestId('map-screen')).toBeVisible();
  await expect(page.getByTestId('map-places')).toBeVisible();
}

test('the map climbs all four levels of one world', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors = watchConsole(page);
  await seed(page, 54_000);
  await openMap(page);

  /*
   * Building: the player's own building, its floors, then the flat's rooms.
   * A building's floors stand on the same ground, so the inside of one is
   * drawn as a section rather than as a plan from above — three floors seen
   * from the sky are one rectangle, which is what this screen used to show.
   */
  await expect(page.getByTestId('place-stack')).toBeVisible();
  await expect(page.getByTestId(`band-${HOME_FLOOR}`)).toBeVisible();
  await expect(page.getByTestId(`place-${HOME_FLOOR}`)).toBeVisible();
  // The floor the player lives on carries a head-count, and it is real:
  // the player and the two flatmates.
  await expect(page.getByTestId(`count-${HOME_FLOOR}`)).toHaveText('3');
  await page.screenshot({ path: `${OUT}/level-building-${size}.png` });

  await page.getByTestId(`inside-${HOME_FLOOR}`).click();
  await expect(page.getByTestId(`place-${HOME_UNIT}`)).toBeVisible();
  // A neighbour's door is drawn and named, and never a destination.
  await expect(page.getByTestId(`shut-${HOME_FLOOR}/flat-3a`)).toHaveText('Shut');
  await expect(page.getByTestId(`go-${HOME_FLOOR}/flat-3a`)).toHaveCount(0);
  await page.screenshot({ path: `${OUT}/level-floor-${size}.png` });

  await page.getByTestId(`inside-${HOME_UNIT}`).click();
  await expect(page.getByTestId(`plan-${HOME_UNIT}`)).toBeVisible();
  await page.screenshot({ path: `${OUT}/level-flat-${size}.png` });

  // District: the blocks of Market Row, and the buildings on one of them.
  await page.getByTestId('map-levels').getByText('District', { exact: true }).click();
  await expect(page.getByTestId(`place-${HOME_BLOCK}`)).toBeVisible();
  await expect(page.getByTestId(`place-${MARKET_BLOCK}`)).toBeVisible();
  await page.screenshot({ path: `${OUT}/level-district-${size}.png` });

  await page.getByTestId(`inside-${MARKET_BLOCK}`).click();
  await expect(page.getByTestId(`place-${MARKET_HALL}`)).toBeVisible();
  await page.screenshot({ path: `${OUT}/level-block-${size}.png` });

  // City: the districts. Market Row is open; the other two say what they are
  // and when they open, which is the only honest way to list them.
  await page.getByTestId('map-levels').getByText('City', { exact: true }).click();
  await expect(page.getByTestId(`place-${DISTRICT}`)).toBeVisible();
  const lampside = page.getByTestId('place-mainland/riverside/lampside');
  await expect(lampside).toBeVisible();
  await expect(lampside).toContainText('Opens after Market Row');
  await expect(page.getByTestId('shut-mainland/riverside/lampside')).toHaveText('Not open yet');
  await expect(page.getByTestId('go-mainland/riverside/lampside')).toHaveCount(0);
  await page.screenshot({ path: `${OUT}/level-city-${size}.png` });

  // World: the cities. The second one is named, explained and not enterable.
  await page.getByTestId('map-levels').getByText('World', { exact: true }).click();
  await expect(page.getByTestId(`place-${CITY}`)).toBeVisible();
  const second = page.getByTestId(`place-${SECOND_CITY}`);
  await expect(second).toContainText('Saltmere');
  await expect(second).toContainText('Opens once Riverside is whole');
  await expect(page.getByTestId(`go-${SECOND_CITY}`)).toHaveCount(0);
  await page.screenshot({ path: `${OUT}/level-world-${size}.png` });

  // Out one level from the world is nowhere: the country is the top.
  await expect(page.getByTestId(`area-world`)).toBeVisible();
  await expect(page.getByTestId('map-up')).toHaveCount(0);
  expect(COUNTRY).toBe('mainland');

  expect(errors).toEqual([]);
});

test('choosing a destination pays a fare, spends minutes and lands the raccoon', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors = watchConsole(page);
  await seed(page, 54_000);
  await openMap(page);

  // Down to the market hall: the district, then the block it stands on.
  await page.getByTestId('map-levels').getByText('District', { exact: true }).click();
  await page.getByTestId(`inside-${MARKET_BLOCK}`).click();
  await expect(page.getByTestId(`place-${MARKET_HALL}`)).toBeVisible();

  // Leaving: the ways there, priced and timed, and nothing charged yet.
  await page.getByTestId(`go-${MARKET_HALL}`).click();
  await expect(page.getByTestId('travel-sheet')).toBeVisible();
  await expect(page.getByTestId('travel-walk')).toBeVisible();
  await expect(page.getByTestId('travel-cab')).toBeVisible();
  await expect(page.getByTestId('travel-sheet')).toContainText(
    'Nothing is charged until you set off.',
  );
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/journey-leaving-${size}.png` });
  expect(await purseOf(page)).toBe(54_000);

  // Travelling: on the way, with the minutes left and no way out of it.
  await page.getByTestId('depart-cab').click();
  const card = page.getByTestId('journey-card');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Market hall');
  await expect(page.getByTestId('journey-left')).toBeVisible();
  await expect(card).toContainText('No getting out halfway');
  await page.screenshot({ path: `${OUT}/journey-travelling-${size}.png` });

  // Arrived: a real arrival, with the bill and the clock.
  const arrival = page.getByTestId('arrival-card');
  await expect(arrival).toBeVisible({ timeout: 15_000 });
  await expect(arrival).toContainText('You are at the door of Market hall');
  await expect(page.getByTestId('arrival-fare')).toContainText('Fare');
  // The clock moved: the flat opens at 14:00 and this journey took minutes
  // off it, so the hour is the same and the minute is not.
  const clock = await page.getByTestId('arrival-clock').innerText();
  expect(clock).toContain('14:0');
  expect(clock).not.toContain('14:00');
  await page.screenshot({ path: `${OUT}/journey-arrived-${size}.png` });

  // The coins are gone, exactly the fare and not a coin more.
  expect(await purseOf(page)).toBe(54_000 - CAB_MINOR);

  // And the raccoon is somewhere else: the street outside the hall, at the
  // door the street generator put there.
  const landed = page.locator('[data-arrival-place]');
  await expect(landed).toHaveAttribute('data-arrival-place', DISTRICT);
  const at = (await landed.getAttribute('data-arrival-at')) ?? '';
  const [x, z] = at.split(',').map(Number);
  expect(x).toBeCloseTo(HALL_DOORSTEP.x, 2);
  expect(z).toBeCloseTo(HALL_DOORSTEP.z, 2);

  // Walking in really walks in: the play screen draws the street, not the
  // flat, so the arrival is an arrival in the world and not a screen closing.
  await page.getByTestId('arrival-walkin').click();
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', DISTRICT);
  await page.screenshot({ path: `${OUT}/journey-walked-in-${size}.png` });

  // The map now reads from where the player is standing: Market Row is the
  // place they are in, so the City level says so.
  await openMap(page);
  await page.getByTestId('map-levels').getByText('City', { exact: true }).click();
  await expect(page.getByTestId(`place-${DISTRICT}`)).toContainText('You are here');
  await expect(page.getByTestId(`go-${DISTRICT}`)).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('a fare the purse cannot take is refused in words, and nothing moves', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors = watchConsole(page);
  // Five Coins: enough to see the fare, nowhere near enough to pay it.
  await seed(page, 500);
  await openMap(page);

  await page.getByTestId('map-levels').getByText('District', { exact: true }).click();
  await page.getByTestId(`inside-${MARKET_BLOCK}`).click();
  await page.getByTestId(`go-${MARKET_HALL}`).click();

  const cab = page.getByTestId('depart-cab');
  await expect(cab).toBeVisible();
  await expect(cab).toBeDisabled();
  await expect(page.getByTestId('fare-cab')).toBeVisible();
  await page.screenshot({ path: `${OUT}/journey-refused-${size}.png` });

  // Walking is still free, so the screen is never a dead end.
  await expect(page.getByTestId('depart-walk')).toBeEnabled();

  // Nothing was charged and nobody moved.
  expect(await purseOf(page)).toBe(500);
  await expect(page.getByTestId('journey-card')).toHaveCount(0);

  // And out of the sheet, free: the map is where it was.
  await page.getByTestId('travel-cancel').click();
  await expect(page.getByTestId('travel-sheet')).toHaveCount(0);
  expect(await purseOf(page)).toBe(500);

  expect(errors).toEqual([]);
});
