import { expect, test, type CDPSession, type Page } from '@playwright/test';

/**
 * A question opens along the edge the stick stands on. While a thumb is
 * walking it waits; it opens once the thumb is off, and nothing the thumb did
 * has answered it.
 */

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32_000,
  settings: { muted: true, quality: 'low' },
  welcome: { done: [], skipped: true },
  coached: true,
});

const touch = async (
  cdp: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  at?: { readonly x: number; readonly y: number },
): Promise<void> => {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: at === undefined ? [] : [{ x: at.x, y: at.y, id: 1 }],
  });
};

/** Into the flat with a thumb down on the stick and pushed to the right. */
async function walkingThumb(page: Page, address: string): Promise<CDPSession> {
  await page.addInitScript((profile) => {
    window.localStorage.setItem('roomate.profile.v2', profile);
  }, PROFILE);
  await page.goto(address);
  const stick = page.getByTestId('joystick');
  await expect(stick).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 90_000 });
  const zone = await stick.boundingBox();
  if (zone === null) throw new Error('There is no stick.');
  const down = { x: zone.x + 70, y: zone.y + zone.height - 80 };
  const cdp = await page.context().newCDPSession(page);
  await touch(cdp, 'touchStart', down);
  for (let step = 1; step <= 4; step += 1) {
    await touch(cdp, 'touchMove', { x: down.x + step * 6, y: down.y });
  }
  await expect(stick).toHaveAttribute('data-held', '', { timeout: 20_000 });
  return cdp;
}

test('a question waits for the thumb to leave the stick', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('phone'), 'A thumb is a phone.');
  test.setTimeout(170_000);
  const cdp = await walkingThumb(page, '/?comedy=midnight-thief&pace=5&debug=1#play');
  const stick = page.getByTestId('joystick');

  /* The scene has got as far as asking him, and he is still walking. */
  await page.waitForFunction(
    async () => {
      const path = '/src/comedy/useComedyView.ts';
      const { useComedyView } = (await import(/* @vite-ignore */ path)) as {
        useComedyView: { getState: () => { choice: unknown } };
      };
      return useComedyView.getState().choice !== null;
    },
    undefined,
    { timeout: 60_000 },
  );
  const card = page.getByTestId('comedy-choice');
  await page.waitForTimeout(1_500);
  await expect(card).toHaveCount(0);
  await expect(stick).toHaveAttribute('data-held', '');
  await expect(stick).toBeVisible();
  /* He can see that he is wanted, and by whom: their line, over their head or at the edge. */
  const asking = page.locator('[data-testid^="say-"]:not([data-testid="say-local"])');
  await expect(asking).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('walking.jpg'), type: 'jpeg', quality: 80 });

  await touch(cdp, 'touchEnd');
  await expect(card).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await expect(card, 'the lift was not an answer').toBeVisible();
  await page.screenshot({ path: info.outputPath('asked.jpg'), type: 'jpeg', quality: 80 });
});

test('a thumb that never lifted walks on the moment a card has gone', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('phone'), 'A thumb is a phone.');
  test.setTimeout(170_000);
  const cdp = await walkingThumb(page, '/?debug=1#play');
  const stick = page.getByTestId('joystick');
  const push = (): Promise<number> =>
    page.evaluate(() => {
      const seen = window.__roomatePerf as { stickPush?: number } | undefined;
      return seen?.stickPush ?? -1;
    });
  await expect.poll(push, { timeout: 20_000 }).toBeGreaterThan(0);

  /* What every card over the game does while it stands (`useInputHold`). */
  const letGo = await page.evaluateHandle(async () => {
    const path = '/src/input/lifecycle.ts';
    const { holdInput } = (await import(/* @vite-ignore */ path)) as {
      holdInput: () => () => void;
    };
    return holdInput();
  });
  await expect(stick).not.toHaveAttribute('data-held', '', { timeout: 20_000 });
  expect(await push()).toBe(0);

  await letGo.evaluate((release) => {
    release();
  });
  await expect(stick).toHaveAttribute('data-held', '', { timeout: 20_000 });
  expect(await push()).toBeGreaterThan(0);

  await touch(cdp, 'touchEnd');
  await expect(stick).not.toHaveAttribute('data-held', '', { timeout: 20_000 });
  await expect.poll(push, { timeout: 20_000 }).toBe(0);
});
