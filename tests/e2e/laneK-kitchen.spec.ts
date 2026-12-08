/**
 * The kitchen, photographed at every playing size, and what it costs.
 *
 * Lane K rebuilt the kitchen props against the founder's prop reference
 * sheet, `docs/refs/props/sheet-03-kitchen.png`. CLAUDE.md §9 asks for
 * frames at the four playing sizes after any visual change, phone landscape
 * first, so this takes two at each: the room as a player meets it, and the
 * camera put on the worktop run so the props can actually be looked at.
 *
 * It does not walk a raccoon there. The first version of this spec did, and
 * the raccoon wedged itself on the dining chairs at every size, which cost
 * five minutes a viewport and photographed the living room. `?focus` and
 * `?distance` are the dev hooks `HouseScene` already provides for exactly
 * this, and they frame the same room the same way every run.
 *
 * `docs/GRAPHICS.md` §7 forbids claiming a frame rate from this container,
 * which renders in software and has no GPU. Draw calls and triangles are
 * recorded instead, because those are measurable from here.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const OUT = 'docs/screens/kitchen';

/**
 * What the renderer reports for the whole flat scene, with headroom.
 *
 * This is not the forty-call budget quoted in `docs/GRAPHICS.md` for the
 * street: that is the district's merged kit, measured at 24 by day. The
 * flat is a different scene and measures about 135, because the walls, the
 * four raccoons, the backdrop and the shadow pass are all in it.
 *
 * The rule lane K works to is that the kitchen must not raise that figure.
 * The thing that would raise it is a new material — parts batch by shape
 * *and* material together — and that is pinned exactly, rather than
 * approximately, by `apps/client/src/scene/props/kitchenMaterials.test.ts`.
 * This ceiling is the backstop in the running game.
 */
const SCENE_DRAW_CALL_CEILING = 140;

/**
 * The two frames the props are judged in, and how far back to stand.
 *
 * `appliances` takes in the fridge, the cooker and the sink — the north
 * wall, which is the one the fixed camera faces. `small` stands close to
 * the far end of the worktop for the kettle.
 *
 * The aim is set just *past* each subject rather than on it. The cutaway
 * dissolves whatever stands between the camera and the point it is looking
 * at, and the worktop run is between the two for most of the kitchen; a
 * frame aimed short of the kettle photographs a kettle made of dots.
 */
const FRAMES = [
  { name: 'appliances', focus: '9.5,0.7', distance: 4.5 },
  { name: 'small', focus: '11.6,3.3', distance: 4 },
] as const;

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

test('the kitchen, at this size', async ({ page }) => {
  test.setTimeout(180_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(view.width)}x${String(view.height)}`;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );

  await page.goto('/?debug=1#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  /* The roommates walk off, the tags settle and the cards animate in. */
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/flat-${size}.png` });

  const cost = await page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return { drawCalls: stats?.drawCalls ?? 0, triangles: stats?.triangles ?? 0 };
  });

  /* The second frame uses the `?room` preview rather than `#play`. In the
     game the camera follows the raccoon — `focusRef` beats `focus` in
     `HouseScene` — so no query string will point it at the kitchen while a
     player exists, and the HUD's own cards sit over that corner of the
     screen anyway. The preview has no player and no HUD, which is what
     makes it the frame the props can be judged in. */
  for (const frame of FRAMES) {
    await page.goto(
      `/?room&debug=1&focus=${frame.focus}&distance=${String(frame.distance)}`,
    );
    await expect(page.getByTestId('house-scene')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${OUT}/${frame.name}-${size}.png` });
  }

  await writeFile(
    `${OUT}/cost-${size}.json`,
    `${JSON.stringify({ size, ...cost, errors }, null, 2)}\n`,
  );

  expect(errors, `console errors at ${size}`).toEqual([]);
  expect(cost.drawCalls, `draw calls at ${size}`).toBeLessThanOrEqual(SCENE_DRAW_CALL_CEILING);
});
