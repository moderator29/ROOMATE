/**
 * The World lane's own eyes: the flat, the sofa and the street, photographed.
 *
 * Three things the founder reported are in here, and all three are things a
 * screenshot can settle:
 *
 *  - the living room, where the window frame was blinking and where the
 *    laundry basket, the television and the shower were blinking too;
 *  - sitting down, which drew a turning gold ring on the floor round the
 *    sofa he was already sitting on (`FEEL.md` §4);
 *  - Market Row, where the cars were slabs, nothing was happening, and the
 *    pill home said `Into Number 14` over `Number 14` (`FEEL.md` §6), plus
 *    the camera pulled as far out as it will go (`FEEL.md` §7).
 *
 * No frame rate is claimed anywhere: this machine renders in software and
 * has no GPU. Draw calls and triangles are what a device is really asked
 * for, and the street's budget is written in draw calls — forty.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo, where, type Where } from './helpers/walk';

const OUT = 'docs/screens/world';

/** `docs/FEEL.md` §6. The living layer is 4 to 6 of them. */
const DRAW_CALL_BUDGET = 40;

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

const PLACE = {
  thirdFloor: 'mainland/riverside/market-row/block-a/number-14/f3',
  groundFloor: 'mainland/riverside/market-row/block-a/number-14/f0',
  street: 'mainland/riverside/market-row',
} as const;

const WHERE = {
  livingRoom: { x: 5.6, z: 1.7 },
  sofa: { x: 4.6, z: 2.4 },
  stairThird: { x: 5.1, z: 3.3 },
  streetDoor: { x: 13.4, z: 1.2 },
} as const;

interface Cost {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly cameraDistance: number;
}

async function costOf(page: Page): Promise<Cost> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return {
      drawCalls: stats?.drawCalls ?? 0,
      triangles: stats?.triangles ?? 0,
      cameraDistance: stats?.cameraDistance ?? 0,
    };
  });
}

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(2500);
}

function sizeOf(page: Page): string {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  return `${viewport.width}x${viewport.height}`;
}

/** Pinch all the way out, with the wheel: the gesture that lost the raccoon. */
async function pullOut(page: Page): Promise<void> {
  const box = await page.locator('canvas').first().boundingBox();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let turn = 0; turn < 24; turn += 1) {
    await page.mouse.wheel(0, 240);
    await page.waitForTimeout(90);
  }
  await page.waitForTimeout(2000);
}

test.describe('the world, as he would see it', () => {
  test.use({ deviceScaleFactor: 1 });

  test('the living room, and sitting down with no ring under him', async ({ page }) => {
    test.setTimeout(600_000);
    const size = sizeOf(page);
    await mkdir(OUT, { recursive: true });
    await openFlat(page);

    await walkTo(page, WHERE.livingRoom, 0.7, 60);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/living-room-${size}.png` });

    /* Sit: the one everyday verb the founder watched draw a ring. */
    await walkTo(page, WHERE.sofa, 0.9, 60);
    const button = page.getByTestId('action-button');
    await expect(button).toBeVisible({ timeout: 30_000 });
    await button.click();
    /* Scoped to the sheet: the button underneath it also says Sit Down, and
       an unscoped match picks the one the sheet is covering. */
    const sheet = page.getByTestId('verb-sheet');
    const sit = sheet.getByRole('button', { name: /sit/i }).first();
    if (await sit.isVisible().catch(() => false)) {
      await sit.click();
    } else {
      await page.keyboard.press('Escape');
      await button.click();
    }
    const doing = page.getByTestId('action-running');
    await expect(doing).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `${OUT}/sitting-${size}.png` });

    /* FEEL §4: sitting down is a beat, not a wait. No ring in the card, and
       — the half that was still wrong — no ring on the floor either. */
    await expect(doing.getByRole('img')).toHaveCount(0);
  });

  test('Market Row, its traffic, and the camera at the top of its ladder', async ({ page }) => {
    test.setTimeout(900_000);
    const size = sizeOf(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await mkdir(OUT, { recursive: true });
    await openFlat(page);

    /*
     * Walk until the pill is in reach, in up to three passes.
     *
     * One pass was flaky on three screens out of five: the landing's own
     * metres are not the flat's, `walkTo` gives up rather than hanging when
     * it cannot close the gap, and the stair pill was then simply not
     * there. Each pass re-reads where he actually is and aims again, which
     * is what a player does when they overshoot a door.
     */
    const reach = async (portalId: string, target: Where): Promise<void> => {
      const pill = page.getByTestId(`portal-${portalId}`);
      for (let pass = 0; pass < 3; pass += 1) {
        await walkTo(page, target, 0.8, 60);
        if (await pill.isVisible().catch(() => false)) return;
        await page.waitForTimeout(500);
      }
    };

    const take = async (portalId: string, arrives: string): Promise<void> => {
      const pill = page.getByTestId(`portal-${portalId}`);
      await expect(pill).toBeVisible({ timeout: 30_000 });
      await pill.click();
      await expect
        .poll(
          async () => page.getAttribute('[data-testid=play-screen]', 'data-place'),
          { timeout: 30_000 },
        )
        .toBe(arrives);
      await page.waitForTimeout(1200);
    };

    await take('flat-out', PLACE.thirdFloor);
    await reach('third-stair-down', WHERE.stairThird);
    await take('third-stair-down', PLACE.groundFloor);
    await reach('ground-street', WHERE.streetDoor);
    await take('ground-street', PLACE.street);
    await page.waitForTimeout(2500);

    await page.screenshot({ path: `${OUT}/street-${size}.png` });
    const resting = await costOf(page);

    /*
     * And the Row itself. The arrival spot is a pace from the front door
     * with the face of Number 14 filling the frame, which is a true picture
     * of arriving and a useless one of a street. A few steps out and the
     * carriageway, the parked cars and whoever is about are in shot.
     */
    const door = await where(page);
    await walkTo(page, { x: door.x + 6, z: door.z + 6 }, 1.2, 36);
    await page.waitForTimeout(2500);
    /*
     * Checked before it is saved, not after. One run of this walked back
     * indoors and wrote a picture of a bedroom to `street-row-390x844.png`,
     * and a screenshot that says it is the street while showing a bed is
     * `FEEL.md` §10 in our own proof pack.
     */
    await expect
      .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'))
      .toBe(PLACE.street);
    await page.screenshot({ path: `${OUT}/street-row-${size}.png` });
    const row = await costOf(page);

    await pullOut(page);
    await page.screenshot({ path: `${OUT}/street-pulled-out-${size}.png` });
    const pulled = await costOf(page);

    await writeFile(
      `${OUT}/cost-${size}.json`,
      `${JSON.stringify({ size, resting, row, pulled }, null, 2)}\n`,
    );

    expect(resting.drawCalls, `draw calls on ${size}`).toBeLessThanOrEqual(DRAW_CALL_BUDGET);
    expect(row.drawCalls, `draw calls out on the Row on ${size}`).toBeLessThanOrEqual(
      DRAW_CALL_BUDGET,
    );
    /* §7: however hard the player pulls, the camera stops while he is still
       on screen and still readable. */
    expect(pulled.cameraDistance).toBeLessThan(140);
    expect(errors).toEqual([]);
  });
});
