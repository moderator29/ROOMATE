/**
 * Stands in every room of the game where a player arrives in it, on an
 * upright phone, and fails when one costs more than `ROOM_BUDGET`.
 *
 *   pnpm perf:rooms --keep /tmp/rooms --build      # once: the build it walks in
 *   flock -o -w 7000 /tmp/roomate-render.lock pnpm perf:rooms --keep /tmp/rooms --part 1/4
 *
 * `--only riverside-international,forkyard` looks at those alone. Draws are
 * counted at the WebGL calls and not made, so a room takes seconds here; what
 * a card would be handed is exact, and no frame rate is measured or claimed.
 */

import { interiorAt, SEED_PLACES } from '../../packages/content/src/index.ts';
import { flag, has, launch, seedScript } from './browser.ts';
import { COUNTER } from './glCounter.ts';
import { roomFaults, shareOf, usual } from './roomBudget.ts';
import { tripBuild } from './tripBuild.ts';

const HERE =
  "window.__trip.load.getState().stage === 'ready' && !window.__trip.usePlace.getState().placing && !document.querySelector('[data-testid=game-reveal]')";
/** After the door opens: long enough for the people and the late things to be in. */
const SETTLE_MS = Number(flag('settle') ?? '7000');
const LOOK_MS = 1500;

const only = flag('only')?.split(',');
const rooms = shareOf(
  SEED_PLACES.filter(
    ({ id, status }) =>
      status === 'open' &&
      interiorAt(id) !== undefined &&
      (only === undefined || only.some((name) => id.endsWith(`/${name}`))),
  ),
  flag('part'),
);
if (rooms.length === 0) throw new Error('No room by that name.');

const server = await tripBuild(flag('keep'), has('build'));
const browser = await launch();
let over = 0;
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  await context.addInitScript(COUNTER);
  await context.addInitScript(seedScript('medium'));
  const page = await context.newPage();
  await page.goto(`${server.url}?debug=1&hour=12#play`, { waitUntil: 'commit' });
  await page.waitForFunction('window.__trip !== undefined', undefined, { timeout: 60_000 });
  await page.evaluate('window.__frameCost.dry = true');
  await page.waitForFunction(HERE, undefined, { timeout: 90_000 });
  for (const { id, name } of rooms) {
    const where = JSON.stringify(id);
    await page.evaluate(
      `window.__trip.usePlace.getState().placeAt(${where}, window.__trip.arrival(${where}))`,
    );
    await page.waitForTimeout(400);
    await page.waitForFunction(HERE, undefined, { timeout: 60_000 });
    await page.waitForTimeout(SETTLE_MS);
    const frames = await page.evaluate<[number, number][]>(`(async () => {
      const c = window.__frameCost; c.log = []; c.on = true;
      await new Promise((r) => setTimeout(r, ${String(LOOK_MS)}));
      c.on = false;
      /* The first was already under way. */
      return c.log.slice(1).filter(([calls]) => calls > 0);
    })()`);
    const at = await page.evaluate<string>('window.__trip.usePlace.getState().place');
    const room = { id, frames: at === id ? frames : [] };
    const { calls, triangles } = usual(room);
    const faults = roomFaults(room);
    if (faults.length > 0) over += 1;
    console.log(
      `${faults.length === 0 ? 'ok  ' : 'OVER'} ${String(triangles).padStart(8)} ${String(calls).padStart(4)}  ${name}${faults.length === 0 ? '' : `: ${faults.join(' ')}`}`,
    );
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(`${String(rooms.length - over)} of ${String(rooms.length)} rooms within budget.`);
process.exitCode = over === 0 ? 0 : 1;
