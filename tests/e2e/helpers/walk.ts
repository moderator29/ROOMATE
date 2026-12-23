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
    __roomatePerf?: {
      x: number;
      z: number;
      cameraYaw: number;
      facing: number;
      counters?: Record<string, { x: number; z: number }>;
      portals?: Record<string, { x: number; z: number }>;
      others?: Record<string, { x: number; z: number }>;
    };
  }
}

/** Screen direction of each arrow: up the screen is away from the camera. */
const KEYS: readonly { readonly key: string; readonly x: number; readonly z: number }[] = [
  { key: 'ArrowLeft', x: -1, z: 0 },
  { key: 'ArrowRight', x: 1, z: 0 },
  { key: 'ArrowUp', x: 0, z: -1 },
  { key: 'ArrowDown', x: 0, z: 1 },
];

/**
 * A screen direction in world metres, for a camera on this bearing: the
 * same turn `apps/client/src/input/useInput.ts` makes. Out of doors the
 * camera takes whichever quarter of the street is open, so the arrows are
 * re-read against the bearing it is on now.
 */
export function screenToWorld(x: number, z: number, yawDegrees: number): Where {
  const yaw = (yawDegrees * Math.PI) / 180;
  return {
    x: x * Math.cos(yaw) + z * Math.sin(yaw),
    z: -x * Math.sin(yaw) + z * Math.cos(yaw),
  };
}

/** The bearing the camera is drawn on now, in degrees. */
export async function cameraYaw(page: Page): Promise<number> {
  return page.evaluate(() => window.__roomatePerf?.cameraYaw ?? 45);
}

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

function keysFor(dx: number, dz: number, yaw: number): readonly string[] {
  const length = Math.hypot(dx, dz);
  if (length === 0) return [];
  const ux = dx / length;
  const uz = dz / length;
  return KEYS.filter((key) => {
    const world = screenToWorld(key.x, key.z, yaw);
    return world.x * ux + world.z * uz > ALIGNED;
  }).map((key) => key.key);
}

/**
 * Walk towards a point until it is within `reach` metres, or give up.
 *
 * Gives up rather than loops for ever: a raccoon wedged on a bin is a test
 * failure worth seeing, not a hung run. Returns where it actually got to, so
 * the caller can say what went wrong in its own words.
 */
export async function walkTo(page: Page, target: Where, reach = 1.4, steps = 60): Promise<Where> {
  let at = await where(page);
  let stuck = 0;
  for (let step = 0; step < steps; step += 1) {
    const dx = target.x - at.x;
    const dz = target.z - at.z;
    if (Math.hypot(dx, dz) <= reach) {
      /* The reach test polls eight times a second: let it catch up. */
      await page.waitForTimeout(400);
      return at;
    }
    /*
     * Wedged on a bench, a bin or a kerbside car, push round it: a quarter
     * turn one way for a step, and the other way the next time it sticks.
     * Straight at the target again the moment he is moving.
     */
    const side = stuck === 0 ? 0 : stuck % 2 === 1 ? 1 : -1;
    const aim = { x: dx - side * dz, z: dz + side * dx };
    const held = keysFor(side === 0 ? dx : aim.x, side === 0 ? dz : aim.z, await cameraYaw(page));
    if (held.length === 0) return at;
    for (const key of held) await page.keyboard.down(key);
    await page.waitForTimeout(STEP_MS);
    for (const key of held) await page.keyboard.up(key);
    await page.waitForTimeout(60);
    const next = await where(page);
    stuck = Math.hypot(next.x - at.x, next.z - at.z) < 0.08 ? stuck + 1 : 0;
    at = next;
  }
  await page.waitForTimeout(400);
  return at;
}

/**
 * The four keys that move along the world's own axes, not the camera's.
 *
 * `walkTo` steers with the arrows, which are diagonal because the camera
 * sits at three quarters. That is the right test for the stick, and the
 * wrong one for a long journey: holding two diagonals to go east drifts a
 * raccoon sideways into the dining chairs, and he arrives nowhere. WASD is
 * the same input one layer up, square to the flat, so a leg can be aimed
 * straight at a doorway.
 */
const AXIS = { east: 'KeyD', west: 'KeyA', south: 'KeyS', north: 'KeyW' } as const;

/** The longest one push is held while nothing moves, in milliseconds. */
const PUSH_MS = 3500;

/**
 * Walk one leg of a journey on the world axes, going round whatever blocks it.
 *
 * Straight at the corner first; if a prop stops him, try one side and then
 * the other, and go back to straight the moment he moves again. The route
 * itself is the caller's job: a leg is a straight line, and the corners are
 * what keep it out of the furniture.
 */
export async function walkLeg(
  page: Page,
  target: Where,
  bursts = 20,
  arrived = 0.35,
): Promise<Where> {
  let last = await where(page);
  let detour = 0;
  for (let burst = 0; burst < bursts; burst += 1) {
    const here = await where(page);
    const dx = target.x - here.x;
    const dz = target.z - here.z;
    if (Math.hypot(dx, dz) < arrived) return here;

    const moved = Math.hypot(here.x - last.x, here.z - last.z);
    last = here;
    detour = burst > 0 && moved < 0.1 ? (detour + 1) % 3 : 0;

    const alongX = Math.abs(dx) > Math.abs(dz);
    const straight = alongX ? (dx > 0 ? AXIS.east : AXIS.west) : dz > 0 ? AXIS.south : AXIS.north;
    const sideA = alongX ? AXIS.south : AXIS.east;
    const sideB = alongX ? AXIS.north : AXIS.west;
    const key = detour === 0 ? straight : detour === 1 ? sideA : sideB;
    await page.keyboard.down(key);
    await page.waitForTimeout(detour === 0 ? 500 : 350);
    /* A slow renderer draws a frame a second: a push it never saw is not a push. */
    await page
      .waitForFunction(
        ({ x, z }) => {
          const at = window.__roomatePerf;
          return at !== undefined && Math.hypot(at.x - x, at.z - z) > 0.3;
        },
        here,
        { timeout: PUSH_MS },
      )
      .catch(() => undefined);
    await page.keyboard.up(key);
  }
  return where(page);
}
