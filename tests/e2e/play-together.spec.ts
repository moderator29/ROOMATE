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
 */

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
): Promise<Page> {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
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

async function walkOnto(page: Page, place: RegExp): Promise<void> {
  await page.getByTestId('go-key').click();
  await page
    .locator('[data-testid^="portal-"]')
    .filter({ hasText: /landing/i })
    .first()
    .click();
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', place, {
    timeout: SLOW,
  });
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

  // Ada says something; it lands over her head on Bo's screen.
  await ada.getByTestId('chat-open').click();
  await ada.getByTestId('chat-input').fill('Nice hat.');
  await ada.getByTestId('chat-send').click();
  await expect(bo.locator('[data-testid="chat-anchor"][data-kind="text"]')).toBeVisible({
    timeout: SLOW,
  });

  // Back home, Ada opens her flat; Bo follows the invite.
  await ada.keyboard.press('Escape');
  // A fresh session starts at home, which is where the invite is offered.
  await ada.reload();
  await expect(ada.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await ada.getByTestId('play-together').click();
  await expect(ada.getByTestId('copy-invite')).toBeVisible({ timeout: SLOW });
  await expect
    .poll(() => new URL(ada.url()).searchParams.get('flat'), { timeout: SLOW })
    .not.toBeNull();
  const code = new URL(ada.url()).searchParams.get('flat') ?? '';
  await bo.goto(`/?flat=${code}#play`);
  await expect(bo.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
  await expect(ada.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
  await expect(ada.locator('[data-testid="nameplate"][data-name="Bo"]')).toBeVisible({
    timeout: SLOW,
  });
  await shoot(ada, 'flat-meet');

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
  await expect(ada.getByTestId('way-out')).toBeVisible();
});
