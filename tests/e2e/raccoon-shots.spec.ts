/**
 * The raccoon character test and the screens that show a live raccoon.
 *
 * Shoots Create, the character test, Title and Home, and prints the two
 * numbers the founder asked for: how long the GLBs take to appear on a cold
 * load, and the frame rate with raccoons on screen. The frame rate here is a
 * floor, not a phone figure: this container has no GPU and Chromium falls
 * back to SwiftShader, which renders in software.
 */

import { test, expect } from '@playwright/test';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 1,
  xp: 320,
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

const FPS = `new Promise((resolve) => {
  let frames = 0;
  const started = performance.now();
  const tick = () => { frames += 1; if (performance.now() - started < 3000) requestAnimationFrame(tick); else resolve(Math.round((frames * 1000) / (performance.now() - started))); };
  requestAnimationFrame(tick);
})`;

test('every live raccoon renders, and the numbers are printed', async ({ page }, info) => {
  test.setTimeout(180_000);
  const v = page.viewportSize();
  if (!v) throw new Error('needs a viewport');
  const size = `${v.width}x${v.height}`;
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );

  // Cold load: how long from navigation to the first raccoon pixel.
  const started = Date.now();
  await page.goto('/#create');
  await expect(page.getByTestId('create-screen')).toBeVisible();
  /*
   * One canvas, not three. The creator used to stand three live raccoons on
   * three pedestals; it now shows one you turn and three flat marks to pick
   * from, which is the right trade on a phone — three WebGL canvases on the
   * second screen of the game was the heaviest thing in the app. This
   * assertion was still counting the old three and timing out after a
   * minute.
   */
  await page.waitForFunction(
    `document.querySelectorAll('[data-testid="hero-preview"] canvas').length === 1`,
    undefined,
    { timeout: 60_000 },
  );
  const canvasMs = Date.now() - started;
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `docs/screens/shell/create-${size}.png` });
  const createFps = await page.evaluate(FPS);
  info.annotations.push({
    type: 'create',
    description: `canvas ${String(canvasMs)}ms, ${String(createFps)} fps`,
  });
  console.log(
    `CREATE ${size}: the live raccoon in ${String(canvasMs)}ms, ${String(createFps)} fps`,
  );

  // The triangle read-out is a developer instrument behind ?debug=1, so the
  // budget is measured with the flag and the screenshot is taken without it.
  await page.goto('/?debug=1#raccoon');
  await expect(page.getByTestId('character-test-screen')).toBeVisible();
  await expect(page.getByTestId('test-triangles')).not.toHaveText('—', { timeout: 30_000 });
  const triangles = await page.getByTestId('test-triangles').textContent();

  await page.goto('/#raccoon');
  await expect(page.getByTestId('character-test-screen')).toBeVisible();
  await expect(page.getByTestId('test-triangles')).toHaveCount(0);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `docs/screens/shell/character-test-${size}.png` });
  const testFps = await page.evaluate(FPS);
  console.log(`TEST ${size}: ${String(testFps)} fps, triangles ${triangles ?? 'unknown'}`);
  await page.getByTestId('test-clip-walk').click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `docs/screens/shell/character-test-walk-${size}.png` });

  await page.goto('/#title');
  await expect(page.getByTestId('title-screen')).toBeVisible();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `docs/screens/shell/title-${size}.png` });
  const titleFps = await page.evaluate(FPS);
  console.log(`TITLE ${size}: ${String(titleFps)} fps`);

  await page.goto('/#home');
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `docs/screens/shell/home-${size}.png` });

  expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
});
