/**
 * Walking a raccoon across a place, with the keys a player would use.
 *
 * The journey to a stall is the point of the venue tests, so they walk it
 * rather than teleporting: the arrow keys go into the same input the
 * joystick feeds, the mover does the collision, and the test only steers.
 *
 * The camera sits at three quarters, so the arrows are diagonal in world
 * metres — left is minus X and plus Z. Rather than hard-code that in every
 * test, the direction wanted is decomposed onto the four key vectors and
 * whichever ones point that way are held down together, which is exactly
 * what a thumb on the stick does.
 *
 * `?debug=1` is what makes it possible to know when the raccoon has arrived:
 * the renderer hangs its own stats record off the window there, and nowhere
 * else, so nothing is attached on a page a player can reach.
 */

import type { Page } from '@playwright/test';

/**
 * What `?debug=1` hangs off the page's window.
 *
 * Declared here rather than imported: a Playwright spec is compiled on its
 * own and does not resolve the workspace packages. Only the two fields the
 * walk reads are named, so this cannot drift into a second copy of the
 * renderer's whole stats record.
 */
declare global {
  interface Window {
    __roomatePerf?: { x: number; z: number };
  }
}

/** World direction of each arrow, before normalising. */
const KEYS: readonly { readonly key: string; readonly x: number; readonly z: number }[] = [
  { key: 'ArrowLeft', x: -1, z: 1 },
  { key: 'ArrowRight', x: 1, z: -1 },
  { key: 'ArrowUp', x: -1, z: -1 },
  { key: 'ArrowDown', x: 1, z: 1 },
];

/** How closely a key has to point the right way before it is held. */
const ALIGNED = 0.35;
/**
 * One push of the stick, in milliseconds.
 *
 * Long enough that the round trip to read the position back is not most of
 * the cost: under software rendering at twice the pixel ratio, a short step
 * spent more time being measured than being walked, and a fifteen metre
 * walk took minutes.
 */
const STEP_MS = 450;

export interface Where {
  readonly x: number;
  readonly z: number;
}

/** Where the raccoon is standing, in the current place's own metres. */
export async function where(page: Page): Promise<Where> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf;
    return { x: stats?.x ?? 0, z: stats?.z ?? 0 };
  });
}

function keysFor(dx: number, dz: number): readonly string[] {
  const length = Math.hypot(dx, dz);
  if (length === 0) return [];
  const ux = dx / length;
  const uz = dz / length;
  return KEYS.filter((key) => {
    const scale = Math.SQRT1_2;
    return key.x * scale * ux + key.z * scale * uz > ALIGNED;
  }).map((key) => key.key);
}

/**
 * Walk towards a point until it is within `reach` metres, or give up.
 *
 * Gives up rather than loops for ever: a raccoon wedged on a bin is a test
 * failure worth seeing, not a hung run. Returns where it actually got to, so
 * the caller can say what went wrong in its own words.
 */
export async function walkTo(
  page: Page,
  target: Where,
  reach = 1.4,
  steps = 60,
): Promise<Where> {
  let at = await where(page);
  for (let step = 0; step < steps; step += 1) {
    const dx = target.x - at.x;
    const dz = target.z - at.z;
    if (Math.hypot(dx, dz) <= reach) {
      /* The reach test polls eight times a second: let it catch up. */
      await page.waitForTimeout(400);
      return at;
    }
    const held = keysFor(dx, dz);
    if (held.length === 0) return at;
    for (const key of held) await page.keyboard.down(key);
    await page.waitForTimeout(STEP_MS);
    for (const key of held) await page.keyboard.up(key);
    await page.waitForTimeout(60);
    at = await where(page);
  }
  await page.waitForTimeout(400);
  return at;
}
