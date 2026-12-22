/**
 * Two things a scene owes the player, in the running game: it waits for the
 * job he chose (`COMEDY_TUNING.afterJobMinutes`), and what the 3am thief
 * takes out of the fridge feeds him.
 */

import { test, expect, type Page } from '@playwright/test';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  settings: { muted: true, quality: 'low', reducedMotion: false, haptics: false },
  welcome: { done: [], skipped: true },
  coached: true,
};
const HOUSE = {
  balance: 60_000,
  cleanliness: 50,
  rentPaidThroughDay: 9,
  choresDone: 0,
  lateFeesMinor: 0,
};
const NEEDS = { hunger: 40, energy: 70, hygiene: 60, social: 60, sanity: 60 };
/** Mirrored from `COMEDY_TUNING`: this project does not resolve the workspace packages. */
const BREATH_MINUTES = 2;
/* The page's own modules, by the address the dev server gives them. */
const MODULES = {
  store: '/src/game/store.ts',
  showcase: '/src/comedy/showcase/useShowcase.ts',
  comedy: '/src/state/comedy.ts',
  larder: '/src/screens/larder/larderStore.ts',
  things: '/src/state/things.ts',
};

interface Moment {
  readonly minute: number;
  readonly busy: string | null;
  readonly scene: string | null;
  readonly chores: number;
}
interface Run {
  readonly title: string;
  readonly runId: string;
  readonly options: readonly { readonly kind: string }[];
}
interface Pages {
  __moments: Moment[];
  __hunger: () => number;
  __raid: () => void;
  __answer: () => string;
  __roomatePlace?: (x: number, z: number, facing: number) => void;
}

/** The flat at this hour, with every change of what he is at and what is playing written down. */
async function open(page: Page, day: number, minuteOfDay: number): Promise<void> {
  const flat = { clock: { day, minuteOfDay }, household: HOUSE, needs: NEEDS };
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
     window.localStorage.setItem('roomate.flat.v1', ${JSON.stringify(JSON.stringify(flat))});`,
  );
  await page.goto('/?debug=1&arrive=0#play');
  await page.waitForFunction(
    () => (window as unknown as Pages).__roomatePlace !== undefined,
    undefined,
    { timeout: 120_000, polling: 100 },
  );
  await page.evaluate(async (at) => {
    interface Store<T> {
      getState: () => T;
      setState: (next: object) => void;
      subscribe: (heard: () => void) => void;
    }
    const { useGameStore } = (await import(at.store)) as {
      useGameStore: Store<{
        clock: { minuteOfDay: number };
        needs: { hunger: number };
        household: { choresDone: number };
        action: object | null;
        approach: object | null;
      }>;
    };
    const { useShowcase } = (await import(at.showcase)) as {
      useShowcase: Store<{ run: Run | null }>;
    };
    const { useComedy } = (await import(at.comedy)) as {
      useComedy: Store<{ answer: (run: string, kind: string) => boolean }>;
    };
    const { useLarder } = (await import(at.larder)) as {
      useLarder: Store<{ reset: () => void }>;
    };
    const { useThings } = (await import(at.things)) as { useThings: Store<object> };
    const host = window as unknown as Pages;
    host.__moments = [];
    const note = (): void => {
      const { clock, action, approach, household } = useGameStore.getState();
      host.__moments.push({
        minute: clock.minuteOfDay,
        busy: action !== null ? 'at it' : approach !== null ? 'on his way' : null,
        scene: useShowcase.getState().run?.title ?? null,
        chores: household.choresDone,
      });
    };
    useGameStore.subscribe(note);
    useShowcase.subscribe(note);
    host.__hunger = () => useGameStore.getState().needs.hunger;
    host.__raid = () => {
      /* One hot meal in the fridge, and nothing else. */
      useLarder.getState().reset();
      useLarder.setState({
        meals: [
          {
            id: -1,
            itemId: 'meal-pot-of-plenty-good',
            count: 1,
            place: 'stored',
            acquiredDay: 2,
            paidMinor: 0,
            stacks: false,
          },
        ],
        places: { '-1': 'chiller' },
      });
      useThings.setState({});
    };
    host.__answer = () => {
      const { run } = useShowcase.getState();
      const kind = run?.options.find((option) => option.kind !== 'own-it')?.kind ?? '';
      useComedy.getState().answer(run?.runId ?? '', kind);
      return kind;
    };
  }, MODULES);
}

/** Nothing is timed, and no scene is due, until the loading door is off the room. */
async function seesTheRoom(page: Page): Promise<void> {
  await expect(
    page.locator('[data-testid="game-reveal"], [data-testid="flat-curtain"]'),
  ).toHaveCount(0, { timeout: 90_000 });
}

const moments = (page: Page): Promise<Moment[]> =>
  page.evaluate(() => (window as unknown as Pages).__moments);
const scenePlays = (page: Page): Promise<unknown> =>
  page.waitForFunction(
    () => (window as unknown as Pages).__moments.some((m) => m.scene !== null),
    undefined,
    { timeout: 300_000, polling: 100 },
  );

test('the opening waits for the job he chose, and leaves him a breath', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a clock.');
  test.setTimeout(500_000);
  await open(page, 1, 19 * 60);
  await seesTheRoom(page);
  /* In the kitchen. */
  await page.evaluate(() => {
    (window as unknown as Pages).__roomatePlace?.(11.6, 2, Math.PI);
  });
  await page.waitForFunction(
    () => {
      const seen = (window as unknown as Pages).__moments;
      return (seen.at(-1)?.minute ?? 0) - (seen[0]?.minute ?? 0) > 1;
    },
    undefined,
    { timeout: 60_000, polling: 50 },
  );
  /* The basket is a walk away: he is sent to it, and does it when he gets there. */
  await page.getByTestId('action-button').click({ force: true, delay: 1200 });
  await page
    .getByRole('dialog', { name: 'Around you' })
    .getByRole('button')
    .filter({ hasText: 'Fold washing' })
    .first()
    .click({ force: true });
  await page.waitForFunction(
    () => (window as unknown as Pages).__moments.at(-1)?.busy === 'at it',
    undefined,
    { timeout: 60_000, polling: 50 },
  );
  await page.screenshot({ path: testInfo.outputPath('1-at-the-job.png') });
  await scenePlays(page);
  await page.screenshot({ path: testInfo.outputPath('2-the-scene.png') });
  const seen = await moments(page);
  const begins = seen.findIndex((m) => m.scene !== null);
  const before = seen.slice(0, begins);
  const lastBusy = before.filter((m) => m.busy !== null).at(-1);
  const first = before.find((m) => m.busy !== null);
  expect(first, 'he took the job').toBeDefined();
  const [from, to, at] = [first?.minute ?? 0, lastBusy?.minute ?? 0, seen[begins]?.minute ?? 0];
  console.log(
    `at it from ${from.toFixed(1)} to ${to.toFixed(1)}, "${seen[begins]?.scene ?? ''}" at ${at.toFixed(1)} minutes; chores done ${String(before.at(-1)?.chores)}`,
  );
  expect(before.at(-1)?.chores, 'the job was finished').toBe(1);
  expect(at - to).toBeGreaterThan(BREATH_MINUTES - 0.3);
});

test('what the 3am thief takes out of the fridge feeds him', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a meal.');
  test.setTimeout(500_000);
  await open(page, 2, 3 * 60 + 19);
  /* Scenes wait for somebody who has just come in until he has walked. */
  await page.evaluate(() => {
    (window as unknown as Pages).__raid();
    (window as unknown as Pages).__roomatePlace?.(11.6, 2, Math.PI);
  });
  await scenePlays(page);
  await page.screenshot({ path: testInfo.outputPath('1-the-thief.png') });
  const hunger = (): Promise<number> =>
    page.evaluate(() => (window as unknown as Pages).__hunger());
  const before = await hunger();
  const answer = await page.evaluate(() => (window as unknown as Pages).__answer());
  /* The flat has gone on writing his needs since. */
  await page.waitForTimeout(3000);
  const after = await hunger();
  await page.screenshot({ path: testInfo.outputPath('2-fed.png') });
  console.log(`"${answer}": fed from ${before.toFixed(1)} to ${after.toFixed(1)}`);
  expect(after).toBeGreaterThan(before + 15);
});
