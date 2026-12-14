/**
 * The Sound panel in Settings, at the playing sizes: five sliders (master,
 * effects, music, ambience, voices), each bound to its own profile field,
 * with a clean console. The panel is shot on its own so the five rows can
 * be read beside each other.
 */

import { test, expect } from '@playwright/test';

const OUT = 'docs/screens/settings';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  settings: { muted: false, ambienceVolume: 0.6, voiceVolume: 0.9 },
  welcome: { done: ['hello', 'freeplay'], skipped: true },
};

test('the Sound panel holds five sliders, each on its own setting', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  test.skip(viewport.height > viewport.width, 'Upright shows the rotate card, not Settings.');
  const size = `${String(viewport.width)}x${String(viewport.height)}`;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const json = JSON.stringify(JSON.stringify(PROFILE));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${json})`);
  await page.goto('/#settings');
  await expect(page.getByTestId('settings-screen')).toBeVisible();
  await page.getByTestId('settings-tab-sound').click();

  for (const id of [
    'master-volume',
    'sound-volume',
    'music-volume',
    'ambience-volume',
    'voice-volume',
  ]) {
    await expect(page.getByTestId(id)).toHaveCount(1);
  }
  await expect(page.getByTestId('ambience-volume')).toHaveValue('60');
  await expect(page.getByTestId('voice-volume')).toHaveValue('90');

  await page.getByTestId('voice-volume').fill('40');
  const stored = await page.evaluate(
    "JSON.parse(window.localStorage.getItem('roomate.profile.v2') || '{}').settings.voiceVolume",
  );
  expect(stored).toBe(0.4);

  await page.getByTestId('ambience-volume').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/sound-${size}.jpg`, quality: 80, timeout: 60_000 });
  expect(errors).toEqual([]);
});
