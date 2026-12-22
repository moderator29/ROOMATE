/**
 * Sitting down, proved in a browser.
 *
 * The founder tapped Sit Down on the sofa and watched his raccoon sit on
 * the carpet beside it. The anchor maths has unit tests, but what was
 * actually broken for a player was the whole chain: a verb, a walk to the
 * standing point, a settle onto the cushion and a rig that draws him there.
 * This walks him over, taps the verb and reads back where the renderer
 * actually put his body.
 */

import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk.ts';
import { openVerbs } from './helpers/verbs.ts';

/** A player who has been through creation, with the tour and the sound off. */
const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: {
    masterVolume: 0,
    soundVolume: 0,
    musicVolume: 0,
    muted: true,
    quality: 'low',
    reducedMotion: false,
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

/** The sofa in flat 3B, and the two cushions it offers. */
const SOFA = { x: 4.2, z: 3.9 };
/**
 * `surfaceY` 0.66 less `REST.sitSink`: where his own origin lands.
 *
 * It was 0.61 while `sitSink` was a token 0.05 — the perch the founder
 * photographed on 8 December, feet level with the seat. The sink is now the
 * measured depth of a seated raccoon, 0.2, so his origin is lower and his
 * hips are on the cushion rather than above it.
 */
const SEAT_Y = 0.46;

interface Body {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  // The dev server re-optimises its dependencies on a cold start and
  // reloads the page under the test. Let that happen before anything reads
  // the world back, or the first read lands in a dead execution context.
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('hud')).toBeVisible();
}

/** Where the renderer actually drew his body this frame. */
async function body(page: Page): Promise<Body> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as
      { bodyX: number; bodyY: number; bodyZ: number } | undefined;
    return { x: stats?.bodyX ?? 0, y: stats?.bodyY ?? 0, z: stats?.bodyZ ?? 0 };
  });
}

/** Taps a verb by the name it is listed under, through the sheet or button. */
async function useVerb(page: Page, tag: string): Promise<void> {
  const button = page.getByTestId('action-button');
  await expect(button).toBeVisible({ timeout: 20_000 });
  if ((await button.innerText()).includes(tag)) {
    await button.click();
    return;
  }
  await openVerbs(page);
  await page
    .getByRole('button', { name: new RegExp(tag, 'i') })
    .first()
    .click();
}

test('sitting down puts the raccoon on the cushion, not on the floor', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule test.');
  // Software rendering, no GPU, several lanes' suites running beside this
  // one: the walk across the living room is the slow part, not the sit.
  test.setTimeout(600_000);

  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await openFlat(page);
  await walkTo(page, SOFA, 1.2);
  await useVerb(page, 'Sit');

  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 20_000 });
  // The settle is 0.6 s of eased movement, not a jump. Give it a beat.
  await page.waitForTimeout(1200);

  await page.screenshot({ path: 'docs/screens/laneP/phone-sit-sofa.jpg' });

  const at = await body(page);
  expect(at.y, `sat at y=${at.y}, which is the floor`).toBeGreaterThan(SEAT_Y - 0.06);
  expect(at.y).toBeLessThan(SEAT_Y + 0.06);
  // On one of the two cushions, which are 0.96 m apart across the sofa.
  expect(Math.abs(at.z - 3.84)).toBeLessThan(0.3);
  expect(Math.abs(at.x - SOFA.x)).toBeLessThan(0.7);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a thing across the room is offered, with the way to it', async ({ page }, testInfo) => {
  test.setTimeout(600_000);
  const size = testInfo.project.name;

  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await openFlat(page);

  // The sheet holds what is under his nose and, under it, what he would
  // have to walk to. Before this, the second half simply was not offered.
  const button = page.getByTestId('action-button');
  /* A slow machine has the opening card up for most of a minute (44 s, 22 December), and the button comes after it. */
  await expect(button).toBeVisible({ timeout: 90_000 });
  await openVerbs(page);
  const sheet = page.getByTestId('verb-sheet');
  await expect(sheet).toBeVisible({ timeout: 10_000 });
  await expect(sheet).toContainText('A few steps away');
  await page.screenshot({ path: `docs/screens/laneP/${size}-around-you.jpg` });

  // One tap on a far thing walks him there. It used to be a refusal.
  // Whichever of the nearest handful the hall happens to offer: the rule
  // is that a thing out of reach can be tapped at all, not which one.
  await page.getByTestId('choice-far').first().click();
  await expect(page.getByTestId('action-approaching')).toBeVisible({ timeout: 15_000 });
  // The mark on the floor is drawn for whatever he is walking to, so this
  // is the shot that has it in frame.
  await page.waitForTimeout(600);
  await page.screenshot({ path: `docs/screens/laneP/${size}-stand-here.jpg` });

  // ...and the walk ends in the thing it was for, rather than nothing.
  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 60_000 });

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a nap lies the raccoon along the sofa', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule test.');
  test.setTimeout(600_000);

  await openFlat(page);
  await walkTo(page, SOFA, 1.2);
  await useVerb(page, 'Nap');

  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'docs/screens/laneP/phone-nap-sofa.jpg' });

  const at = await body(page);
  // Lying, the anchor is the pillow and the body runs along the sofa from
  // it, so his own origin ends up off to one side of the cushion line and
  // a shade above it. Either way he is on the sofa and not on the carpet.
  expect(at.y, `napped at y=${at.y}, which is the floor`).toBeGreaterThan(0.5);
  expect(Math.abs(at.z - 3.84)).toBeLessThan(0.6);
});
