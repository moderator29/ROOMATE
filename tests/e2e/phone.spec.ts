/**
 * The phone, walked.
 *
 * The founder's rule for it is that an app ships when the screen behind it
 * is real, so this proves exactly that: every app on the grid is pressed,
 * and each one has to arrive somewhere — a screen of the phone's own, or a
 * screen of the game's. An icon that opened nothing would fail here.
 *
 * It also photographs the phone at whatever size the project is running at,
 * because a control nobody has looked at is a control nobody has checked.
 */

import { test, expect, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

/** Where the shots go. One folder, named for what is in it. */
const OUT = 'docs/screens/phone';

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  /* The opening scene puts the phone key away until it is answered. */
  await answerAnyBeat(page, 40_000);
}

test.describe('the phone', () => {
  /*
   * Nine apps, and six of them leave the flat for a screen of the game's,
   * so the walk reloads the world six times. On a desktop viewport that is
   * a few seconds each: the old two-minute budget ran out at the ninth app
   * and surfaced as a click that never resolved, which read as a broken
   * control and was a clock.
   */
  test.setTimeout(300_000);

  test('opens from the key, shows the flat thread, and puts itself away', async ({
    page,
  }, info) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const size = `${String(view.width)}x${String(view.height)}`;

    await openFlat(page);

    const key = page.getByTestId('phone-key');
    await expect(key).toBeVisible();
    await key.click();

    const phone = page.getByTestId('phone');
    await expect(phone).toBeVisible();
    await expect(page.getByTestId('phone-apps')).toBeVisible();
    // The phone shows the hour and the purse; the HUD's chip never peeks out from under it.
    await expect(page.getByTestId('hud-clock')).toHaveCount(0);
    await jpegShot(page, `${OUT}/apps-${size}.jpg`);

    // The flat's news, pinned on top of Messages. Day one in a clean flat
    // still has the keys message on it, so there is always something real.
    await page.getByTestId('phone-app-messages').click();
    await expect(page.getByTestId('phone-threads')).toBeVisible();
    await page.getByTestId('phone-thread-flat').click();
    await expect(page.getByTestId('phone-message').first()).toBeVisible();

    // Reading it clears the mark, and it stays cleared.
    await page.getByTestId('phone-back').click();
    await expect(page.getByTestId('phone-unread')).toHaveCount(0);
    await page.getByTestId('phone-back').click();

    await page.getByTestId('phone-app-wallet').click();
    await expect(page.getByTestId('phone-balance')).toBeVisible();
    await jpegShot(page, `${OUT}/wallet-${size}.jpg`);

    await page.getByTestId('phone-close').click();
    await expect(phone).toHaveCount(0);
    // Put away, the game is still there and still playable.
    await expect(page.getByTestId('hud')).toBeVisible();

    info.annotations.push({ type: 'frame', description: size });
  });

  test('sends a message to a roommate, who reads it and answers', async ({ page }) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const size = `${String(view.width)}x${String(view.height)}`;

    await openFlat(page);
    await page.getByTestId('phone-key').click();
    await page.getByTestId('phone-app-messages').click();
    await expect(page.getByTestId('phone-threads')).toBeVisible();

    // Who to message: the cast in the flat, each with a presence dot read
    // off the running flat.
    await page.getByTestId('phone-new-chat').click();
    await expect(page.getByTestId('phone-contacts')).toBeVisible();
    await expect(page.getByTestId('presence-dot').first()).toBeVisible();
    await jpegShot(page, `${OUT}/contacts-${size}.jpg`);

    // An awake roommate: one whose dot is not asleep.
    const awake = page
      .locator('[data-testid="phone-contact"]:has([data-presence="online"])')
      .first();
    await expect(awake).toBeVisible();
    await awake.click();
    await expect(page.getByTestId('phone-conversation')).toBeVisible();

    await page.getByTestId('phone-compose').fill('Any food left?');
    await page.getByTestId('phone-send').click();
    const mine = page.getByTestId('phone-msg-mine').last();
    await expect(mine).toContainText('Any food left?');
    await expect(page.getByTestId('phone-compose')).toHaveValue('');

    // Read, then typing, then an answer — reported by the flat, not faked.
    await expect(page.getByTestId('phone-msg-status').last()).toHaveAttribute(
      'data-status',
      'read',
      {
        timeout: 10_000,
      },
    );
    await expect(page.getByTestId('phone-msg-theirs').first()).toBeVisible({ timeout: 10_000 });
    await jpegShot(page, `${OUT}/conversation-${size}.jpg`);

    // It is still there after a reload.
    await page.reload();
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 30_000 });
    await answerAnyBeat(page, 40_000);
    await page.getByTestId('phone-key').click();
    await page.getByTestId('phone-app-messages').click();
    await expect(page.getByTestId('phone-thread-row')).toHaveCount(1);
    await jpegShot(page, `${OUT}/messages-${size}.jpg`);
    await page.getByTestId('phone-thread-row').click();
    await expect(page.getByTestId('phone-msg-mine')).toContainText('Any food left?');
  });

  test('starts a group with the flat', async ({ page }) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const size = `${String(view.width)}x${String(view.height)}`;

    await openFlat(page);
    await page.getByTestId('phone-key').click();
    await page.getByTestId('phone-app-messages').click();
    await page.getByTestId('phone-new-group').click();
    await expect(page.getByTestId('phone-group-make')).toBeDisabled();
    await page.getByTestId('phone-group-name').fill('The Flat Crew');
    const picks = page.getByTestId('phone-group-pick');
    await picks.nth(0).click();
    await picks.nth(1).click();
    await jpegShot(page, `${OUT}/group-${size}.jpg`);
    await page.getByTestId('phone-group-make').click();
    await expect(page.getByTestId('phone-conversation')).toBeVisible();
    await expect(page.getByTestId('phone-chat-who')).toContainText('The Flat Crew');
  });

  test('every app on the grid opens a screen that exists', async ({ page }) => {
    await openFlat(page);
    await page.getByTestId('phone-key').click();

    /** Each app, and what proves it arrived. */
    const apps: readonly { readonly id: string; readonly proof: string }[] = [
      { id: 'messages', proof: 'phone-threads' },
      { id: 'wallet', proof: 'phone-balance' },
      { id: 'friends', proof: 'friends-screen' },
      { id: 'work', proof: 'work-screen' },
      { id: 'shop', proof: 'shop-screen' },
      { id: 'yard', proof: 'forecourt-screen' },
      { id: 'map', proof: 'map-screen' },
      { id: 'bag', proof: 'inventory-screen' },
      { id: 'ranks', proof: 'leaderboard-screen' },
      { id: 'events', proof: 'events-screen' },
      { id: 'nosy', proof: 'nosy' },
      { id: 'notices', proof: 'phone-notices-empty' },
    ];

    const missing: string[] = [];
    for (const app of apps) {
      const onPhone = app.proof.startsWith('phone-') || app.proof === 'nosy';
      if (!(await page.getByTestId('phone').isVisible())) {
        await page.goto('/#play');
        await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
        /* The key is drawn with the HUD, which waits for the room: wait for
           the control rather than for a guessed number of milliseconds. */
        const key = page.getByTestId('phone-key');
        await expect(key).toBeVisible({ timeout: 30_000 });
        await key.click();
        await expect(page.getByTestId('phone')).toBeVisible({ timeout: 10_000 });
      }
      await page.getByTestId(`phone-app-${app.id}`).click();
      const arrived = await page
        .getByTestId(app.proof)
        .first()
        .isVisible()
        .catch(() => false);
      if (!arrived) missing.push(`${app.id} opened nothing: no "${app.proof}" on screen`);
      if (onPhone) await page.getByTestId('phone-back').click();
    }

    expect(missing, missing.join('\n')).toEqual([]);
  });

  test('Nosy answers from the game, with cards from real records', async ({ page }, info) => {
    const view = info.project.use.viewport ?? { width: 844, height: 390 };
    const size = `${String(view.width)}x${String(view.height)}`;
    await openFlat(page);
    await page.getByTestId('phone-key').click();
    await expect(page.getByTestId('phone-tonight')).toBeVisible();
    await page.getByTestId('phone-app-nosy').click();
    await expect(page.getByTestId('nosy-chip').first()).toBeVisible();
    await page.getByTestId('nosy-field').fill('Where can I eat?');
    await page.getByTestId('nosy-send').click();
    const answer = page.getByTestId('nosy-answer').last();
    await expect(answer).toHaveAttribute('data-kind', 'answer');
    await expect(answer.getByTestId('nosy-card').first()).toBeVisible();
    await jpegShot(page, `${OUT}/nosy-${size}.jpg`);
    await page.getByTestId('nosy-field').fill('Where is the moon base?');
    await page.getByTestId('nosy-send').click();
    await expect(page.getByTestId('nosy-answer').last()).not.toHaveAttribute('data-kind', 'answer');
  });
});
