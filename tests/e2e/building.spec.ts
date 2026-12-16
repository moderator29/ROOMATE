/**
 * Out of the flat, onto a landing, into the lift, and home again.
 *
 * The chain `docs/world/WORLD-DIRECTIVE.md` sets out — flat, landing, street
 * — begins with a door that has to actually open onto somewhere a raccoon
 * can stand. So this walks it with the keys a player would use, taps the
 * buttons a thumb would tap, and checks where the raccoon ends up each time,
 * in metres. Nothing here asserts that a component rendered: every step is a
 * crossing a player could make, and the positions are the ones the portal
 * data says the crossing should land on.
 *
 * The first test runs at all five sizes in CLAUDE.md §3, because a landing
 * is a screen a player lives in and a phone is the main way it is read.
 */

import { test, expect, type Page } from '@playwright/test';
import { walkTo, where } from './helpers/walk.ts';
import { takeWay } from './helpers/go';

const OUT = 'docs/screens/laneH';

const BUILDING = 'mainland/riverside/market-row/block-a/number-14';
const GROUND_FLOOR = `${BUILDING}/f0`;
const HOME_FLOOR = `${BUILDING}/f3`;
const HOME_UNIT = `${HOME_FLOOR}/flat-3b`;

/**
 * Where each crossing is supposed to put the raccoon down, in the
 * destination's own metres.
 *
 * Asserted rather than described, because this is the one rule of the whole
 * portal system: the destination decides where you come out, at the mouth of
 * the portal that leads back the way you came. If the data drifts, a player
 * steps out of the lift in the middle of the landing and this says so.
 */
const AT_FLAT_DOOR = { x: 12.6, z: 1.2 };
const AT_LIFT = { x: 6.1, z: 1.4 };
const AT_STAIR = { x: 5.1, z: 3.3 };
const IN_THE_HALL = { x: 0.9, z: 2.7 };

/** How near a landing point counts as having landed on it, in metres. */
const CLOSE = 0.3;

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32_000,
  level: 1,
  xp: 0,
  settings: {
    masterVolume: 0,
    soundVolume: 0,
    musicVolume: 0,
    muted: true,
    quality: 'low',
    reducedMotion: true,
    haptics: false,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
  build: { height: 1, girth: 1 },
};

/**
 * Record every crossing overlay and every place name the page puts up, from
 * inside the page.
 *
 * Both are honest about their own length — a door is half a second, a name
 * is up for under three — and polling for either from outside the browser is
 * a race this machine loses whenever the software renderer stalls: one
 * round trip to an iPad-sized page on a software renderer can cost most of
 * the time the name is up. An observer in the page cannot miss them.
 */
async function watchArrivals(page: Page): Promise<void> {
  await page.addInitScript(`
    window.__crossings = [];
    window.__titles = [];
    const seen = (node) => {
      if (!(node instanceof HTMLElement)) return;
      /* The overlay may arrive inside a subtree React mounts in one go, so
         the added node itself is checked and then everything under it. */
      const pick = (selector) =>
        node.matches(selector) ? [node] : [...node.querySelectorAll(selector)];
      for (const hit of pick('[data-testid="place-transition"]')) {
        window.__crossings.push(hit.getAttribute('data-portal') ?? '');
      }
      for (const hit of pick('[data-testid="place-title"]')) {
        window.__titles.push(hit.textContent ?? '');
      }
    };
    new MutationObserver((records) => {
      for (const record of records) record.addedNodes.forEach(seen);
    /* The document itself, not its element: an init script runs before the
       page has one, and observing null throws before the first frame. */
    }).observe(document, { childList: true, subtree: true });
  `);
}

/** The portals whose crossing overlay has been on screen, in order. */
function crossings(page: Page): Promise<string[]> {
  return page.evaluate<string[]>('window.__crossings ?? []');
}

/** Wait for the game to name a place it has just arrived in. */
async function expectNamed(page: Page, name: string): Promise<void> {
  await expect
    .poll(
      async () => {
        const seen = await page.evaluate<string[]>('window.__titles ?? []');
        return seen.join('\n');
      },
      { timeout: 15_000 },
    )
    .toContain(name);
}

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    const text = message.text();
    // No game server runs in a screenshot pass; a refused socket is the
    // state this spec photographs, not a fault in the building.
    if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) errors.push(text);
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  // `?debug=1` is what lets a test know where the raccoon is standing. It
  // attaches nothing on a page a player can reach.
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', HOME_UNIT);
}

/** Where the game says the player is standing. */
function placeOf(page: Page): Promise<string | null> {
  return page.getByTestId('play-screen').getAttribute('data-place');
}

async function expectAt(page: Page, point: { x: number; z: number }): Promise<void> {
  const at = await where(page);
  expect(at.x, `landed at x ${String(at.x)}`).toBeCloseTo(point.x, 1);
  expect(at.z, `landed at z ${String(at.z)}`).toBeCloseTo(point.z, 1);
  expect(Math.hypot(at.x - point.x, at.z - point.z)).toBeLessThan(CLOSE);
}

test('out of the flat, into the lift, and down to the ground floor', async ({ page }, testInfo) => {
  test.setTimeout(420_000);
  const size = testInfo.project.name;
  const errors = watchConsole(page);
  await watchArrivals(page);
  await openFlat(page);

  // The way out is offered where the thumb is, because the raccoon starts
  // the day an arm's length from its own front door.
  await takeWay(page, 'flat-out');

  // The crossing: a panel over the scene for the door's own honest time,
  // with the next place already mounted behind it.
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', HOME_FLOOR);
  /*
   * The landing names itself, in the game's own words, once — and the name
   * goes up with the place, not with the end of the crossing, so it is read
   * here. Later is a race the title wins: it is only up for a few seconds,
   * and a position read on a software renderer costs most of one.
   */
  await expectNamed(page, 'Third floor');
  await expect(page.getByTestId('place-transition')).toHaveCount(0, { timeout: 5_000 });
  expect(await crossings(page)).toEqual(['flat-out']);

  // Out of the door is at the door, on the other side of it.
  await expectAt(page, AT_FLAT_DOOR);
  await page.screenshot({ path: `${OUT}/landing-third-${size}.png` });

  // The neighbour's door is real, drawn, and shut, and it says why.
  await walkTo(page, { x: 8.9, z: 1.2 }, 1.2);
  await takeWay(page, 'third-3a');
  await expect(page.getByTestId('portal-refused')).toContainText('3A');
  // A shut door leaves the sheet open on its answer; the player closes it.
  await page.keyboard.press('Escape');
  expect(await placeOf(page)).toBe(HOME_FLOOR);
  await page.screenshot({ path: `${OUT}/neighbour-shut-${size}.png` });

  // The lift: one pill, and the building behind it.
  await walkTo(page, AT_LIFT, 1.6);
  await page.getByTestId('lift-call').click();
  const panel = page.getByTestId('lift-panel');
  await expect(panel).toBeVisible();
  for (const plate of ['5', '4', '3', '2', '1', 'G']) {
    await expect(page.getByTestId(`lift-floor-${plate}`)).toBeVisible();
  }
  await expect(page.getByTestId('lift-floor-3')).toHaveAttribute('data-state', 'here');
  await expect(page.getByTestId('lift-floor-G')).toHaveAttribute('data-state', 'open');
  await page.screenshot({ path: `${OUT}/lift-panel-${size}.png` });

  // A floor that does not open is pressed like any other, and answers.
  await page.getByTestId('lift-floor-1').click();
  await expect(page.getByTestId('lift-refused')).toContainText('Taped over');
  expect(await placeOf(page)).toBe(HOME_FLOOR);
  await page.screenshot({ path: `${OUT}/lift-shut-${size}.png` });

  /*
   * Down to the ground. Dispatched rather than clicked: the row goes with
   * the panel the moment it is pressed, and a real click then spends its
   * timeout waiting for an element that has already done its job.
   */
  await page.getByTestId('lift-floor-G').dispatchEvent('click');
  /* The car rides: doors, the indicator counting down, the ding, doors. */
  await expect(page.getByTestId('overnight-lift-ride')).toBeVisible();
  await expect
    .poll(async () => page.getByTestId('overnight-lift-floor').innerText(), { timeout: 30_000 })
    .toBe('1');
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', GROUND_FLOOR, {
    timeout: 30_000,
  });
  await expectNamed(page, 'Ground floor');
  await expect(page.getByTestId('place-transition')).toHaveCount(0, { timeout: 10_000 });
  // The ride showed itself, and it was the ride that was asked for.
  expect(await crossings(page)).toEqual(['flat-out', 'third-lift-ground']);
  // Out of the lift at the lift doors, not in the middle of the floor.
  await expectAt(page, AT_LIFT);
  await page.screenshot({ path: `${OUT}/landing-ground-${size}.png` });

  expect(errors).toEqual([]);
});

test('the stair gets you back up, and the door gets you home', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule test.');
  test.setTimeout(420_000);
  const errors = watchConsole(page);
  await watchArrivals(page);
  await openFlat(page);

  await takeWay(page, 'flat-out');
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', HOME_FLOOR);
  await expect(page.getByTestId('place-transition')).toHaveCount(0, { timeout: 5_000 });

  // Down three flights, which is quicker than the lift and noisier.
  await walkTo(page, AT_STAIR, 1.4);
  await takeWay(page, 'third-stair-down');
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', GROUND_FLOOR, {
    timeout: 10_000,
  });
  await expect(page.getByTestId('place-transition')).toHaveCount(0, { timeout: 10_000 });
  // Off the stair at the foot of the flight, facing into the landing.
  await expectAt(page, AT_STAIR);

  // And back up it.
  await takeWay(page, 'ground-stair-up');
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', HOME_FLOOR, {
    timeout: 10_000,
  });
  await expect(page.getByTestId('place-transition')).toHaveCount(0, { timeout: 10_000 });
  await expectAt(page, AT_STAIR);

  // Home: the flat's own door, from the landing side.
  await walkTo(page, AT_FLAT_DOOR, 1.2);
  await takeWay(page, 'third-home');
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', HOME_UNIT, {
    timeout: 10_000,
  });
  await expect(page.getByTestId('place-transition')).toHaveCount(0, { timeout: 10_000 });
  // Just inside the front door, in the hall, where the flat's own HUD is.
  await expectAt(page, IN_THE_HALL);
  await expect(page.getByTestId('hud')).toBeVisible();

  // Four crossings, each one shown, and none of them a cut.
  expect(await crossings(page)).toEqual([
    'flat-out',
    'third-stair-down',
    'ground-stair-up',
    'third-home',
  ]);

  expect(errors).toEqual([]);
});
