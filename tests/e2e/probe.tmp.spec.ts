import { test } from '@playwright/test';

test('probe', async ({ page }) => {
  test.setTimeout(120_000);
  const profile = {
    name: 'Scrapper', characterId: 'boss', personality: 'chill', created: true,
    coinsMinor: 0, level: 1, xp: 0,
    settings: { soundVolume: 0.8, musicVolume: 0.5, muted: false, quality: 'auto', reducedMotion: false },
    stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
    welcome: { done: ['hello', 'account', 'character', 'world', 'household'], skipped: false },
  };
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(profile))})`,
  );
  await page.goto('/#play');
  await page.waitForTimeout(10_000);
  for (let i = 0; i < 6; i += 1) {
    const done = await page.evaluate(
      `JSON.parse(window.localStorage.getItem('roomate.profile.v2')).welcome.done.join(',')`,
    );
    const coach = await page.evaluate(
      `document.querySelector('[data-testid="flat-coach"]') ? 'coach' : 'none'`,
    );
    const room = await page.evaluate(
      `document.querySelector('[data-testid="room-title"]')?.textContent ?? '-'`,
    );
    console.log(i, done, coach, room);
    await page.waitForTimeout(3000);
  }
});
