/**
 * The camera, from outside the game.
 *
 * The founder's first note on the demo was the camera, so none of it is
 * taken on trust. `?debug=1` hangs the rig's own distance off the window
 * (`perf/stats.ts`), which is the one number every part of this lane ends
 * in: the viewport's framing, the player's pinch or wheel, the clamp that
 * keeps the lens out of the walls, and the push-in while a chore runs.
 *
 * It also saves the five sizes from CLAUDE.md section 3 for a person to look
 * at, close and pinched in, beside the reference art.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

/**
 * Mirrored from `CAMERA_FEEL` in `packages/content`: this project's tsconfig
 * does not resolve the workspace packages, and the camera's own unit tests
 * already check the rig against the real constants. If those bounds change,
 * these three numbers change with them.
 */
const ZOOM_SCALE_MIN = 0.62;
const ZOOM_SCALE_MAX = 1.9;
const CLEAR_HEIGHT = 2.95;

const SHOTS = 'docs/screens/laneA/camera';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${PROFILE})`);
  // `?debug=1` is read off the real query string, not the hash route.
  await page.goto('/?debug=1#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  // The canvas is what every gesture here is aimed at, and it mounts a beat
  // after the screen does.
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 30_000 });
  // The roommates walk off and the camera settles on its own framing.
  await page.waitForTimeout(4000);
}

/** The distance the rig is actually using, in metres. */
async function distance(page: Page): Promise<number> {
  return page.evaluate<number>('window.__roomatePerf?.cameraDistance ?? 0');
}

/** Waits for the eased distance to stop moving, then reports it. */
async function settled(page: Page): Promise<number> {
  let last = await distance(page);
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(150);
    const now = await distance(page);
    if (Math.abs(now - last) < 0.01) return now;
    last = now;
  }
  return last;
}

/** A two-finger pinch on the canvas, through the raw touch protocol. */
async function pinch(page: Page, from: number, to: number): Promise<void> {
  const canvas = page.locator('canvas').first();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('No canvas to pinch.');
  const cx = box.x + box.width / 2;
  // Above the thumb zone, so the gesture is nowhere near the stick.
  const cy = box.y + box.height * 0.35;
  const cdp = await page.context().newCDPSession(page);
  const points = (span: number): { x: number; y: number; id: number }[] => [
    { x: cx - span / 2, y: cy, id: 1 },
    { x: cx + span / 2, y: cy, id: 2 },
  ];
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: points(from),
  });
  const steps = 8;
  for (let i = 1; i <= steps; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: points(from + ((to - from) * i) / steps),
    });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

test.describe('camera', () => {
  test.setTimeout(180_000);

  test('frames the flat, and the player can zoom it', async ({ page }, info) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const size = `${view.width}x${view.height}`;
    await mkdir(SHOTS, { recursive: true });
    await openFlat(page);

    const resting = await settled(page);
    // A room, not a plan view and not a corner: the framing the screenshots
    // were approved against, give or take the player's own zoom.
    expect(resting).toBeGreaterThan(6);
    expect(resting).toBeLessThan(30);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-${size}-resting.png` });

    // Phones pinch; a desktop or an iPad in Playwright's desktop profile has
    // no touch, so it uses the wheel. Both end in the same number.
    const canvas = page.locator('canvas').first();
    if (view.width < 500) {
      await pinch(page, 120, 320);
    } else {
      await canvas.hover();
      await page.mouse.wheel(0, -1200);
    }
    const zoomedIn = await settled(page);
    expect(zoomedIn).toBeLessThan(resting - 0.5);
    expect(zoomedIn).toBeGreaterThanOrEqual(resting * ZOOM_SCALE_MIN - 0.1);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-${size}-zoomed-in.png` });

    // And back out, past the far end of the zoom, to prove the clamp holds.
    if (view.width < 500) {
      for (let i = 0; i < 4; i += 1) await pinch(page, 320, 90);
    } else {
      await page.mouse.wheel(0, 4000);
    }
    const zoomedOut = await settled(page);
    expect(zoomedOut).toBeGreaterThan(zoomedIn + 0.5);
    expect(zoomedOut).toBeLessThanOrEqual(resting * ZOOM_SCALE_MAX + 0.1);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-${size}-zoomed-out.png` });
  });

  test('never lets the zoom put the lens inside the flat', async ({ page }) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    await openFlat(page);
    const canvas = page.locator('canvas').first();

    // Everything a player can do to come closer, several times over.
    if (view.width < 500) {
      for (let i = 0; i < 6; i += 1) await pinch(page, 80, 360);
    } else {
      await canvas.hover();
      for (let i = 0; i < 6; i += 1) await page.mouse.wheel(0, -4000);
    }
    const closest = await settled(page);
    // The camera's height is sin(pitch) times its distance, and the pitch is
    // never shallower than the landscape one, so this is the whole test: at
    // this distance the lens is still above every wall and wardrobe.
    const floor = (CLEAR_HEIGHT - 0.6) / Math.sin((27 * Math.PI) / 180);
    expect(closest).toBeGreaterThan(floor);
  });

  test('one finger steers and does not zoom', async ({ page }) => {
    const view = page.viewportSize();
    if (!view || view.width >= 500) {
      test.skip(true, 'Touch only.');
      return;
    }
    await openFlat(page);
    const before = await settled(page);

    // A thumb on the stick, then a single finger dragged across the room:
    // neither is a pinch, so the framing must not budge.
    const stick = page.getByTestId('joystick');
    const box = await stick.boundingBox();
    if (box) {
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    }
    const cdp = await page.context().newCDPSession(page);
    const y = view.height * 0.35;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: view.width * 0.3, y, id: 1 }],
    });
    for (let i = 1; i <= 6; i += 1) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: view.width * (0.3 + 0.08 * i), y, id: 1 }],
      });
      await page.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();

    expect(await settled(page)).toBeCloseTo(before, 1);
  });
});
