/**
 * Typing keeps its letters (UI-330).
 *
 * In the flat, W, A, S and D walk the raccoon, space brakes, + and - zoom
 * and / opens Nosy. None of that may reach into a text field: a line to
 * the flat typed mid-play has to arrive whole, with every game key in it.
 */

import { expect, test } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy';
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

const LINE = 'Was a dasd sad? +- / wasd WASD';

test('a text field in the flat keeps W, A, S, D and every other game key', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  test.setTimeout(480_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 120_000 });

  await answerAnyBeat(page);
  /*
   * A chat on the phone: the text field a player meets mid-play. Forced
   * clicks: "stable" needs two drawn frames in a row, and a loaded test
   * machine draws about one a second.
   */
  await page.getByTestId('phone-key').click({ force: true });
  await page.getByTestId('phone-app-messages').click({ force: true });
  await page.getByTestId('phone-new-chat').click({ force: true });
  await page.getByTestId('phone-contact').first().click({ force: true });
  await expect(page.getByTestId('phone-conversation')).toBeVisible();
  const input = page.getByTestId('phone-compose');
  await expect(input).toBeVisible();
  await input.click();
  await page.keyboard.type(LINE);
  await expect(input).toHaveValue(LINE);
  /* The slash typed in the field did not open Nosy over the chat. */
  await expect(page.getByTestId('nosy-sheet')).toHaveCount(0);

  await jpegShot(page, `docs/screens/typing/chat-${String(view.width)}x${String(view.height)}.jpg`);
  expect(errors).toEqual([]);
});
