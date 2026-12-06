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
 * Mirrored from `packages/content`: this project's tsconfig does not resolve
 * the workspace packages, and the camera's own unit tests already check the
 * rig against the real constants. If these change there, they change here.
 */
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
  for (let i = 0; i < 14; i += 1) {
    await page.waitForTimeout(120);
    const now = await distance(page);
    if (Math.abs(now - last) < 0.01) return now;
    last = now;
  }
  return last;
}

/** The stop the camera counts itself at. */
async function level(page: Page): Promise<string> {
  return page.evaluate<string>('window.__roomatePerf?.cameraLevel ?? ""');
}

/** How visible the marks over the world are: nameplates and the reach pips. */
async function marks(page: Page): Promise<number> {
  return page.evaluate<number>(
    'Number(getComputedStyle(document.documentElement).getPropertyValue("--world-marks") || 1)',
  );
}

/**
 * Move the camera along the ladder: phones pinch, and a desktop or an iPad
 * in Playwright's desktop profile has no touch, so it uses the wheel.
 */
async function zoom(page: Page, way: 'in' | 'out', times: number): Promise<void> {
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  if (view.width < 500) {
    for (let i = 0; i < times; i += 1) {
      await (way === 'in' ? pinch(page, 90, 330) : pinch(page, 330, 90));
    }
    return;
  }
  await page.locator('canvas').first().hover();
  for (let i = 0; i < times; i += 1) await page.mouse.wheel(0, way === 'in' ? -600 : 600);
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
  const steps = 5;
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

  test('climbs its ladder, one stop at a time, with no jumps', async ({ page }, info) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const size = `${view.width}x${view.height}`;
    await mkdir(SHOTS, { recursive: true });
    await openFlat(page);

    // The game rests at the room stop: the framing the screenshots were
    // approved against, a room rather than a plan view or a corner.
    const resting = await settled(page);
    expect(await level(page)).toBe('room');
    expect(resting).toBeGreaterThan(6);
    expect(resting).toBeLessThan(30);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-${size}-room.png` });

    // All the way down to the character stop, where a clip has to read.
    await zoom(page, 'in', 2);
    const character = await settled(page);
    expect(await level(page)).toBe('character');
    expect(character).toBeLessThan(resting - 0.5);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-${size}-character.png` });

    // And all the way up. With no world registered the flat is the ceiling,
    // so this stops at the building however hard the player pulls.
    await zoom(page, 'out', 3);
    const building = await settled(page);
    expect(await level(page)).toBe('building');
    expect(building).toBeGreaterThan(resting + 0.5);
    await page.screenshot({ path: `${SHOTS}/${info.project.name}-${size}-building.png` });

    // The marks over the world are gone by the room stop and back at the
    // character stop: on a phone they all land in one band when the camera
    // is wide, and overlap each other and the toasts.
    expect(await marks(page)).toBeLessThan(0.05);
    await zoom(page, 'in', 3);
    await settled(page);
    expect(await marks(page)).toBeGreaterThan(0.9);
  });

  test('never lets the zoom put the lens inside the flat', async ({ page }) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    await openFlat(page);
    // Everything a player can do to come closer, several times over.
    await zoom(page, 'in', 3);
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
