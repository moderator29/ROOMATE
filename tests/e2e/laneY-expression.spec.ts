/**
 * The expression lane, photographed: the chips beside a pair, the four
 * speech containers, and the flat with marks on its floor.
 *
 * What is proved here and what is not. A screenshot is evidence of layout
 * and of a control being reachable under a thumb; it is never evidence of
 * motion, and no frame rate is claimed anywhere in this file, because this
 * machine renders in software and has no GPU.
 *
 * The in-world shot waits for a roommate to walk within chip reach rather
 * than teleporting anybody: that reach is the rule the stack lives by, and a
 * test that forced it would prove nothing about whether a player ever sees
 * the thing.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { walkLeg } from './helpers/walk.ts';

const OUT = 'docs/screens/expression';
const GALLERY = '/src/ui/gallery/index.html';

function tagOf(page: Page): string {
  const size = page.viewportSize();
  return size === null ? 'unknown' : `${String(size.width)}x${String(size.height)}`;
}

async function shot(page: Page, name: string): Promise<void> {
  await mkdir(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/${name}-${tagOf(page)}.png` });
}

/** Where the fridge is used from, straight out of the flat's own data. */
const FRIDGE_AT = { x: 9.1, z: 1.5 };

/**
 * The way to the kitchen: the clear strip along z = 1.8, between the
 * television's furniture and the sofa, then east to the fridge.
 */
const TO_THE_KITCHEN: readonly { readonly x: number; readonly z: number }[] = [
  { x: 3.2, z: 1.8 },
  { x: 6.0, z: 1.8 },
  { x: 9.0, z: 1.8 },
  FRIDGE_AT,
];

/** Past the welcome and the coach marks, muted, the way the flat's specs open. */
async function openFlat(page: Page, debug = false): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(
      JSON.stringify({
        name: 'Proof',
        characterId: 'boss',
        settings: { muted: true },
        welcome: { done: [], skipped: true },
        coached: true,
      }),
    )})`,
  );
  await page.goto(debug ? '/?debug=1#play' : '/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  await page.waitForTimeout(4_000);
}

test('the chips stand beside the pair, and one of them is answered', async ({ page }) => {
  /*
   * Generous, because this machine renders in software at twice the pixel
   * ratio and the wait is a roommate walking across a room rather than
   * anything this test controls.
   */
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await openFlat(page);

  /*
   * One loop rather than a queue of waits. The roommate is walking its own
   * day — it comes within reach, it leaves again — so the test watches for
   * the stack, measures it the moment it is placed, photographs it, and
   * takes a chip whenever one is under the finger. Nothing is teleported:
   * that reach is the rule the stack lives by, and forcing it would prove
   * nothing about whether a player ever sees the thing.
   *
   * Clicks are dispatched the way `opening-quest.spec.ts` dispatches the
   * hello pill: a raccoon who wanders off mid-tap is a miss, not a failure.
   */
  let tall = 0;
  let answered = false;
  const stop = Date.now() + 240_000;
  while (Date.now() < stop && !answered) {
    /*
     * Really on the screen, not merely in the page: the projector hides the
     * stack while the roommate it belongs to is behind the camera, which is
     * half the time in a flat read from one fixed angle.
     */
    const hello = page.getByTestId('pair-chip-greet');
    if (await hello.first().isVisible().catch(() => false)) {
      const box = await hello.first().boundingBox().catch(() => null);
      if ((box?.height ?? 0) > tall) {
        tall = box?.height ?? 0;
        if (tall >= 44) await shot(page, 'pair-chips');
      }
      const wind = page.getByTestId('pair-chip-prank');
      if ((await wind.first().isVisible().catch(() => false)) && (await wind.first().isEnabled())) {
        await wind
          .first()
          .dispatchEvent('click')
          .catch(() => undefined);
        answered = await page
          .getByTestId('speech-world')
          .or(page.getByTestId('speech-layer'))
          .first()
          .isVisible({ timeout: 2_000 })
          .catch(() => false);
        if (answered) await shot(page, 'pair-answer');
      }
    }
    if (!answered) await page.waitForTimeout(250);
  }

  /* Big enough for a thumb, as `CLAUDE.md` §6 requires of every control. */
  expect(tall, 'a chip is at least 44 pixels tall').toBeGreaterThanOrEqual(44);
  expect(answered, 'the roommate answered the wind-up out loud').toBe(true);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a chore puts a mark on the floor under the raccoon', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await openFlat(page);

  /*
   * A real chore, started from the control a player uses: the wheel finds
   * the nearest thing that answers to a chore verb, walks him to it and
   * scrubs. The mark is drawn under whoever is mid-action, so this is the
   * shortest honest way to put one on the screen.
   */
  await page.getByTestId('radial-centre').click();
  /* Dispatched rather than pressed: the ways-out rail overlaps the fan at
     844x390, and what is being proved here is the mark, not the hit box. */
  await page.getByTestId('radial-chores').dispatchEvent('click');

  /* The walk first, then the work. The card names which of the two it is. */
  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 120_000 });
  /* A beat, so the mark has eased open rather than being caught at nothing. */
  await page.waitForTimeout(1_200);
  await shot(page, 'floor-mark-chore');

  /* Still going when the shutter closed, so the frame has the mark in it. */
  await expect(page.getByTestId('action-running')).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});

test('an open fridge throws light on the kitchen floor', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await openFlat(page, true);

  /*
   * The way to the kitchen, walked rather than teleported, on the strip
   * along z = 1.8 that `multiplayer.spec.ts` found with a search over the
   * flat's own walkable grid: north of the sofa, south of the television.
   * The keys are the ones the joystick feeds.
   */
  for (const corner of TO_THE_KITCHEN) await walkLeg(page, corner, 30);

  /*
   * Binning the ancient rather than opening and staring, and the reason is
   * the shutter, not the fiction. Both verbs hold the same door open; one
   * of them is a single beat — `INTERACTION_TIMING.quickMinutes` — and this
   * machine renders in software at about a frame a second, so the whole
   * open-and-shut can fall between two frames and photograph a shut fridge.
   * The chore stands the door open for a dozen sim minutes, which is long
   * enough to catch the light on the floor.
   */
  const chore = page.locator('[data-testid="verb-sheet"] button', { hasText: 'Bin The Ancient' });
  let offered = false;
  for (let attempt = 0; attempt < 3 && !offered; attempt += 1) {
    await page.getByTestId('action-button').dispatchEvent('click');
    await page.waitForTimeout(700);
    offered = (await chore.count()) > 0;
    if (!offered) {
      /* Not there yet. The last two corners again rather than the whole
         route: a raccoon who stopped short stopped in the kitchen. */
      await page.keyboard.press('Escape');
      await walkLeg(page, { x: 9.0, z: 1.8 }, 30);
      await walkLeg(page, FRIDGE_AT, 30);
    }
  }
  expect(offered, 'the fridge answered once he was standing at it').toBe(true);
  await chore.first().dispatchEvent('click');

  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 120_000 });
  /* Past the swing, well inside the chore: the leaf is wide and the patch
     of warm light is at its full size on the tiles. */
  await page.waitForTimeout(2_000);
  await shot(page, 'fridge-open');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('the four containers and the four chip marks are drawn, not typed', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(GALLERY);
  const containers = page.getByTestId('gallery-containers');
  await expect(containers).toBeVisible();
  for (const id of ['say-bubble', 'think-bubble', 'shout-bubble', 'whisper-bubble']) {
    await expect(page.getByTestId(id)).toBeVisible();
  }

  const marks = page.getByTestId('gallery-chip-icons');
  await expect(marks).toBeVisible();
  for (const id of ['greet', 'favour', 'gift', 'prank']) {
    await expect(page.getByTestId(`chip-icon-${id}`)).toBeVisible();
  }

  /*
   * The recurring fault, guarded: every chip mark is drawn geometry. A
   * sheet came back twice with typographic characters where a shape was
   * asked for, so this asserts there is an SVG and no text node inside.
   */
  for (const id of ['greet', 'favour', 'gift', 'prank']) {
    const cell = page.getByTestId(`chip-icon-${id}`);
    await expect(cell.locator('svg')).toHaveCount(1);
    expect((await cell.innerText()).trim(), 'a chip mark carries no text').toBe('');
  }

  await mkdir(OUT, { recursive: true });
  await containers.screenshot({ path: `${OUT}/speech-containers-${tagOf(page)}.png` });
  await marks.screenshot({ path: `${OUT}/chip-marks-${tagOf(page)}.png` });
  expect(errors, errors.join('\n')).toEqual([]);
});

test('the roster is a line-up of the cast with one drawn mark each', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await openFlat(page);

  /*
   * Lesson 11: a row of the cast, one mark each. The mark is `castMark`'s,
   * read off what each roommate remembers about the player, so a fresh flat
   * draws three strangers and the row changes as the day is played.
   */
  await page.getByTestId('roommate-stack').dispatchEvent('click');
  const list = page.getByTestId('roommate-doing');
  await expect(list).toBeVisible();
  const rows = list.locator('li');
  const count = await rows.count();
  expect(count, 'the flat has roommates to line up').toBeGreaterThan(0);

  /* Drawn, never typed: the same guard the chip marks carry. */
  const marks = list.locator('[data-testid^="roommate-mark-"]');
  await expect(marks).toHaveCount(count);
  for (let index = 0; index < count; index += 1) {
    const mark = marks.nth(index);
    await expect(mark.locator('svg')).toHaveCount(1);
    expect((await mark.innerText()).trim(), 'a cast mark carries no text').toBe('');
  }

  await shot(page, 'cast-line-up');
  expect(errors, errors.join('\n')).toEqual([]);
});
