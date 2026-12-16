/**
 * Two players, two phones, one flat.
 *
 * The claims the founder made the phone answer to: a player can message
 * another player, not only receive automated lines; presence is real; the
 * marks under a message are reported, never assumed; a group is started
 * with an invitation the other player accepts, and then both can send in
 * it. Nothing is mocked: a real game server is on the other end.
 *
 * Run with a server and a client already up, for example:
 *   PORT=2584 ALLOWED_ORIGINS=http://localhost:5194 pnpm --filter @roomate/server dev
 *   VITE_SERVER_URL=http://localhost:2584 pnpm --filter @roomate/client exec vite --port 5194
 *   E2E_BASE_URL=http://localhost:5194 pnpm test:e2e phone-together --project=phone
 */

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

const SLOW = 90_000;
test.setTimeout(600_000);
const OUT = 'docs/screens/phone';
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

test.afterEach(async () => {
  for (const context of open.splice(0)) await context.close();
});

async function player(
  browser: Browser,
  viewport: { width: number; height: number },
  name: string,
  characterId: string,
): Promise<Page> {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  open.push(context);
  const page = await context.newPage();
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile(name, characterId))})`,
  );
  return page;
}

async function openMessages(page: Page): Promise<void> {
  await page.bringToFront();
  await page.getByTestId('phone-key').click();
  await page.getByTestId('phone-app-messages').click();
  await expect(page.getByTestId('phone-threads')).toBeVisible();
}

test('two players message each other, then start a group by invitation', async ({
  browser,
}, info) => {
  test.skip(noServer, 'Needs a server.');
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = info.project.use.viewport ?? { width: 844, height: 390 };
  const size = `${String(viewport.width)}x${String(viewport.height)}`;

  const ada = await player(browser, viewport, 'Ada', 'boss');
  const bo = await player(browser, viewport, 'Bo', 'freeloader');

  await ada.goto('/#play');
  await expect(ada.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await ada.getByTestId('play-together').click();
  await expect
    .poll(() => new URL(ada.url()).searchParams.get('flat'), { timeout: SLOW })
    .not.toBeNull();
  const code = new URL(ada.url()).searchParams.get('flat') ?? '';
  await ada.keyboard.press('Escape');

  await bo.bringToFront();
  await bo.goto(`/?flat=${code}#play`);
  await expect(bo.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
  await expect(ada.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });

  // Ada finds Bo among the players here, online, and writes to him.
  await openMessages(ada);
  await ada.getByTestId('phone-new-chat').click();
  const boRow = ada.locator('[data-testid="phone-contact"][data-contact^="player:"]');
  await expect(boRow).toContainText('Bo', { timeout: SLOW });
  await expect(boRow.getByTestId('presence-dot')).toHaveAttribute('data-presence', 'online');
  await boRow.click();
  await ada.getByTestId('phone-compose').fill('Dinner later?');
  await ada.getByTestId('phone-send').click();
  const status = ada.getByTestId('phone-msg-status').last();
  await expect(status).toHaveAttribute('data-status', 'delivered', { timeout: SLOW });

  // Bo's phone says so, and reading it tells Ada.
  await expect(bo.getByTestId('phone-key-unread')).toBeVisible({ timeout: SLOW });
  await openMessages(bo);
  await bo.getByTestId('phone-thread-row').first().click();
  await expect(bo.getByTestId('phone-msg-theirs')).toContainText('Dinner later?');
  await expect(status).toHaveAttribute('data-status', 'read', { timeout: SLOW });
  await bo.getByTestId('phone-compose').fill('Yes. You are cooking.');
  await bo.getByTestId('phone-send').click();
  await expect(ada.getByTestId('phone-msg-theirs')).toContainText('You are cooking', {
    timeout: SLOW,
  });
  await ada.bringToFront();
  await ada.screenshot({ path: `${OUT}/together-dm-${size}.jpg`, quality: 82 });

  // A group: Ada invites Bo; Bo joins from the card in his inbox.
  await ada.getByTestId('phone-back').click();
  await ada.getByTestId('phone-new-group').click();
  await ada.getByTestId('phone-group-name').fill('Dinner crew');
  await ada.locator('[data-testid="phone-group-pick"][data-contact^="player:"]').click();
  await ada.getByTestId('phone-group-make').click();
  await expect(ada.getByTestId('phone-chat-who')).toContainText('Dinner crew', { timeout: SLOW });

  await bo.bringToFront();
  await bo.getByTestId('phone-back').click();
  await expect(bo.getByTestId('phone-invite')).toContainText('Dinner crew', { timeout: SLOW });
  await bo.screenshot({ path: `${OUT}/together-invite-${size}.jpg`, quality: 82 });
  await bo.getByTestId('phone-invite-join').click();
  // Ada's header counts Bo in once the server has him in the group.
  await expect(ada.getByTestId('phone-chat-presence')).toContainText('2 people', { timeout: SLOW });

  await ada.bringToFront();
  await ada.getByTestId('phone-compose').fill('Seven sharp.');
  await ada.getByTestId('phone-send').click();
  await expect(ada.getByTestId('phone-msg-status').last()).toHaveAttribute(
    'data-status',
    'delivered',
    { timeout: SLOW },
  );
  await bo.bringToFront();
  const groupRow = bo.getByTestId('phone-thread-row').filter({ hasText: 'Dinner crew' });
  await expect(groupRow).toBeVisible({ timeout: SLOW });
  await groupRow.click();
  await expect(bo.getByTestId('phone-msg-theirs')).toContainText('Seven sharp.', {
    timeout: SLOW,
  });
  await bo.getByTestId('phone-compose').fill('On it.');
  await bo.getByTestId('phone-send').click();
  await expect(ada.getByTestId('phone-msg-theirs').last()).toContainText('On it.', {
    timeout: SLOW,
  });
  await ada.bringToFront();
  await ada.screenshot({ path: `${OUT}/together-group-${size}.jpg`, quality: 82 });
});

test('a ticket for tonight is the box office answer, never a guess', async ({ browser }, info) => {
  test.skip(noServer, 'Needs a server.');
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = info.project.use.viewport ?? { width: 844, height: 390 };
  const size = `${String(viewport.width)}x${String(viewport.height)}`;
  const ada = await player(browser, viewport, 'Ada', 'boss');

  await ada.goto('/#play');
  await expect(ada.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await ada.getByTestId('play-together').click();
  await expect
    .poll(() => new URL(ada.url()).searchParams.get('flat'), { timeout: SLOW })
    .not.toBeNull();
  await ada.keyboard.press('Escape');
  await expect(ada.getByTestId('net-here')).toBeVisible({ timeout: SLOW });

  await ada.getByTestId('phone-key').click();
  const card = ada.getByTestId('phone-tonight');
  await expect(card).toBeVisible();
  const buy = ada.getByTestId('phone-tonight-buy');
  if ((await buy.count()) === 0) {
    // A door night: nothing to buy, and nothing claims a ticket.
    await expect(ada.getByTestId('phone-tonight-held')).toHaveCount(0);
    return;
  }
  await expect(buy).toBeEnabled({ timeout: SLOW });
  await buy.click();
  // One tap only asks: no coins move until the price is confirmed.
  await expect(ada.getByTestId('phone-tonight-confirm')).toBeVisible();
  await expect(ada.getByTestId('phone-tonight-paid')).toHaveCount(0);
  await ada.getByTestId('phone-tonight-pay').click();
  // Either the server sold it (and says what it charged) or it said why not.
  await expect(
    ada.getByTestId('phone-tonight-paid').or(ada.getByTestId('phone-tonight-refused')),
  ).toBeVisible({ timeout: SLOW });
  await ada.screenshot({ path: `${OUT}/tonight-${size}.jpg`, quality: 82 });
});
