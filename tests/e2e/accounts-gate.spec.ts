/**
 * Login first: the gate before the game, every step behind it, and the
 * ten-day rule, with the account routes and Supabase answered in the page.
 * Nothing leaves the machine and no email is sent.
 *
 * Needs a dev server built with a (stand-in) account server, so the gate is
 * on. Run it against one:
 *
 *   VITE_SUPABASE_URL=https://stub.supabase.test VITE_SUPABASE_PUBLISHABLE_KEY=stub \
 *     pnpm --filter @roomate/client exec vite --port 5190 --strictPort
 *   E2E_ACCOUNTS=1 E2E_BASE_URL=http://localhost:5190 pnpm test:e2e accounts-gate
 *
 * Skipped otherwise. Stills of every screen at every playing size go to
 * `docs/screens/accounts-16dec/`.
 */

import { test, expect, type Page, type Route } from '@playwright/test';

const SUPABASE = 'https://stub.supabase.test';
const USER_ID = '6f4f2d1c-8b8e-4a51-9f2a-1d2c3b4a5e6f';
const EMAIL = 'pebble@example.com';
const DAY = 24 * 60 * 60 * 1000;
const SHOTS = 'docs/screens/accounts-16dec';

test.skip(process.env['E2E_ACCOUNTS'] !== '1', 'Needs a build with an account server (see top).');

function b64url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

/** An unsigned token in the shape the client decodes. Nothing checks its signature here. */
function token(): string {
  const exp = Math.floor(Date.now() / 1000) + 24 * 3600;
  return [
    b64url({ alg: 'HS256', typ: 'JWT' }),
    b64url({
      sub: USER_ID,
      exp,
      aud: 'authenticated',
      role: 'authenticated',
      email: EMAIL,
      session_id: 's1',
    }),
    'stand-in-signature',
  ].join('.');
}

const USER = {
  id: USER_ID,
  aud: 'authenticated',
  role: 'authenticated',
  email: EMAIL,
  app_metadata: {},
  user_metadata: { raccoon: 'boss' },
  created_at: '2026-12-16T12:00:00Z',
};

interface Stand {
  username: string | null;
  readonly calls: string[];
}

function json(route: Route, body: unknown, status = 200): Promise<void> {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

/** Answers `/api/auth/*` and the stand-in Supabase project for one page. */
async function stand(page: Page, start: Partial<Stand> = {}): Promise<Stand> {
  const state: Stand = { username: null, calls: [], ...start };
  const session = (): object => ({
    session: { access_token: token(), refresh_token: 'refresh-1' },
    username: state.username,
    raccoon: 'boss',
  });

  await page.route('**/api/auth/*', async (route) => {
    const action = new URL(route.request().url()).pathname.split('/').pop() ?? '';
    const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
    state.calls.push(action);
    switch (action) {
      case 'status':
        return json(route, { ready: true });
      case 'signup-start':
      case 'reset-start':
        return json(route, { ok: true, resendAfterS: 30 });
      case 'signup-verify':
        return body['code'] === '1234'
          ? json(route, session())
          : json(route, { error: 'code', triesLeft: 3 }, 400);
      case 'username-check': {
        const name = String(body['username']);
        return name.toLowerCase() === 'pebble'
          ? json(route, {
              username: name,
              available: false,
              problem: 'taken',
              suggestions: ['pebble_den', 'pebble42', 'night.pebble', 'the.pebble'],
            })
          : json(route, { username: name, available: true, problem: null, suggestions: [] });
      }
      case 'username-claim':
        state.username = String(body['username']);
        return json(route, { username: state.username });
      case 'login':
        return body['password'] === 'bins-at-midnight'
          ? json(route, session())
          : json(route, { error: 'credentials' }, 401);
      case 'reset-verify':
        return json(route, { grant: 'g'.repeat(43) });
      case 'reset-finish':
        return json(route, session());
      default:
        return json(route, { error: 'invalid' }, 404);
    }
  });

  await page.route(`${SUPABASE}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/auth/v1/user') return json(route, USER);
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204 });
    if (url.pathname.startsWith('/rest/v1/profiles')) {
      const row = { display_name: 'New Roommate', handle: state.username };
      const single = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object');
      return json(route, single ? row : [row]);
    }
    if (url.pathname.startsWith('/rest/v1/rpc/')) return json(route, null);
    return json(route, []);
  });
  return state;
}

/** A session as the client stores it, for a browser that was signed in before. */
async function storedSession(page: Page, lastActive: number): Promise<void> {
  const stored = {
    access_token: token(),
    refresh_token: 'refresh-1',
    token_type: 'bearer',
    expires_in: 86_400,
    expires_at: Math.floor(Date.now() / 1000) + 86_400,
    user: USER,
  };
  await page.addInitScript(
    ([value, last]) => {
      window.localStorage.setItem('roomate.auth', value);
      window.localStorage.setItem('roomate.auth.lastActive', last);
    },
    [JSON.stringify(stored), String(lastActive)] as const,
  );
}

const sizeOf = (page: Page): string => {
  const view = page.viewportSize();
  return view === null ? 'unknown' : `${String(view.width)}x${String(view.height)}`;
};

const upright = (page: Page): boolean => {
  const view = page.viewportSize();
  return view !== null && view.height > view.width;
};

async function still(page: Page, name: string): Promise<void> {
  await page.waitForTimeout(450);
  await page.screenshot({
    path: `${SHOTS}/${name}-${sizeOf(page)}.jpg`,
    quality: 80,
    type: 'jpeg',
  });
}

test('upright, the gate asks the phone to be turned', async ({ page }) => {
  test.skip(!upright(page), 'Only the upright size.');
  await stand(page);
  await page.goto('/');
  await expect(page.getByTestId('rotate-card')).toBeVisible({ timeout: 30_000 });
  await still(page, 'rotate');
});

test.describe('at the playing sizes', () => {
  test.beforeEach(({ page }) => {
    test.skip(upright(page), 'Upright gets the rotate card.');
  });

  test('a new player signs up, types the code and picks a name', async ({ page }) => {
    test.setTimeout(120_000);
    const state = await stand(page);
    await page.goto('/');
    await expect(page.getByTestId('account-welcome')).toBeVisible({ timeout: 30_000 });
    /* Required: there is no way round it. */
    await expect(page.getByTestId('account-close')).toHaveCount(0);
    await still(page, 'welcome');

    await page.getByTestId('account-welcome-signup').click();
    await expect(page.getByTestId('account-signup')).toBeVisible();
    await still(page, 'signup');
    await page.getByTestId('account-email').fill(EMAIL);
    await page.getByTestId('account-password').fill('Bins at midnight, 4 of us!');
    await expect(page.getByTestId('account-strength')).toHaveAttribute('data-strength', 'strong');
    await still(page, 'signup-filled');
    await page.keyboard.press('Enter');

    await expect(page.getByTestId('account-code-step')).toBeVisible();
    await expect(page.getByTestId('account-line')).toContainText(EMAIL);
    await expect(page.getByTestId('account-resend')).toBeDisabled();
    await expect(page.getByTestId('account-resend')).toContainText(/New code in \d+s/);
    await still(page, 'code');

    /* A wrong code: the boxes clear and the line is ours. */
    await page.getByTestId('account-code').fill('9999');
    await expect(page.getByTestId('account-refusal')).toHaveText(
      "That code didn't match. 3 tries left.",
    );
    await expect(page.getByTestId('account-code')).toHaveValue('');
    await still(page, 'code-wrong');

    /* A pasted code with a space in it still lands in the four boxes. */
    await page.getByTestId('account-code').focus();
    await page.evaluate(() => {
      const box = document.querySelector<HTMLInputElement>('[data-testid="account-code"]');
      const data = new DataTransfer();
      data.setData('text', '12 34');
      box?.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
      );
    });

    await expect(page.getByTestId('account-username-step')).toBeVisible();
    await still(page, 'username');
    await page.getByTestId('account-username').fill('Pebble');
    await expect(page.getByTestId('account-suggestions')).toBeVisible();
    await expect(page.getByTestId('account-suggestion')).toHaveCount(4);
    await expect(page.getByTestId('account-submit')).toBeDisabled();
    await still(page, 'username-taken');

    await page.getByTestId('account-suggestion').first().click();
    await expect(page.getByTestId('account-username')).toHaveValue('pebble_den');
    await expect(page.getByText('It is yours if you want it.')).toBeVisible();
    await still(page, 'username-free');
    await page.getByTestId('account-submit').click();

    await expect(page.getByTestId('account-gate')).toHaveCount(0, { timeout: 15_000 });
    expect(state.username).toBe('pebble_den');
    expect(state.calls).toContain('signup-verify');
  });

  test('a returning player signs in with a username, and a wrong password says so', async ({
    page,
  }) => {
    await stand(page, { username: 'Pebble' });
    await page.goto('/');
    await page.getByTestId('account-welcome-signin').click();
    await expect(page.getByTestId('account-signin')).toBeVisible();
    await still(page, 'signin');
    await page.getByTestId('account-identifier').fill('pebble');
    await page.getByTestId('account-password').fill('wrong-password');
    await page.getByTestId('account-submit').click();
    await expect(page.getByTestId('account-refusal')).toHaveText('That name or password is wrong.');
    await still(page, 'signin-wrong');
    await page.getByTestId('account-password').fill('bins-at-midnight');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('account-gate')).toHaveCount(0, { timeout: 15_000 });
  });

  test('forgot password: a code, then a new password, then straight in', async ({ page }) => {
    await stand(page, { username: 'Pebble' });
    await page.goto('/');
    await page.getByTestId('account-welcome-signin').click();
    await page.getByTestId('account-forgot').click();
    await expect(page.getByTestId('account-forgot-step')).toBeVisible();
    await still(page, 'forgot');
    await page.getByTestId('account-identifier').fill('pebble');
    await page.getByTestId('account-submit').click();
    await expect(page.getByTestId('account-line')).toHaveText(
      'If that account exists, a code is on its way.',
    );
    await page.getByTestId('account-code').fill('4321');
    await expect(page.getByTestId('account-newpass-step')).toBeVisible();
    await page.getByTestId('account-password').fill('A brand new one, 7!');
    await still(page, 'newpass');
    await page.getByTestId('account-submit').click();
    await expect(page.getByTestId('account-gate')).toHaveCount(0, { timeout: 15_000 });
  });

  test('a browser that played in the last ten days walks straight in', async ({ page }) => {
    const state = await stand(page, { username: 'Pebble' });
    await storedSession(page, Date.now() - 2 * DAY);
    await page.goto('/');
    await expect(page.getByTestId('boot-screen')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('account-card')).toHaveCount(0);
    expect(state.calls).not.toContain('login');
  });

  test('after ten days without playing, it asks again', async ({ page }) => {
    await stand(page, { username: 'Pebble' });
    await storedSession(page, Date.now() - 11 * DAY);
    await page.goto('/');
    await expect(page.getByTestId('account-welcome')).toBeVisible({ timeout: 30_000 });
    expect(await page.evaluate(() => window.localStorage.getItem('roomate.auth'))).toBeNull();
  });

  test('signed in without a username, the gate asks for one first', async ({ page }) => {
    await stand(page, { username: null });
    await storedSession(page, Date.now());
    await page.goto('/');
    await expect(page.getByTestId('account-username-step')).toBeVisible({ timeout: 30_000 });
  });
});
