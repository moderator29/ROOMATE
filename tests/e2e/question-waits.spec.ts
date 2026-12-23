import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';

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

interface Point {
  readonly x: number;
  readonly y: number;
}

const touch = async (
  cdp: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  at?: Point,
): Promise<void> => {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: at === undefined ? [] : [{ x: at.x, y: at.y, id: 1 }],
  });
};

/** How hard the stick pushes, as the game reads it. */
const pushOf = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const seen = window.__roomatePerf as { stickPush?: number } | undefined;
    return seen?.stickPush ?? -1;
  });

/** The scene has got as far as asking him, whether or not the card is up. */
async function asked(page: Page): Promise<void> {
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
}

/** Into the flat with a thumb down on the stick and pushed to the right. */
async function walkingThumb(
  page: Page,
  address: string,
): Promise<{ readonly cdp: CDPSession; readonly at: Point }> {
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
  return { cdp, at: { x: down.x + 24, y: down.y } };
}

test('a question waits for the thumb to leave the stick', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('phone'), 'A thumb is a phone.');
  test.setTimeout(170_000);
  const { cdp } = await walkingThumb(page, '/?comedy=midnight-thief&pace=5&debug=1#play');
  const stick = page.getByTestId('joystick');

  await asked(page);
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
  const { cdp } = await walkingThumb(page, '/?debug=1#play');
  const stick = page.getByTestId('joystick');
  await expect.poll(() => pushOf(page), { timeout: 20_000 }).toBeGreaterThan(0);

  /* What every card over the game does while it stands (`useInputHold`). */
  const letGo = await page.evaluateHandle(async () => {
    const path = '/src/input/lifecycle.ts';
    const { holdInput } = (await import(/* @vite-ignore */ path)) as {
      holdInput: () => () => void;
    };
    return holdInput();
  });
  await expect(stick).not.toHaveAttribute('data-held', '', { timeout: 20_000 });
  expect(await pushOf(page)).toBe(0);

  await letGo.evaluate((release) => {
    release();
  });
  await expect(stick).toHaveAttribute('data-held', '', { timeout: 20_000 });
  expect(await pushOf(page)).toBeGreaterThan(0);

  await touch(cdp, 'touchEnd');
  await expect(stick).not.toHaveAttribute('data-held', '', { timeout: 20_000 });
  await expect.poll(() => pushOf(page), { timeout: 20_000 }).toBe(0);
});

/** The other thumb taps a key, with the first still down where it was. */
async function otherThumbTaps(cdp: CDPSession, key: Locator, first: Point): Promise<void> {
  await expect(key).toBeVisible({ timeout: 20_000 });
  await expect(async () => {
    const was = await key.boundingBox();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(await key.boundingBox(), 'the key has come to rest').toEqual(was);
  }).toPass({ timeout: 20_000 });
  const box = await key.boundingBox();
  if (box === null) throw new Error('There is no such key.');
  const tap = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 };
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ ...first, id: 1 }, tap],
  });
  /* A lift names the finger that goes. */
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [tap] });
}

test('the other thumb answers a card while the first rests, and he walks on', async ({
  page,
}, info) => {
  test.skip(!info.project.name.startsWith('phone'), 'A thumb is a phone.');
  test.setTimeout(170_000);
  const { cdp, at } = await walkingThumb(page, '/?debug=1#play');
  const stick = page.getByTestId('joystick');
  const sheet = page.getByTestId('pause-sheet');

  await otherThumbTaps(cdp, page.getByTestId('pause-button'), at);
  await expect(sheet).toBeVisible({ timeout: 20_000 });
  await expect(stick).not.toHaveAttribute('data-held', '', { timeout: 20_000 });
  await page.screenshot({ path: info.outputPath('resting.jpg'), type: 'jpeg', quality: 80 });

  await otherThumbTaps(cdp, page.getByTestId('pause-resume'), at);
  await expect(sheet).toHaveCount(0, { timeout: 20_000 });
  await expect(stick).toHaveAttribute('data-held', '', { timeout: 20_000 });
  await expect.poll(() => pushOf(page), { timeout: 20_000 }).toBeGreaterThan(0);
  await touch(cdp, 'touchEnd');
});

test('a held key is asked nothing, and walks on when a card has gone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'A key is a key at any size.');
  test.setTimeout(170_000);
  await page.addInitScript((profile) => {
    window.localStorage.setItem('roomate.profile.v2', profile);
  }, PROFILE);
  await page.goto('/?comedy=midnight-thief&pace=5&debug=1#play');
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 90_000 });
  /* Whether he is being walked, and by what: read where the game reads it. */
  const drivenBy = (): Promise<string> =>
    page.evaluate(async () => {
      const [store, drive] = ['/src/input/walking.ts', '/src/input/drive.ts'];
      const { useWalking } = (await import(/* @vite-ignore */ store)) as {
        useWalking: { getState: () => { walking: boolean } };
      };
      const { driveNow } = (await import(/* @vite-ignore */ drive)) as {
        driveNow: { device: string };
      };
      return useWalking.getState().walking ? driveNow.device : 'resting';
    });

  /* Paused and back with the key down all the while: he goes on. */
  await page.keyboard.down('ArrowDown');
  await expect.poll(drivenBy, { timeout: 20_000 }).toBe('keys');
  await page.getByTestId('pause-button').dispatchEvent('click');
  await expect(page.getByTestId('pause-sheet')).toBeVisible({ timeout: 20_000 });
  await expect.poll(drivenBy, { timeout: 20_000 }).toBe('resting');
  await page.getByTestId('pause-resume').dispatchEvent('click');
  await expect.poll(drivenBy, { timeout: 20_000 }).toBe('keys');

  await asked(page);
  const card = page.getByTestId('comedy-choice');
  await page.waitForTimeout(1_500);
  await expect(card).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('key.jpg'), type: 'jpeg', quality: 80 });
  await page.keyboard.up('ArrowDown');
  await expect(card).toBeVisible({ timeout: 15_000 });
});
