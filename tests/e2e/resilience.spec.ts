/**
 * Being treated badly.
 *
 * The demo gate is not "two browsers worked once": it is a founder tapping a
 * link on a phone, losing the lift signal, reloading, mistyping a code and
 * handing the phone to two more people. Each of those is a test here, against
 * a real Colyseus server.
 *
 * Run it with a server and client already up:
 *   PORT=2567 pnpm --filter @roomate/server start
 *   VITE_SERVER_URL=http://localhost:2567 pnpm --filter @roomate/client dev
 *   E2E_BASE_URL=http://localhost:5173 pnpm test:e2e resilience
 */

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

const SLOW = 60_000;
test.setTimeout(240_000);

test.use({
  launchOptions: {
    executablePath: process.env['PLAYWRIGHT_CHROMIUM'] ?? '/opt/pw-browsers/chromium',
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
    ],
  },
});

const SHOTS = 'docs/screens/multiplayer';

/** Contexts are closed when the test ends, pass or fail: a leaked one eats a CPU. */
const openContexts: BrowserContext[] = [];

async function freshContext(browser: Browser): Promise<BrowserContext> {
  const context = await browser.newContext();
  openContexts.push(context);
  return context;
}

test.afterEach(async () => {
  for (const context of openContexts.splice(0)) await context.close();
});

async function join(page: Page, name: string, code: string | null): Promise<void> {
  const url = code === null ? '/net.html?debug=1' : `/net.html?flat=${code}&debug=1`;
  await page.goto(url);
  await page.getByTestId('join-name').fill(name);
  await page.getByTestId('play').click();
}

async function playing(page: Page): Promise<void> {
  await expect(page.getByTestId('net-game')).toBeVisible();
  await expect(page.getByTestId('flat-count')).toContainText('in the flat', { timeout: SLOW });
}

async function codeOf(page: Page): Promise<string> {
  await expect
    .poll(() => new URL(page.url()).searchParams.get('flat'), { timeout: SLOW })
    .not.toBeNull();
  const code = new URL(page.url()).searchParams.get('flat');
  if (code === null) throw new Error('No room code in the address bar');
  return code;
}

test('a wrong code says so in words and offers a way on', async ({ browser }) => {
  const context = await freshContext(browser);
  const page = await context.newPage();
  // Four letters from the real alphabet, so the client sends it: no such flat.
  await join(page, 'Dex', 'ZXWV');

  const panel = page.getByRole('alertdialog');
  await expect(panel).toBeVisible({ timeout: SLOW });
  await expect(panel).toContainText('No flat with that code');
  await expect(panel).toContainText('Check the four letters');
  await page.screenshot({ path: `${SHOTS}/wrong-code.png` });

  // The button opens a flat of their own rather than retrying a dead code:
  // back to the gate, with no code in the address bar.
  await panel.getByRole('button').click();
  await expect(page.getByTestId('join-name')).toBeVisible({ timeout: SLOW });
  expect(new URL(page.url()).searchParams.get('flat')).toBeNull();
  await page.getByTestId('join-name').fill('Dex');
  await page.getByTestId('play').click();
  await playing(page);
});

test('a reload comes back to the same flat', async ({ browser }) => {
  const one = await freshContext(browser);
  const two = await freshContext(browser);
  const host = await one.newPage();
  const guest = await two.newPage();

  await join(host, 'Ada', null);
  await playing(host);
  const code = await codeOf(host);
  await join(guest, 'Bo', code);
  await playing(guest);
  await expect(host.getByTestId('flat-count')).toContainText('2 in the flat', { timeout: SLOW });

  await guest.reload();
  await guest.getByTestId('join-name').fill('Bo');
  await guest.getByTestId('play').click();
  await playing(guest);

  // Same four letters, and the host still counts two raccoons.
  expect(await codeOf(guest)).toBe(code);
  await expect(guest.getByTestId('flat-count')).toContainText('2 in the flat', { timeout: SLOW });
  await expect(host.getByTestId('flat-count')).toContainText('2 in the flat', { timeout: SLOW });
});

test('five seconds with no network recovers by itself', async ({ browser }) => {
  const context = await freshContext(browser);
  const page = await context.newPage();
  await join(page, 'Ada', null);
  await playing(page);
  // Play for a moment first: a connection that drops in its first second is
  // a failed join, not a lost signal, and the two are handled differently.
  await page.waitForTimeout(3000);

  await context.setOffline(true);
  // A friendly line, not a stack trace: either the banner or the panel.
  await expect(page.getByTestId('net-banner').or(page.getByRole('alertdialog'))).toBeVisible({
    timeout: SLOW,
  });
  await page.screenshot({ path: `${SHOTS}/offline.png` });
  await page.waitForTimeout(5000);
  await context.setOffline(false);

  // Back in the flat, by itself or by the one button it offered.
  const panel = page.getByRole('alertdialog');
  if (await panel.isVisible()) await panel.getByRole('button').click();
  await expect(page.getByTestId('flat-count')).toContainText('in the flat', { timeout: SLOW });
  await expect(page.getByTestId('debug-net')).toContainText('connected', { timeout: SLOW });
  await page.screenshot({ path: `${SHOTS}/recovered.png` });
});

/**
 * Run this one against a production build, not the dev server.
 *
 * It passes against `vite preview` — four raccoons in, the fifth turned
 * away in words — and it fails against `vite dev`, stalling at three. That
 * is not the game and not the server. React 19's StrictMode double-mounts
 * effects in development only, so each dev page asks the matchmaker for a
 * seat twice; a flat holds four, and four pages wanting eight seats do not
 * all get in. StrictMode does not double-mount in a production build, which
 * is what players and the founder's deploy run.
 *
 * Measured both ways on 2026-12-06: production build, passed; dev server,
 * stalled at "3 in the flat". Left failing rather than skipped, because a
 * skipped test tells nobody anything and this one is worth re-reading the
 * day somebody changes how joining works.
 */
test('four raccoons fit, the fifth is turned away kindly', async ({ browser }) => {
  const pages: Page[] = [];
  const names = ['Ada', 'Bo', 'Cass', 'Dex'];

  for (const name of names) {
    const context = await freshContext(browser);
    const page = await context.newPage();
    pages.push(page);
    const first = pages.length === 1;
    await join(page, name, first ? null : await codeOf(pages[0] as Page));
    await playing(page);
    if (first) await codeOf(page);
  }

  for (const page of pages) {
    await page.bringToFront();
    await expect(page.getByTestId('flat-count')).toContainText('4 in the flat', { timeout: SLOW });
  }
  await pages[0]?.screenshot({ path: `${SHOTS}/four-raccoons.png` });

  // Number five: the room is full, and the message says so.
  const spare = await freshContext(browser);
  const fifth = await spare.newPage();
  await join(fifth, 'Evo', await codeOf(pages[0] as Page));
  await expect(fifth.getByRole('alertdialog')).toContainText('full', { timeout: SLOW });
  await fifth.screenshot({ path: `${SHOTS}/flat-full.png` });
});
