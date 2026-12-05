import { test, expect } from '@playwright/test';

const PROFILE = {
  name: 'Player_001', characterId: 'boss', personality: 'chill', created: true,
  coinsMinor: 125_000, level: 1, xp: 320,
  settings: { soundVolume: 0.8, musicVolume: 0.5, muted: false, quality: 'auto', reducedMotion: false },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: ['hello','account','character','world','household','move','interact','needs','quest','interface','freeplay'], skipped: false },
};

test('three screens', async ({ page }, info) => {
  test.setTimeout(120_000);
  const v = page.viewportSize();
  if (!v) throw new Error('needs a viewport');
  const size = `${v.width}x${v.height}`;
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  info.annotations.push({ type: 'size', description: size });

  await page.goto('/#create');
  await expect(page.getByTestId('create-screen')).toBeVisible();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `docs/screens/shell/create-${size}.png` });

  await page.goto('/#title');
  await expect(page.getByTestId('title-screen')).toBeVisible();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `docs/screens/shell/title-${size}.png` });

  await page.goto('/#home');
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `docs/screens/shell/home-${size}.png` });

  expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
});
