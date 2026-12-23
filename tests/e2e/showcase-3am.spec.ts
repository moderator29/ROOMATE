/**
 * The founder's showcase in the real game: the 3am kitchen thief.
 *
 * A saved flat at 3:19 on day 2 (the first night the showcase comes round,
 * inside its seeded window) opens straight into it: the player's own
 * raccoon sneaks to the fridge, is caught, and the scene freezes for the
 * five answers. One is chosen, its ending plays, and control comes back:
 * the HUD and the stick return and the flat's clock moves again.
 *
 * Every ending is played at phone size. Stills of the sneak, the freeze
 * with the sheet, each ending and the handback go to
 * `docs/screens/showcase-3am/`; the other sizes film the amends ending.
 */

import { test, expect, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: { muted: true, quality: 'low', stickSide: 'left' },
  welcome: { done: [], skipped: true },
  coached: true,
};

/** Day 2, 3:19am: inside the night showcase's window whatever minute the seed drew. */
const SAVED_NIGHT = {
  clock: { day: 2, minuteOfDay: 3 * 60 + 19 },
  household: {
    balance: 60_000,
    cleanliness: 80,
    rentPaidThroughDay: 9,
    choresDone: 2,
    lateFeesMinor: 0,
  },
  needs: { hunger: 50, energy: 40, hygiene: 60, social: 50, sanity: 60 },
};

const OUT = 'docs/screens/showcase-3am';

/** Minutes past midnight in the clock pill's text. */
function minuteOf(text: string | null): number {
  const match = /(\d{1,2}):(\d{2})/.exec(text ?? '');
  return match === null ? NaN : Number(match[1]) * 60 + Number(match[2]);
}

async function openNight(page: Page): Promise<void> {
  await page.addInitScript(
    `if (!window.sessionStorage.getItem('seeded')) {
       window.sessionStorage.setItem('seeded', '1');
       window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
       window.localStorage.setItem('roomate.flat.v1', ${JSON.stringify(JSON.stringify(SAVED_NIGHT))});
     }`,
  );
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
}

declare global {
  interface Window {
    /** Dev only, from `DirectedStage`: each staged raccoon's lowest foot joint. */
    __stageFeet?: () => readonly { readonly id: string; readonly feetY: number }[];
  }
}

/** How far a staged raccoon's lowest ankle or toe joint may sit off the floor, metres. */
const FEET_OFF_FLOOR_M = 0.08;

/**
 * Every raccoon on the stage has his feet on the floor (`stageFeet.ts`).
 * The founder's stills showed the thief and the Boss standing in the air.
 */
async function expectFeetOnFloor(page: Page): Promise<void> {
  const feet = await page.evaluate(() => window.__stageFeet?.() ?? []);
  expect(feet.length, 'the staged cast is readable').toBeGreaterThan(0);
  for (const { id, feetY } of feet) {
    expect(Math.abs(feetY), `${id}'s feet are ${feetY.toFixed(3)} m off the floor`).toBeLessThan(
      FEET_OFF_FLOOR_M,
    );
  }
}

/** Every answer the freeze offers; each one must play through and hand back. */
const ENDINGS = ['own-it', 'excuse', 'blame', 'run', 'amends'] as const;

for (const ending of ENDINGS) {
  test(`the 3am thief fires in play, freezes, plays "${ending}" and hands control back`, async ({
    page,
  }, info) => {
    /* Every ending at the main size; one at the others, for their stills. */
    test.skip(
      info.project.name !== 'phone' && ending !== 'amends',
      'the other sizes film one ending',
    );
    /* Software rendering on a shared machine: the scene's clock never skips, so it waits. */
    test.setTimeout(1_500_000);
    const size = info.project.name;
    await openNight(page);

    const on = page.getByTestId('showcase-on');
    await expect(on).toHaveAttribute('data-phase', 'intro', { timeout: 60_000 });
    await page.waitForTimeout(6_000);
    /* A staged beat hides the HUD, never the way to pause (DECISIONS, 16 December). */
    const pause = page.getByTestId('pause-button');
    await expect(pause).toBeVisible();
    /* On top of the letterbox, not under it: the topmost thing at its centre is the key. */
    const box = await pause.boundingBox();
    expect(box).not.toBeNull();
    const onTop = await page.evaluate(
      ({ x, y }) =>
        document.elementFromPoint(x, y)?.closest('[data-testid="pause-button"]') !== null,
      { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: (box?.y ?? 0) + (box?.height ?? 0) / 2 },
    );
    expect(onTop, 'the pause key sits above the letterbox').toBe(true);
    if (ending === 'amends') await jpegShot(page, `${OUT}/${size}-1-sneak.jpg`);

    /* Frozen on the catch: the five answers on the right edge. */
    const sheet = page.getByTestId('comedy-choice');
    await expect(sheet).toBeVisible({ timeout: 720_000 });
    await expect(on).toHaveAttribute('data-phase', 'choosing');
    /* Four stand on the sheet; the fifth is behind the last key. */
    await expect(sheet.getByRole('button')).toHaveCount(5);
    await expectFeetOnFloor(page);
    if (ending === 'amends') {
      await page.waitForTimeout(2_500);
      await jpegShot(page, `${OUT}/${size}-2-freeze.jpg`);
    }

    await page.getByTestId('comedy-answer-more').click();
    for (const kind of ENDINGS) {
      await expect(page.getByTestId(`comedy-answer-${kind}`)).toBeVisible();
    }
    await page.getByTestId(`comedy-answer-${ending}`).click();
    await expect(sheet).toBeHidden();
    await expect(on).toHaveAttribute('data-phase', 'ending', { timeout: 10_000 });
    await page.waitForTimeout(7_000);
    await expectFeetOnFloor(page);
    await jpegShot(page, `${OUT}/${size}-3-ending-${ending}.jpg`);

    /* The ending plays out and control comes back. */
    await expect(on).toHaveCount(0, { timeout: 420_000 });
    await expect(page.getByTestId('hud')).toBeVisible();
    /*
     * The clock held while the scene played. It ran for minutes of real
     * time, which would be hours of flat time on a running clock, yet the
     * pill still reads within a few minutes of the saved 3:19.
     */
    const after = minuteOf(await page.getByTestId('clock-pill').textContent());
    expect(after).toBeGreaterThanOrEqual(SAVED_NIGHT.clock.minuteOfDay);
    expect(after - SAVED_NIGHT.clock.minuteOfDay).toBeLessThanOrEqual(20);
    if (ending === 'amends') {
      await page.waitForTimeout(2_000);
      await jpegShot(page, `${OUT}/${size}-4-handback.jpg`);
    }
  });
}
