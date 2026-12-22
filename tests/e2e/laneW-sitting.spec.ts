/**
 * A seated raccoon is seated: measured, not described.
 *
 * The founder photographed his raccoon on a dining chair on 8 December and
 * said *"it's not looking like it's even sitting down it's like is leg is
 * on top the chair not sitting down"*. He was right, and the cause was
 * geometry rather than animation: the seat a chair offered was worked out
 * as 0.78 of the chair's **whole** height, back included, which put it a
 * quarter of a metre above the slab the props draw; and the raccoon's own
 * origin was dropped a token five centimetres below that, while the `sit`
 * clip holds his hips 0.227 m above his origin. Between them he floated
 * with his feet at seat height — legs on top of the chair.
 *
 * So this reads the two numbers that settle it, off the posed skeleton,
 * on both seats in the flat:
 *
 * - his **hips** are on the seat, not hovering over it;
 * - his **toes** are below the seat, on their way to the floor, not resting
 *   level with his backside.
 *
 * `sofa-sit.spec.ts` guards the other half — the angle of his spine, which
 * says he is sitting up rather than folded flat — and the two together are
 * the whole of what "he is sitting on it" means from the flat's camera.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk.ts';
import { openVerbs } from './helpers/verbs.ts';

const OUT = 'docs/screens/sitting';

/**
 * The two seats, their surfaces in metres, and the floor to walk to.
 *
 * The chair's surface is `REST.seat.chairSurfaceY`; the sofa's is the
 * authored anchor on the sofa in `flat-3b.ts`. Written out rather than
 * imported, because a Playwright spec is compiled on its own and does not
 * resolve the workspace packages — and a number copied here that drifts
 * from the data fails this test, which is the right way round.
 */
const SEATS = [
  /* The dining chairs, and the sofa's two cushions. He takes whichever is
     free — a roommate may already be in one — so the test asks only that he
     ended up on one of them, which is what says he is on the furniture
     rather than beside it. */
  {
    name: 'chair',
    stand: { x: 7.6, z: 3.1 },
    seats: [
      { x: 6.4, z: 2.5 },
      { x: 7.6, z: 2.5 },
      { x: 6.4, z: 3.9 },
      { x: 7.6, z: 3.9 },
    ],
    surfaceY: 0.445,
  },
  {
    name: 'sofa',
    stand: { x: 4.6, z: 2.6 },
    seats: [
      { x: 3.72, z: 3.84 },
      { x: 4.68, z: 3.84 },
    ],
    surfaceY: 0.52,
  },
] as const;

/** How far above the seat his hips may be before he is perched, in metres. */
const HOVER_M = 0.08;
/** How far below the seat his lowest toe has to hang. */
const DANGLE_M = 0.1;
/**
 * How far his origin ends up below the seat's surface: `sitDropFor` in
 * `restFit.ts` for The Boss, 1.408 m x his build of 1.05, so 1.478 x
 * `REST.sitHipShare` less `REST.sitHipOverSeatM`. Was `REST.sitSink`, one
 * number for every body, until people came in sizes on 14 December. A
 * frame counts as him being down only once the settle has taken him within
 * two centimetres of there — before that he is still on his way onto it,
 * and after it he is standing up again.
 */
const SINK_M = 0.241;
const SETTLED_M = 0.02;

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  // A cold dev server re-optimises and reloads the page under the test.
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('hud')).toBeVisible();
}

/** Each frame: the clip drawn, where the body is, the hips and lowest toe. */
type Frame = [string, number, number, number, number, number];

/**
 * Starts recording the body the renderer draws, one entry a frame.
 *
 * In the page rather than over the wire: the settle onto a cushion takes
 * six tenths of a second, and a round trip for each reading would sample a
 * handful of the frames in it. The read-out is typed here rather than
 * imported — a spec is compiled on its own and does not resolve the
 * workspace packages — and only the fields this spec reads are named.
 */
async function watchBody(page: Page): Promise<void> {
  await page.evaluate(() => {
    const seen: Frame[] = [];
    (globalThis as unknown as Record<string, unknown>)['__sitWatch'] = seen;
    const tick = (): void => {
      const s = window.__roomatePerf as
        | {
            bodyPose?: string;
            bodyY?: number;
            bodyHipY?: number;
            bodyToeY?: number;
            bodyX?: number;
            bodyZ?: number;
          }
        | undefined;
      if (s !== undefined) {
        seen.push([
          s.bodyPose ?? '',
          s.bodyY ?? -1,
          s.bodyHipY ?? -1,
          s.bodyToeY ?? -1,
          s.bodyX ?? 0,
          s.bodyZ ?? 0,
        ]);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

async function watched(page: Page): Promise<Frame[]> {
  return page.evaluate(
    () => (globalThis as unknown as Record<string, unknown>)['__sitWatch'] as Frame[],
  );
}

/** Taps Sit Down where he stands, through the sheet when it opens one. */
async function sitDown(page: Page): Promise<void> {
  const button = page.getByTestId('action-button');
  await expect(button).toBeVisible({ timeout: 30_000 });
  await openVerbs(page);
  const sheet = page.getByTestId('verb-sheet');
  const sit = sheet.getByRole('button', { name: /sit/i }).first();
  await sit.click();
  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 30_000 });
}

for (const seat of SEATS) {
  test(`he sits on ${seat.name} rather than on top of it`, async ({ page }, info) => {
    test.setTimeout(900_000);
    await mkdir(OUT, { recursive: true });

    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

    await openFlat(page);
    await walkTo(page, seat.stand, 0.8, 80);
    await watchBody(page);
    await sitDown(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/${seat.name}-${info.project.name}.png` });
    await page.waitForTimeout(3500);

    const down = (await watched(page)).filter(
      ([pose, y]) => pose === 'sit' && y >= seat.surfaceY - SINK_M - SETTLED_M,
    );
    expect(down.length, 'he never spent a frame on the seat').toBeGreaterThan(4);

    const last = down[down.length - 1];
    if (last === undefined) throw new Error('nothing recorded');
    const away = Math.min(
      ...seat.seats.map((spot) => Math.hypot(last[4] - spot.x, last[5] - spot.z)),
    );
    expect(
      away,
      `he settled ${away.toFixed(2)} m from the nearest ${seat.name} seat, at ` +
        `${last[4].toFixed(2)}, ${last[5].toFixed(2)}`,
    ).toBeLessThan(0.12);

    const hips = Math.max(...down.map(([, , hipY]) => hipY));
    expect(
      hips - seat.surfaceY,
      `his hips are ${(hips - seat.surfaceY).toFixed(3)} m above the seat: he is perched on it`,
    ).toBeLessThan(HOVER_M);
    expect(hips, 'his hips are under the seat').toBeGreaterThan(seat.surfaceY - HOVER_M);

    const toes = Math.max(...down.map(([, , , toeY]) => toeY));
    expect(
      seat.surfaceY - toes,
      `his lowest toe is ${toes.toFixed(3)} m up, and the seat is at ` +
        `${seat.surfaceY.toFixed(3)}: his legs are on top of the furniture`,
    ).toBeGreaterThan(DANGLE_M);

    expect(errors, errors.join('\n')).toEqual([]);
  });
}
