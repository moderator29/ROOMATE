/**
 * Screenshots of the welcome journey, at the five sizes in CLAUDE.md
 * section 3, phone first.
 *
 * Each shot seeds the profile with the steps already cleared, which is also
 * the proof that the journey resumes: the card on screen is the first step
 * the seeded player has not done.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/shell';

const BASE = {
  name: 'Player_001',
  characterId: 'boss',
  personality: 'chill',
  created: false,
  coinsMinor: 0,
  level: 1,
  xp: 0,
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
};

/** Steps already cleared, the step that should therefore show, the file name. */
const STEPS = [
  { done: [] as string[], step: 'hello', file: 'welcome-1-hello', created: false },
  { done: ['hello'], step: 'account', file: 'welcome-2-account', created: false },
  { done: ['hello', 'account'], step: 'character', file: 'welcome-3-character', created: false },
  {
    done: ['hello', 'account', 'character'],
    step: 'world',
    file: 'welcome-4-world',
    created: true,
  },
  {
    done: ['hello', 'account', 'character', 'world'],
    step: 'household',
    file: 'welcome-5-household',
    created: true,
  },
] as const;

const SHELL_STEPS = ['hello', 'account', 'character', 'world', 'household'];

async function seed(
  page: Page,
  done: readonly string[],
  created: boolean,
  skipped = false,
): Promise<void> {
  const profile = { ...BASE, created, welcome: { done: [...done], skipped } };
  const json = JSON.stringify(JSON.stringify(profile));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${json})`);
}

test.describe('welcome journey', () => {
  test('shows one card at a time, resuming where the player stopped', async ({
    page,
  }, testInfo) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    testInfo.annotations.push({ type: 'size', description: size });
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));

    for (const step of STEPS) {
      const fresh = await page.context().newPage();
      await seed(fresh, step.done, step.created);
      await fresh.goto('/#welcome');
      const screen = fresh.getByTestId('welcome-screen');
      await expect(screen).toBeVisible();
      await expect(screen).toHaveAttribute('data-step', step.step);
      await fresh.waitForTimeout(600);
      await fresh.screenshot({ path: `${OUT}/${step.file}-${size}.png` });
      await fresh.close();
    }

    // A player who skipped the tour is taken straight to the game, not back
    // to the first card.
    await seed(page, [], true, true);
    await page.goto('/#home');
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await page.getByTestId('menu-play').click();
    await expect(page).toHaveURL(/#play$/);

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('teaches the controls in the flat, beside them', async ({ page }, testInfo) => {
    // Three loads of the flat, each one compiling and warming three.js.
    test.setTimeout(180_000);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    testInfo.annotations.push({ type: 'size', description: size });

    await seed(page, SHELL_STEPS, true);
    await page.goto('/#play');
    const coach = page.getByTestId('flat-coach');
    await expect(coach).toBeVisible({ timeout: 45_000 });
    await expect(coach).toContainText('Learn to move');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/welcome-6-move-${size}.png` });

    // The pause menu is the way out of the flat, and it hides the tour.
    await page.getByTestId('pause-button').click();
    await expect(page.getByTestId('pause-sheet')).toBeVisible();
    await expect(coach).toBeHidden();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/flat-pause-${size}.png` });

    // Movement cleared, the next card points at the action button.
    const second = await page.context().newPage();
    await seed(second, [...SHELL_STEPS, 'move'], true);
    await second.goto('/#play');
    const secondCoach = second.getByTestId('flat-coach');
    await expect(secondCoach).toBeVisible({ timeout: 45_000 });
    await expect(secondCoach).toContainText('Learn to interact');
    await second.waitForTimeout(900);
    await second.screenshot({ path: `${OUT}/welcome-7-interact-${size}.png` });
    await second.close();

    // The last four steps clear on a tap, so one session walks through them.
    const third = await page.context().newPage();
    await seed(third, [...SHELL_STEPS, 'move', 'interact'], true);
    await third.goto('/#play');
    const rest = [
      { text: 'Watch your needs', file: 'welcome-8-needs' },
      { text: 'Your first job', file: 'welcome-9-quest' },
      { text: 'The way out', file: 'welcome-10-interface' },
      { text: 'You are on your own', file: 'welcome-11-freeplay' },
    ];
    const card = third.getByTestId('flat-coach');
    for (const step of rest) {
      await expect(card).toBeVisible({ timeout: 45_000 });
      await expect(card).toContainText(step.text);
      await third.waitForTimeout(700);
      await third.screenshot({ path: `${OUT}/${step.file}-${size}.png` });
      await third.getByTestId('coach-action').click();
    }
    // The journey is over: the tour does not come back.
    await expect(card).toBeHidden();
    await third.close();
  });
});
