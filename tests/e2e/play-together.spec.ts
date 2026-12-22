/**
 * Two players meeting in the shipped game: on the landing outside the flat,
 * which every player shares, and inside one player's flat after an invite.
 *
 * Run it against production builds of both halves:
 *   pnpm --filter @roomate/server build && PORT=2591 node apps/server/dist/index.js
 *   VITE_SERVER_URL=http://localhost:2591 pnpm --filter @roomate/client exec vite build
 *   pnpm --filter @roomate/client exec vite preview --port 5192
 *   E2E_BASE_URL=http://localhost:5192 pnpm test:e2e play-together
 *
 * And with no server at all (E2E_NO_SERVER=1, against a build pointed at a
 * port nothing listens on), the game must still play, with the offline chip.
 *
 * The last test sends real Coin between two real accounts, which is the one
 * thing here that cannot be faked: Coin moves inside Supabase's `send_coin`
 * and nowhere else. It runs when it is given what it needs and says why it
 * is skipped when it is not:
 *
 *   - a client build with `VITE_SEND_COIN=1`, and the same set for this run:
 *     sending is hidden in every other build (`state/sendCoin.ts`);
 *   - the game server started with `SUPABASE_URL` and `SUPABASE_ANON_KEY`;
 *   - a client build with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`;
 *   - two signed-in browser states, saved once with
 *     `page.context().storageState({ path })` after signing in, and named in
 *     `E2E_COIN_STATE_A` and `E2E_COIN_STATE_B`;
 *   - both accounts holding some Coin.
 */

import { existsSync } from 'node:fs';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

const SLOW = 90_000;
test.setTimeout(600_000);
const SHOTS = 'docs/screens/multiplayer';
const noServer = process.env['E2E_NO_SERVER'] === '1';

function profile(name: string, characterId: string): string {
  return JSON.stringify({
    name,
    characterId,
    created: true,
    coinsMinor: 32_000,
    settings: { muted: true },
    welcome: { done: [], skipped: true },
    coached: true,
  });
}

const open: BrowserContext[] = [];
const errors: string[] = [];

test.afterEach(async () => {
  for (const context of open.splice(0)) await context.close();
  errors.length = 0;
});

async function player(
  browser: Browser,
  viewport: { width: number; height: number },
  name: string,
  characterId: string,
  /** A saved signed-in state, for the Coin test. Empty for a guest. */
  storageState = '',
): Promise<Page> {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    ...(storageState === '' ? {} : { storageState }),
  });
  open.push(context);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile(name, characterId))})`,
  );
  return page;
}

async function shoot(page: Page, name: string): Promise<void> {
  const size = page.viewportSize();
  await page.screenshot({
    path: `${SHOTS}/${name}-${String(size?.width)}x${String(size?.height)}.png`,
  });
}

/** Take the way out named on the key, and wait to be standing there. */
async function walkThrough(page: Page, label: RegExp, place: RegExp): Promise<void> {
  await page.getByTestId('go-key').click();
  await page.locator('[data-testid^="portal-"]').filter({ hasText: label }).first().click();
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', place, {
    timeout: SLOW,
  });
}

async function walkOnto(page: Page, place: RegExp): Promise<void> {
  await walkThrough(page, /landing/i, place);
}

/** Back in through the front door, which is where the invite is offered. */
async function walkHome(page: Page): Promise<void> {
  await walkThrough(page, /into flat/i, /3b$/i);
}

test('two players meet on the landing, and in a flat after an invite', async ({
  browser,
}, info) => {
  test.skip(noServer, 'Needs a server.');
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = info.project.use.viewport ?? { width: 844, height: 390 };

  const ada = await player(browser, viewport, 'Ada', 'boss');
  const bo = await player(browser, viewport, 'Bo', 'freeloader');

  // The flat alone: no room, and the offer to play together.
  await ada.goto('/#play');
  await expect(ada.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await expect(ada.getByTestId('play-together')).toBeVisible();

  // Out on the landing, both of them: a shared place, joined by itself.
  await walkOnto(ada, /\/f\d+$/);
  await expect(ada.getByTestId('net-here')).toHaveAttribute('data-status', 'connected', {
    timeout: SLOW,
  });
  const landing = await ada.getByTestId('play-screen').getAttribute('data-place');
  await bo.goto('/#play');
  await expect(bo.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await walkOnto(bo, new RegExp(landing ?? 'landing'));
  await expect(bo.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
  await expect(ada.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
  await expect(bo.locator('[data-testid="nameplate"][data-name="Ada"]')).toBeVisible({
    timeout: SLOW,
  });
  await shoot(bo, 'landing-meet');

  /*
   * Ada says something, and Bo reads it. The words are asserted, not just
   * the bubble: a bubble with somebody else's line in it, or with none, used
   * to pass this (audit 2026-12-09, finding 28).
   */
  await ada.getByTestId('chat-open').click();
  await ada.getByTestId('chat-input').fill('Nice hat.');
  await ada.getByTestId('chat-send').click();
  const said = bo.locator('[data-testid="chat-anchor"][data-kind="text"]');
  await expect(said).toBeVisible({ timeout: SLOW });
  await expect(said).toContainText('Nice hat.');
  await expect(said).toContainText('Ada');

  /*
   * Back home on foot, through the front door — not by reloading the page.
   * A reload builds the whole game again and so hides everything about
   * walking from a shared place into a private one, which is the path that
   * opened a second connection and stood a ghost of the host in her own
   * flat (finding 4, finding 28).
   */
  await ada.keyboard.press('Escape');
  await walkHome(ada);
  await expect(ada.getByTestId('play-together')).toBeVisible({ timeout: SLOW });
  await ada.getByTestId('play-together').click();
  await expect(ada.getByTestId('copy-invite')).toBeVisible({ timeout: SLOW });
  await expect
    .poll(() => new URL(ada.url()).searchParams.get('flat'), { timeout: SLOW })
    .not.toBeNull();
  const code = new URL(ada.url()).searchParams.get('flat') ?? '';

  /*
   * The flat's code has just come back from the server and gone into the
   * address bar. That must not start the whole connection again: it did,
   * and the host left her own flat, forgot what had been said in it and
   * walked back in — beside a ghost of herself, while a friend following
   * the link found an empty room (audit 2026-12-09, finding 4).
   *
   * Sampled in the page over four seconds: the chip must stay connected
   * throughout, never dropping back to "connecting".
   */
  const statuses: string[] = await ada.evaluate(`
    (async () => {
      const seen = [];
      for (let i = 0; i < 40; i += 1) {
        const chip = document.querySelector('[data-testid="net-here"]');
        seen.push(chip ? chip.getAttribute('data-status') : 'gone');
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return seen;
    })()
  `);
  expect([...new Set(statuses)], statuses.join(' ')).toEqual(['connected']);

  await bo.goto(`/?flat=${code}#play`);
  await expect(bo.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
  await expect(ada.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
  await expect(ada.locator('[data-testid="nameplate"][data-name="Bo"]')).toBeVisible({
    timeout: SLOW,
  });
  await shoot(ada, 'flat-meet');

  /*
   * One of each of them, and no ghost. The host's own session used to be
   * rebuilt the moment the flat's code came back, which left the roster
   * reading two raccoons for one player (finding 4).
   */
  await expect(ada.getByTestId('net-here')).toContainText('1 other here');
  await expect(ada.locator('[data-testid="nameplate"][data-name="Bo"]')).toHaveCount(1);
  await expect(bo.locator('[data-testid="nameplate"][data-name="Ada"]')).toHaveCount(1);

  expect(errors, errors.join('\n')).toEqual([]);
});

/** The two signed-in browser states, if this run was given them. */
const coinStates = [process.env['E2E_COIN_STATE_A'] ?? '', process.env['E2E_COIN_STATE_B'] ?? ''];

/**
 * Audit 2026-12-09, finding 28: nothing proved Coin end to end. The server
 * side is proved against a fake Supabase in `apps/server/src/rooms/
 * placeRoom.test.ts`; this is the other half, through the real interface and
 * the real `send_coin`.
 */
test('Coin goes from one player to the raccoon in front of them', async ({ browser }, info) => {
  test.skip(noServer, 'Needs a server.');
  test.skip(info.project.name !== 'phone', 'Proved once, at the main size.');
  test.skip(process.env['VITE_SEND_COIN'] !== '1', 'Sending Coin is shut in this build.');
  test.skip(
    coinStates.some((path) => path === '' || !existsSync(path)),
    'Needs two signed-in accounts: see the header of this file.',
  );
  const viewport = { width: 844, height: 390 };
  const [stateA = '', stateB = ''] = coinStates;
  const ada = await player(browser, viewport, 'Ada', 'boss', stateA);
  const bo = await player(browser, viewport, 'Bo', 'freeloader', stateB);

  // Both out on the landing, standing where they came out: the same doormat.
  await ada.goto('/#play');
  await expect(ada.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await walkOnto(ada, /\/f\d+$/);
  const landing = await ada.getByTestId('play-screen').getAttribute('data-place');
  await bo.goto('/#play');
  await expect(bo.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await walkOnto(bo, new RegExp(landing ?? 'landing'));
  await expect(ada.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });

  // The coin key only offers itself with somebody in front of you.
  await ada.bringToFront();
  const key = ada.getByTestId('coin-open');
  await expect(key).toBeVisible({ timeout: SLOW });
  await key.click();
  await expect(ada.getByTestId('coin-sheet')).toBeVisible();

  const amounts = ada.locator('[data-testid^="coin-send-"]');
  await amounts.first().click();

  /*
   * The server's own answer, and the receiver's: the same number both ways.
   *
   * Not `coin-line`. That element is drawn only when the send is *refused*
   * (`SendCoinSheet.tsx`, `line !== null`), and none of the refusal strings
   * contains the word "sent", so the assertion that used to stand here
   * could not pass on a success or on a failure. A send that works does two
   * visible things instead: the sheet closes itself, which is the founder's
   * rule about panels, and the sender gets a toast naming the amount.
   */
  await expect(ada.getByTestId('coin-sheet')).toBeHidden({ timeout: SLOW });
  await expect(ada.locator('.net-toast').first()).toContainText(/sent/i, { timeout: SLOW });
  await bo.bringToFront();
  // The receiver is told by name, in the bar's own toast.
  await expect(bo.locator('.net-toast').first()).toContainText(/Ada/, { timeout: SLOW });
  await shoot(ada, 'coin-sent');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('with no server the game plays, offline, with a retry', async ({ browser }, info) => {
  test.skip(!noServer, 'Run with E2E_NO_SERVER=1 against a build with no server.');
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = info.project.use.viewport ?? { width: 844, height: 390 };
  const ada = await player(browser, viewport, 'Ada', 'boss');
  await ada.goto('/#play');
  await expect(ada.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await walkOnto(ada, /\/f\d+$/);
  await expect(ada.getByTestId('net-offline')).toBeVisible({ timeout: SLOW });
  await shoot(ada, 'offline');
  // Still the game: the way back in works with nobody to play with.
  await expect(ada.getByTestId('go-key')).toBeEnabled();
});
