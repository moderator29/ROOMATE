/**
 * The handover that used to leave him walking by himself: the stick taken
 * off the screen while a thumb is on it. A scene starting unmounts the
 * stick; its last push used to stay in the input for the length of the
 * scene and walk him when it ended.
 *
 * A second test stood here until 22 December: a walk to something in the
 * flat, with the player leaving the flat part way. It passed with its guard
 * removed, so the fault it was written for is not real, and it could not
 * finish inside one hold of the shared render lock. The guard itself (the
 * flat cancels the walk when he leaves) stays in `FlatGame.tsx`.
 *
 * `controls-rest.spec.ts` holds the other causes.
 */

import { test, expect, type Page } from '@playwright/test';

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

/** Just before three on the second night: the thief's scene starts in the twenty minutes after. */
const SAVED_NIGHT = {
  clock: { day: 2, minuteOfDay: 2 * 60 + 58 },
  household: {
    balance: 60_000,
    cleanliness: 80,
    rentPaidThroughDay: 9,
    choresDone: 2,
    lateFeesMinor: 0,
  },
  needs: { hunger: 50, energy: 40, hygiene: 60, social: 50, sanity: 60 },
};

interface Readout {
  readonly driver: string;
  readonly inputDevice: string;
  readonly stickPush: number;
  readonly frames: number;
}

async function readout(page: Page): Promise<Readout> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Readout;
    return {
      driver: stats.driver,
      inputDevice: stats.inputDevice,
      stickPush: stats.stickPush,
      frames: stats.frames,
    };
  });
}

async function afterFrames(page: Page, count: number): Promise<void> {
  const { frames } = await readout(page);
  await page.waitForFunction(
    (target) => (window.__roomatePerf as unknown as { frames: number }).frames >= target,
    frames + count,
    { timeout: 60_000 },
  );
}

async function open(page: Page, saved?: unknown): Promise<void> {
  const seed = [
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});`,
    saved === undefined
      ? ''
      : `window.localStorage.setItem('roomate.flat.v1', ${JSON.stringify(JSON.stringify(saved))});`,
  ].join('');
  await page.addInitScript(
    `if (!window.sessionStorage.getItem('seeded')) { window.sessionStorage.setItem('seeded', '1'); ${seed} }`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForFunction(() => (window.__roomatePerf?.x ?? 0) !== 0, undefined, {
    timeout: 120_000,
  });
  /* The loading door and the opening curtain take touches until they have gone. */
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 150_000 });
  await expect(page.getByTestId('flat-curtain')).toHaveCount(0, { timeout: 60_000 });
}

test('a stick taken off the screen while held lets go', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a rule test.');
  test.setTimeout(420_000);
  await open(page, SAVED_NIGHT);

  const zone = await page.getByTestId('joystick').boundingBox();
  if (zone === null) throw new Error('The stick has no zone on screen.');
  const x = zone.x + zone.width / 2;
  const y = zone.y + zone.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 26, y - 26, { steps: 3 });
  await afterFrames(page, 3);
  expect((await readout(page)).stickPush, 'the thumb is on the stick').toBeGreaterThan(0.5);

  /* The scene starts with the thumb still down, and takes the stick away. */
  await expect(page.getByTestId('showcase-on')).toHaveCount(1, { timeout: 200_000 });
  await expect(page.getByTestId('joystick')).toHaveCount(0);
  await afterFrames(page, 3);
  /*
   * What the input still holds, written when the stick changes: the scene
   * does not read the controls, so a per-frame read-out would be stale.
   */
  expect((await readout(page)).stickPush, 'no push outlives the stick').toBe(0);
  await page.mouse.up();
});
