/**
 * A screen closing is not a new game.
 *
 * The flat is rebuilt every time a place is opened and left, and until
 * 22 December it forgot who the player had met each time: open the Wallet
 * after two hellos and "Meet the Roommates" started again.
 */

import { expect, test, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';
import { keepVisit, openVisit } from './helpers/visit.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true, quality: 'low', reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
});
const VISIT = 'met';

interface Whereabouts {
  readonly x: number;
  readonly z: number;
  /** The nearest roommate not said hello to yet. */
  readonly next: { readonly x: number; readonly z: number } | null;
}

function whereabouts(page: Page): Promise<Whereabouts> {
  return page.evaluate(async () => {
    const address = '/src/game/store.ts';
    const { useGameStore } = (await import(/* @vite-ignore */ address)) as {
      useGameStore: {
        getState: () => {
          agents: { id: string; x: number; z: number }[];
          roommates: { id: string; met: boolean }[];
        };
      };
    };
    const { agents, roommates } = useGameStore.getState();
    const x = window.__roomatePerf?.x ?? 0;
    const z = window.__roomatePerf?.z ?? 0;
    const far = (one: { x: number; z: number }): number => Math.hypot(one.x - x, one.z - z);
    const next = agents
      .filter((one) => roommates.some((mate) => mate.id === one.id && !mate.met))
      .sort((a, b) => far(a) - far(b))[0];
    return { x, z, next: next === undefined ? null : { x: next.x, z: next.z } };
  });
}

/** Walks up to whoever is nearest and unmet, and says hello, until this many are met. */
async function meet(page: Page, count: number): Promise<void> {
  const met = page.getByTestId('quest-count');
  let last = { x: 0, z: 0 };
  let turn = 0;
  for (let step = 0; step < 120; step += 1) {
    if ((await met.textContent({ timeout: 200 }).catch(() => ''))?.startsWith(String(count)))
      return;
    const hello = page.getByTestId('greet-button');
    if ((await hello.count()) > 0) {
      await hello.dispatchEvent('click', {}, { timeout: 1000 }).catch(() => undefined);
      await page.waitForTimeout(400);
      continue;
    }
    const { x, z, next } = await whereabouts(page);
    if (next === null) break;
    /* Straight at them on the longer axis, and round whatever is in the way. */
    turn = Math.hypot(x - last.x, z - last.z) < 0.1 ? (turn + 1) % 3 : 0;
    last = { x, z };
    const [dx, dz] = [next.x - x, next.z - z];
    const across = Math.abs(dx) > Math.abs(dz);
    const straight = across ? (dx > 0 ? 'KeyD' : 'KeyA') : dz > 0 ? 'KeyS' : 'KeyW';
    const round = across ? ['KeyS', 'KeyW'] : ['KeyD', 'KeyA'];
    const key = turn === 0 ? straight : (round[turn - 1] ?? straight);
    await page.keyboard.down(key);
    await page.waitForTimeout(500);
    await page.keyboard.up(key);
  }
}

test.describe.serial('who you have met', () => {
  test.setTimeout(300_000);

  test('is still counted after the Wallet has been open', async ({ page }) => {
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
    );
    await page.goto('/?debug=1#play');
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 90_000 });
    await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 60_000 });
    await answerAnyBeat(page);
    await meet(page, 2);
    await expect(page.getByTestId('quest-count')).toHaveText(/^2 of \d$/);

    await page.getByTestId('flat-coins').click();
    await expect(page.getByTestId('jar-screen')).toBeVisible({ timeout: 30_000 });
    await page.goBack();
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('quest-count')).toHaveText(/^2 of \d$/);
    await keepVisit(page, VISIT);
  });

  test('is still counted after a reload', async ({ page }) => {
    await openVisit(page, VISIT);
    await expect(page.getByTestId('quest-count')).toHaveText(/^2 of \d$/);
  });
});
