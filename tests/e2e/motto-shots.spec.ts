/**
 * The motto across the frontend, looked at (DECISIONS, 15 December: the
 * motto lives in the frontend and in the flow).
 *
 * At every playing size: the title's two beats, the calm loading states,
 * the Settings foot, the end-of-day card's sign-off, and in the flat the
 * "Never smooth." stamp on a real comedy bit's sting, the clip sheet's
 * sign-off and the pause sheet's foot. Upright is the rotate card only.
 *
 * The end-of-day card and the clip sheet are reached by setting their
 * stores through the dev server's own modules: a sim day is thirty-six
 * real minutes, and recording a clip on a software renderer takes longer
 * than the shot is worth. The cards drawn are the real ones.
 */

import { expect, test, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const OUT = 'docs/screens/motto';

/** The dev server's own modules, so a store set here is the one the app reads. */
const MODULES = {
  recap: '/src/state/dayRecap.ts',
  game: '/src/game/store.ts',
  comedy: '/src/comedy/useComedyView.ts',
} as const;

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'freeloader',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function seed(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
     window.localStorage.setItem('roomate.front.intro.v1', 'seen');
     window.localStorage.removeItem('roomate.comedy.v1');`,
  );
}

function size(page: Page): string {
  const view = page.viewportSize();
  return view === null ? 'unknown' : `${String(view.width)}x${String(view.height)}`;
}

test.describe('the motto', () => {
  test.setTimeout(600_000);

  test('upright asks to be turned', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-upright', 'Only the upright phone.');
    await seed(page);
    await page.goto('/#title');
    await expect(page.getByTestId('rotate-card')).toBeVisible({ timeout: 30_000 });
    await jpegShot(page, `${OUT}/rotate-${size(page)}.jpg`);
  });

  test('boot, title in two beats, the front door loading card', async ({ page }, info) => {
    test.skip(info.project.name === 'phone-upright', 'Upright is only the rotate card.');
    await seed(page);
    const at = size(page);
    await page.goto('/');
    await expect(page.getByTestId('boot-screen')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('calm-line')).toBeVisible();
    await jpegShot(page, `${OUT}/boot-${at}.jpg`);

    const line = page.getByTestId('motto-line');
    await expect(line).toBeVisible({ timeout: 60_000 });
    /* The first beat: calm, alone. */
    await page.waitForTimeout(500);
    await jpegShot(page, `${OUT}/title-calm-${at}.jpg`);
    /* The second has landed and settled. */
    await page.waitForTimeout(3000);
    await jpegShot(page, `${OUT}/title-${at}.jpg`);

    await page.getByTestId('front-press').click();
    await expect(page.getByTestId('play-button')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(1200);
    await jpegShot(page, `${OUT}/menu-${at}.jpg`);
    /* The front door's loading card, then the scene loading behind it:
       whichever a loaded machine is on when the shot is taken. */
    await page.getByTestId('play-button').click();
    await expect(
      page.getByTestId('front-loading').or(page.getByTestId('scene-loading')),
    ).toBeVisible({ timeout: 15_000 });
    await jpegShot(page, `${OUT}/loading-${at}.jpg`);
  });

  test('settings foot and the end-of-day sign-off', async ({ page }, info) => {
    test.skip(info.project.name === 'phone-upright', 'Upright is only the rotate card.');
    await seed(page);
    const at = size(page);
    await page.goto('/#settings');
    await expect(page.getByTestId('settings-screen')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('motto-sign-off')).toBeVisible();
    await page.getByTestId('motto-sign-off').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await jpegShot(page, `${OUT}/settings-${at}.jpg`);

    await page.evaluate(async (urls) => {
      interface Store<T> {
        readonly getState: () => T;
      }
      interface RecapModule {
        readonly reading: (state: unknown) => Record<string, unknown>;
        readonly summariseDay: (input: unknown) => unknown;
        readonly useDayRecap: Store<{
          readonly record: (summary: unknown) => void;
          readonly dismiss: () => void;
        }>;
      }
      interface GameModule {
        readonly useGameStore: Store<unknown>;
      }
      const recap = (await import(urls.recap)) as RecapModule;
      const game = (await import(urls.game)) as GameModule;
      const began = recap.reading(game.useGameStore.getState());
      const summary = recap.summariseDay({
        began: { ...began, day: 3, choresDone: 0, balance: 43_000, rentPaidThroughDay: 0 },
        now: { day: 4, choresDone: 4, balance: 61_000, rentPaidThroughDay: 0 },
        cleanliness: 72,
        needs: { hunger: 48, energy: 62, hygiene: 55, social: 35, sanity: 74 },
        daysUntilRent: 3,
        mates: [{ id: 'boss', name: 'The Boss', doing: 'Tidying' }],
        ledger: [{ minute: 460, label: 'A chore, done', kind: 'chore', amount: 4500 }],
      });
      recap.useDayRecap.getState().record(summary);
      recap.useDayRecap.getState().dismiss();
    }, MODULES);
    const card = page.getByTestId('lights-out');
    await expect(card).toBeVisible({ timeout: 15_000 });
    await expect(card.getByTestId('motto-sign-off')).toBeVisible();
    await page.waitForTimeout(1200);
    await jpegShot(page, `${OUT}/end-card-${at}.jpg`);
  });

  test('in the flat: the stamp, the clip sheet and the pause foot', async ({ page }, info) => {
    test.skip(info.project.name === 'phone-upright', 'Upright is only the rotate card.');
    await seed(page);
    const at = size(page);
    await page.goto('/?comedy=midnight-thief&pace=5#play');
    await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });

    /* The bit's sting breaks the calm; the first of a visit is stamped. */
    const stamp = page.getByTestId('motto-stamp');
    await expect(stamp).toBeVisible({ timeout: 240_000 });
    await page.waitForTimeout(700);
    await jpegShot(page, `${OUT}/stamp-${at}.jpg`);
    /* Never over the middle: it stays in the top quarter, left of centre. */
    const box = await stamp.boundingBox();
    const view = page.viewportSize();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThan((view?.height ?? 0) * 0.3);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThan((view?.width ?? 0) * 0.5);

    /* Answer, let the bit finish, and the calm comes back. */
    const sheet = page.getByTestId('comedy-choice');
    await expect(sheet).toBeVisible({ timeout: 120_000 });
    await sheet.getByRole('button').first().click();
    await expect(page.getByTestId('comedy-clip-it')).toBeVisible({ timeout: 180_000 });

    await page.evaluate(async (url) => {
      interface ViewModule {
        readonly useComedyView: {
          readonly getState: () => { readonly set: (next: unknown) => void };
        };
      }
      const view = (await import(url)) as ViewModule;
      view.useComedyView.getState().set({ clip: { kind: 'failed' } });
    }, MODULES.comedy);
    const clip = page.getByTestId('comedy-clip');
    await expect(clip.getByTestId('motto-sign-off')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(600);
    await jpegShot(page, `${OUT}/clip-sheet-${at}.jpg`);
    await page.getByTestId('comedy-clip-close').click();

    await expect(page.getByTestId('pause-button')).toBeVisible({ timeout: 60_000 });
    await page.getByTestId('pause-button').click();
    const pause = page.getByTestId('pause-sheet');
    await expect(pause).toBeVisible({ timeout: 15_000 });
    await pause.getByTestId('motto-sign-off').scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await jpegShot(page, `${OUT}/pause-${at}.jpg`);
  });
});
