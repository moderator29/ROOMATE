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
import { keepVisit, openVisit } from './helpers/visit.ts';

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
  /* A scene rests the phone key until it is answered. */
  await answerAnyBeat(page);
}

test.describe('the phone', () => {
  /* Each place draws its own screen and each return draws the room again. */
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
    const pauseAt = await page.getByTestId('pause-button').boundingBox();
    await key.click();

    const phone = page.getByTestId('phone');
    await expect(phone).toBeVisible();
    const places = page.getByTestId('phone-places').getByRole('button');
    await expect(places).toHaveCount(5);
    await expect(places.first()).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(places.nth(1)).toBeFocused();
    // Nothing behind it has moved: taking the focus once scrolled the whole game aside.
    expect(await page.getByTestId('pause-button').boundingBox()).toEqual(pauseAt);
    // Upright the status row stays in sight above the phone; sideways the phone has its own.
    if (view.height > view.width) {
      const row = await page.getByTestId('hud-clock').boundingBox();
      const sheet = await phone.boundingBox();
      expect((row?.y ?? 0) + (row?.height ?? 0)).toBeLessThanOrEqual(sheet?.y ?? 0);
    } else await expect(page.getByTestId('hud-clock')).toHaveCount(0);
    // The stick and the keys step out while it is up.
    await expect(page.getByTestId('hud-actions')).toBeHidden();
    await expect(page.getByTestId('joystick')).toBeHidden();
    await jpegShot(page, `${OUT}/places-${size}.jpg`);

    // The flat's news, pinned on top of Messages. Day one in a clean flat
    // still has the keys message on it, so there is always something real.
    await page.getByTestId('phone-place-mates').click();
    await page.getByTestId('phone-app-messages').click();
    await expect(page.getByTestId('phone-threads')).toBeVisible();
    await page.getByTestId('phone-thread-flat').click();
    await expect(page.getByTestId('phone-message').first()).toBeVisible();

    // Reading it clears the mark, and it stays cleared.
    await page.getByTestId('phone-back').click();
    await expect(page.getByTestId('phone-unread')).toHaveCount(0);
    await page.getByTestId('phone-back').click();
    await expect(page.getByTestId('phone-mates')).toBeVisible();
    await jpegShot(page, `${OUT}/mates-${size}.jpg`);

    await page.getByTestId('phone-close').click();
    await expect(phone).toHaveCount(0);
    // Put away, the game is still there and still playable.
    await expect(page.getByTestId('hud')).toBeVisible();

    info.annotations.push({ type: 'frame', description: size });
  });

  test('starts a group with the flat', async ({ page }) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const size = `${String(view.width)}x${String(view.height)}`;

    await openFlat(page);
    await page.getByTestId('phone-key').click();
    await page.getByTestId('phone-place-mates').click();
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

  test('every place opens, and Back comes home to the phone', async ({ page }) => {
    await openFlat(page);
    await page.getByTestId('phone-key').click();

    /** Each place, and what proves it arrived. */
    const places = [
      { id: 'flat', proof: 'home-screen' },
      { id: 'me', proof: 'den-screen' },
      { id: 'city', proof: 'map-screen' },
      { id: 'wallet', proof: 'jar-screen' },
    ] as const;
    for (const place of places) {
      await page.getByTestId(`phone-place-${place.id}`).click();
      await expect(page.getByTestId(place.proof)).toBeVisible({ timeout: 30_000 });
      await page.goBack();
      await expect(page.getByTestId('phone-places')).toBeVisible({ timeout: 60_000 });
    }

    // Mates lives on the phone: its lists, then Back to the places.
    await page.getByTestId('phone-place-mates').click();
    await page.getByTestId('phone-app-notices').click();
    await expect(page.getByTestId('phone-notices-empty')).toBeVisible();
    await page.getByTestId('phone-back').click();
    await page.getByTestId('phone-back').click();
    await expect(page.getByTestId('phone-places')).toBeVisible();

    // Back once more puts the phone away and stays in the game. The flat is
    // being built again under it, at two frames a second on a drawn GPU.
    await page.goBack();
    await expect(page.getByTestId('phone')).toHaveCount(0, { timeout: 30_000 });
    await expect(page.getByTestId('hud')).toBeVisible();
  });

  test('Nosy answers from the game, with cards from real records', async ({ page }, info) => {
    const view = info.project.use.viewport ?? { width: 844, height: 390 };
    const size = `${String(view.width)}x${String(view.height)}`;
    await openFlat(page);
    await page.getByTestId('phone-key').click();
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

test.describe.serial('a message on the phone', () => {
  test.setTimeout(300_000);
  const VISIT = 'message';

  test('sends a message to a roommate, who reads it and answers', async ({ page }) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const size = `${String(view.width)}x${String(view.height)}`;

    await openFlat(page);
    await page.getByTestId('phone-key').click();
    await page.getByTestId('phone-place-mates').click();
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
    await keepVisit(page, VISIT);
  });

  test('the message is still there after a reload', async ({ page }) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const size = `${String(view.width)}x${String(view.height)}`;

    await openVisit(page, VISIT);
    await answerAnyBeat(page);
    await page.getByTestId('phone-key').click();
    await page.getByTestId('phone-place-mates').click();
    await page.getByTestId('phone-app-messages').click();
    await expect(page.getByTestId('phone-thread-row')).toHaveCount(1);
    await jpegShot(page, `${OUT}/messages-${size}.jpg`);
    await page.getByTestId('phone-thread-row').click();
    await expect(page.getByTestId('phone-msg-mine')).toContainText('Any food left?');
  });
});
