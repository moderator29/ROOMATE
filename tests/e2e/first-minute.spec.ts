/**
 * The first minute of a brand new life, with nothing saved. He is being
 * shown round, so nothing else asks him anything: no scene, no house event,
 * no sheet over the card that is teaching him.
 */

import { test, expect, type Page } from '@playwright/test';

/**
 * Seconds of play, by the flat's own clock: a slow machine plays fewer of
 * them than it takes, and it is the player's minute that counts.
 */
const SHOTS_AT_SECONDS = [2, 10, 20, 30, 40, 50, 60];
/** Mirrored from `CLOCK.secondsPerSimHour`: this project does not resolve the workspace packages. */
const SECONDS_PER_SIM_MINUTE = 1.5;
/* The page's own modules, by the address the dev server gives them. */
const MODULES = {
  store: '/src/game/store.ts',
  showcase: '/src/comedy/showcase/useShowcase.ts',
  comedy: '/src/state/comedy.ts',
};

interface Host {
  __opened: string[];
  __minute: () => number;
}

/** Writes down everything that opens over him, from now on, by name. */
async function watchForSheets(page: Page): Promise<void> {
  await page.evaluate(async (at) => {
    interface Store<T> {
      getState: () => T;
      subscribe: (heard: () => void) => void;
    }
    const { useGameStore } = (await import(at.store)) as {
      useGameStore: Store<{ pendingEvent: object | null; clock: { minuteOfDay: number } }>;
    };
    const { useShowcase } = (await import(at.showcase)) as {
      useShowcase: Store<{ run: object | null }>;
    };
    const { useComedy } = (await import(at.comedy)) as {
      useComedy: Store<{ soloFlat: { desk: { director: { running: object | null } } } | null }>;
    };
    const host = window as unknown as Host;
    host.__opened = [];
    host.__minute = () => useGameStore.getState().clock.minuteOfDay;
    const note = (): void => {
      if (useGameStore.getState().pendingEvent !== null) host.__opened.push('house event');
      if (useShowcase.getState().run !== null) host.__opened.push('staged night');
      if ((useComedy.getState().soloFlat?.desk.director.running ?? null) !== null)
        host.__opened.push('scene');
    };
    useGameStore.subscribe(note);
    useShowcase.subscribe(note);
    useComedy.subscribe(note);
    note();
  }, MODULES);
}

test('nothing opens over a new player in his first minute', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'The first minute is played upright.');
  test.setTimeout(172_000);
  await page.goto('/?debug=1#play');
  await expect(page.getByTestId('flat-coach')).toBeVisible({ timeout: 90_000 });
  await watchForSheets(page);
  await expect(
    page.locator('[data-testid="game-reveal"], [data-testid="flat-curtain"]'),
  ).toHaveCount(0, { timeout: 60_000 });
  const began = await page.evaluate(() => (window as unknown as Host).__minute());
  for (const at of SHOTS_AT_SECONDS) {
    await page.waitForFunction(
      (minute) => (window as unknown as Host).__minute() >= minute,
      began + at / SECONDS_PER_SIM_MINUTE,
      { timeout: 150_000, polling: 100 },
    );
    await page.screenshot({
      path: testInfo.outputPath(`first-minute-${String(at)}s.jpg`),
      type: 'jpeg',
      quality: 80,
    });
    const opened = await page.evaluate(() => (window as unknown as Host).__opened);
    expect([...new Set(opened)], `by ${String(at)} seconds`).toEqual([]);
    await expect(page.getByTestId('comedy-choice')).toHaveCount(0);
    console.log(`${String(at)} seconds played: nothing over him`);
    if (at !== 10) continue;
    /* He tries the stick, as the card asks, and the next card comes. */
    await page.mouse.move(80, 720);
    await page.mouse.down();
    await page.mouse.move(80, 670, { steps: 4 });
    await page.waitForTimeout(2500);
    await page.mouse.up();
  }
});
