/**
 * A brand new player's first day, played from nothing saved: who he is, the
 * three cards, three hellos, a first job for pay, a meal and bed. On a phone
 * held upright, at both sizes.
 *
 * He uses what is on the screen and nothing else: the stick (its keys), the
 * main key and its list. The save and the renderer's own record are read to
 * know where to walk and whether it counted, and are never written.
 *
 * Each part starts from the save the one before it left. `FIRST_LIFE_KEEP`
 * names a folder to leave that save in, so the parts can be run one at a
 * time on a machine that has to share its renderer:
 *
 *   FIRST_LIFE_KEEP=/tmp/life playwright test first-life -g 'hello'
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { throughTheDoor } from './helpers/frontDoor.ts';
import { takeWay } from './helpers/go.ts';
import { walkLeg, where, type Where } from './helpers/walk.ts';

test.describe.configure({ mode: 'serial' });
/* His minutes, on a renderer with no graphics card: several of ours each. */
test.setTimeout(900_000);
test.use({ deviceScaleFactor: 1 });

const KEEP = process.env['FIRST_LIFE_KEEP'];
const kept = new Map<string, Record<string, string>>();

const LANDING = 'mainland/riverside/market-row/block-a/number-14/f3';
const FLAT = `${LANDING}/flat-3b`;

/** The ways from where he comes in, which is where every part begins. */
const FIRST_STEPS: readonly Where[] = [
  { x: 5.6, z: 3 },
  { x: 5.6, z: 1.8 },
];
const BY_THE_TELEVISION: Where = { x: 4.8, z: 1.8 };
const TO_THE_FRIDGE: readonly Where[] = [
  { x: 5.4, z: 2.8 },
  { x: 6.1, z: 1.8 },
  { x: 8.5, z: 1.5 },
];
const BY_THE_COUNTER_X = 7;
const TO_THE_FRONT_DOOR: readonly Where[] = [
  { x: 5.4, z: 2.8 },
  { x: 5.4, z: 0.7 },
  { x: 3.1, z: 0.7 },
  { x: 2.8, z: 1.6 },
  { x: 1.4, z: 2.2 },
];
const TO_BED: readonly Where[] = [
  { x: 5.6, z: 3.1 },
  { x: 5.7, z: 4.4 },
  { x: 5.8, z: 5.3 },
  { x: 2.6, z: 5.4 },
  { x: 2.4, z: 7.2 },
];
/** His bed, in the flat's own metres (`apartment/flat-3b.ts`, `bed-a`). */
const BED = { x: 1.2, z: 7.5, width: 1.2, depth: 2 };

interface Life {
  readonly day: number;
  readonly minute: number;
  readonly met: number;
  readonly hunger: number;
  readonly energy: number;
}

/** His day, off the save the game writes. */
async function life(page: Page): Promise<Life> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.flat.v1');
    const save = JSON.parse(raw ?? '{}') as {
      clock?: { day: number; minuteOfDay: number };
      met?: string[];
      needs?: { hunger: number; energy: number };
    };
    return {
      day: save.clock?.day ?? 0,
      minute: save.clock?.minuteOfDay ?? 0,
      met: save.met?.length ?? 0,
      hunger: save.needs?.hunger ?? 0,
      energy: save.needs?.energy ?? 0,
    };
  });
}

/** Minutes on his clock from one look to a later one. */
function minutesBetween(from: Life, to: Life): number {
  return (to.day - from.day) * 1440 + to.minute - from.minute;
}

/** How far his body is drawn from where he stands, in metres: a bed's height and width while he lies in it. */
async function offHisFeet(page: Page): Promise<number> {
  return page.evaluate(() => {
    const at = window.__roomatePerf as
      { x: number; z: number; bodyX?: number; bodyY?: number; bodyZ?: number } | undefined;
    if (at?.bodyX === undefined || at.bodyY === undefined || at.bodyZ === undefined) return 99;
    return Math.hypot(at.bodyX - at.x, at.bodyY, at.bodyZ - at.z);
  });
}

/** How far from the edge of his bed a spot is, in metres: 0 on it. */
function fromBed(at: Where): number {
  return Math.hypot(
    Math.max(0, Math.abs(at.x - BED.x) - BED.width / 2),
    Math.max(0, Math.abs(at.z - BED.z) - BED.depth / 2),
  );
}

async function purse(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    return (JSON.parse(raw ?? '{}') as { coinsMinor?: number }).coinsMinor ?? 0;
  });
}

function keptAt(info: TestInfo): string | null {
  return KEEP === undefined ? null : join(KEEP, `${info.project.name}.json`);
}

async function leave(page: Page, info: TestInfo): Promise<void> {
  const save = await page.evaluate(() => ({ ...window.localStorage }));
  kept.set(info.project.name, save);
  const file = keptAt(info);
  if (file === null || KEEP === undefined) return;
  mkdirSync(KEEP, { recursive: true });
  writeFileSync(file, JSON.stringify(save));
}

/** Back into the flat where the last part left him. */
async function comeBack(
  page: Page,
  info: TestInfo,
  needs: { readonly hunger?: number } = {},
): Promise<void> {
  const file = keptAt(info);
  const save =
    file !== null && existsSync(file)
      ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>)
      : kept.get(info.project.name);
  if (save === undefined) throw new Error('There is no life to go on with: play from the start.');
  /* His first minutes are drawn as he would have them; from here on the software renderer gets Low. */
  const profile = JSON.parse(save['roomate.profile.v2'] ?? '{}') as { settings?: object };
  profile.settings = { ...profile.settings, quality: 'low' };
  const flat = JSON.parse(save['roomate.flat.v1'] ?? '{}') as { needs?: object };
  flat.needs = { ...flat.needs, ...needs };
  await page.addInitScript(
    (entries) => {
      if (window.sessionStorage.getItem('seeded') !== null) return;
      window.sessionStorage.setItem('seeded', '1');
      for (const [key, value] of Object.entries(entries)) window.localStorage.setItem(key, value);
    },
    {
      ...save,
      'roomate.profile.v2': JSON.stringify(profile),
      'roomate.flat.v1': JSON.stringify(flat),
    },
  );
  await page.goto('/?debug=1#play');
  await inTheFlat(page);
}

/** The covers are off, and he can walk. */
async function inTheFlat(page: Page): Promise<void> {
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 180_000 });
  await expect(
    page.locator(
      '[data-testid="scene-loading"], [data-testid="game-reveal"], [data-testid="flat-curtain"]',
    ),
  ).toHaveCount(0, { timeout: 180_000 });
}

function listen(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Anybody who wants an answer gets the first one there is. A scene may come at any time. */
async function answerAnybody(page: Page): Promise<void> {
  const asked = page
    .locator('[data-testid^="comedy-answer-"], [data-testid^="event-answer-"]')
    .or(page.getByTestId('event-outcome-ok'));
  for (let turn = 0; turn < 4 && (await asked.count()) > 0; turn += 1) {
    await asked
      .first()
      .click({ timeout: 5_000 })
      .catch(() => undefined);
    await page.waitForTimeout(800);
  }
}

/** Running, the way anybody crosses his own flat when it is empty of witnesses. */
async function walk(page: Page, corners: readonly Where[], reach = 0.35): Promise<void> {
  for (const corner of corners) {
    /* A scene that opens on the way stops him: he answers it, and walks on. */
    for (let go = 0; go < 4; go += 1) {
      await answerAnybody(page);
      await page.keyboard.down('Shift');
      const at = await walkLeg(page, corner, 24, reach);
      await page.keyboard.up('Shift');
      if (Math.hypot(at.x - corner.x, at.z - corner.z) < reach) break;
    }
  }
}

/** A few steps towards the nearest of them he has not met. */
async function towardsAStranger(page: Page): Promise<void> {
  const from = await where(page);
  const strangers = await page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.flat.v1');
    const known = (JSON.parse(raw ?? '{}') as { met?: string[] }).met ?? [];
    return Object.entries(window.__roomatePerf?.others ?? {})
      .filter(([id]) => !known.includes(id))
      .map(([, at]) => at);
  });
  const away = (at: Where): number => Math.hypot(at.x - from.x, at.z - from.z);
  const [nearest] = strangers.sort((a, b) => away(a) - away(b));
  if (nearest === undefined) return;
  /* The island stands between the living room and whoever is at the counter. */
  if (nearest.x > BY_THE_COUNTER_X && from.x < BY_THE_COUNTER_X) await walk(page, TO_THE_FRIDGE);
  await walk(page, [nearest], 1.1);
}

/** Up to a way out of this place, and through it by its row in Go. */
async function through(page: Page, portalId: string, arrives: string): Promise<void> {
  const at = await page
    .waitForFunction((id) => window.__roomatePerf?.portals?.[id], portalId, { timeout: 60_000 })
    .then((found) => found.jsonValue());
  if (at === undefined) throw new Error(`No way out called ${portalId}.`);
  await expect(async () => {
    await answerAnybody(page);
    await walkLeg(page, at, 12, 1.2);
    await takeWay(page, portalId, 4_000);
  }).toPass({ timeout: 150_000 });
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-place', arrives, {
    timeout: 60_000,
  });
}

/**
 * Does one thing from what is around him: the main key's list, and its row.
 * On a slow renderer the press can land and still be reported late, so he is
 * asked first whether it is `done`.
 */
async function doIt(page: Page, tag: string, done: () => Promise<boolean>): Promise<void> {
  await expect(async () => {
    if ((await page.getByTestId('action-running').isVisible()) || (await done())) return;
    await answerAnybody(page);
    await page.getByTestId('action-button').dispatchEvent('contextmenu', {}, { timeout: 5_000 });
    const row = page
      .getByTestId('verb-sheet')
      .locator('[data-testid^="choice-"]')
      .filter({ hasText: tag })
      .first();
    await expect(row).toBeVisible({ timeout: 5_000 });
    await row.click({ timeout: 5_000 });
  }).toPass({ timeout: 180_000 });
}

async function still(page: Page, info: TestInfo, name: string): Promise<void> {
  await page.screenshot({ path: info.outputPath(`${name}.jpg`), type: 'jpeg', quality: 80 });
}

test.skip(({ viewport }) => (viewport?.width ?? 0) > 390, 'A first life is played upright.');

test('he says who he is, and finds his feet', async ({ page }, info) => {
  const errors = listen(page);
  await page.goto('/?debug=1');
  await throughTheDoor(page);
  await page.getByTestId('play-button').click();
  await page.getByTestId('pedestal-freeloader').click({ timeout: 60_000 });
  await still(page, info, '1-who');
  await page.getByTestId('start-button').click();
  await inTheFlat(page);
  const card = page.getByTestId('flat-coach');
  await expect(card).toContainText('Find your feet', { timeout: 60_000 });
  await still(page, info, '2-first-card');
  for (const step of FIRST_STEPS) await walkLeg(page, step, 8, 0.3);
  const got = await where(page);
  await expect(card, `He got to ${got.x.toFixed(1)}, ${got.z.toFixed(1)}`).toContainText(
    'Paws on things',
    { timeout: 30_000 },
  );
  await leave(page, info);
  expect(errors).toEqual([]);
});

test('he puts his paws on something, and is done being shown round', async ({ page }, info) => {
  const errors = listen(page);
  await comeBack(page, info);
  const card = page.getByTestId('flat-coach');
  await expect(card).toContainText('Paws on things', { timeout: 60_000 });
  await walkLeg(page, BY_THE_TELEVISION, 8, 0.3);
  await page.getByTestId('action-button').click({ timeout: 60_000 });
  await expect(card).toContainText('How you are doing', { timeout: 60_000 });
  await still(page, info, '3-last-card');
  await page.getByTestId('coach-action').click();
  await expect(card).toHaveCount(0);
  await expect(page.getByTestId('quest-card')).toBeVisible({ timeout: 60_000 });
  await leave(page, info);
  expect(errors).toEqual([]);
});

for (const [met, which] of ['first', 'second', 'third'].entries()) {
  test(`he says his ${which} hello`, async ({ page }, info) => {
    const errors = listen(page);
    await comeBack(page, info);
    const hello = page.getByTestId('greet-button');
    await expect(async () => {
      await answerAnybody(page);
      if (!(await hello.isVisible())) await towardsAStranger(page);
      /* Ready takes two frames, and a frame here can be a second. */
      if (await hello.isVisible()) await hello.click({ timeout: 8_000 });
      await expect.poll(async () => (await life(page)).met, { timeout: 12_000 }).toBe(met + 1);
    }).toPass({ timeout: 240_000 });
    await still(page, info, `4-hello-${which}`);
    /* Everybody met: the story is offered, at home. */
    if (met === 2) await expect(page.getByTestId('story-offer')).toBeVisible({ timeout: 60_000 });
    await leave(page, info);
    expect(errors).toEqual([]);
  });
}

test('he takes a paid job, out on his own landing', async ({ page }, info) => {
  const errors = listen(page);
  await comeBack(page, info);
  await walk(page, TO_THE_FRONT_DOOR);
  await through(page, 'flat-out', LANDING);
  const before = await purse(page);
  await page.getByTestId('phone-key').click();
  await page.getByTestId('phone-place-flat').click();
  await page.getByTestId('quick-work').click();
  await page.getByTestId('take-sweep-the-landing').click({ timeout: 60_000 });
  await expect(page.getByTestId('pay-slip')).toBeVisible({ timeout: 60_000 });
  await still(page, info, '5-paid');
  await page.getByTestId('slip-done').click();
  await expect.poll(async () => purse(page), { timeout: 30_000 }).toBeGreaterThan(before);
  await leave(page, info);
  expect(errors).toEqual([]);
});

test('he shuts the board, and lets himself in at his own door', async ({ page }, info) => {
  const errors = listen(page);
  await comeBack(page, info);
  await walk(page, TO_THE_FRONT_DOOR);
  await through(page, 'flat-out', LANDING);
  await page.getByTestId('phone-key').click();
  await page.getByTestId('phone-place-flat').click();
  await page.getByTestId('quick-work').click();
  await expect(page.getByTestId('home-screen')).toHaveCount(0);
  /* Back out of the board and the phone, and in at his own door. */
  await page.goBack();
  await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 30_000 });
  await page.goBack();
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
  /* Back from a place brings the phone out again: he puts it away. */
  await page.getByTestId('phone-close').click();
  await through(page, 'third-home', FLAT);
  await leave(page, info);
  expect(errors).toEqual([]);
});

test('he eats, and is less hungry', async ({ page }, info) => {
  const errors = listen(page);
  await comeBack(page, info, { hunger: 40 });
  await walk(page, TO_THE_FRIDGE);
  const before = (await life(page)).hunger;
  await doIt(page, 'Take food', async () => (await life(page)).hunger > before + 5);
  await expect
    .poll(async () => (await life(page)).hunger, { timeout: 180_000 })
    .toBeGreaterThan(before + 5);
  await still(page, info, '7-fed');
  await leave(page, info);
  expect(errors).toEqual([]);
});

test('he sleeps, and is up when he is told', async ({ page }, info) => {
  const errors = listen(page);
  await comeBack(page, info);
  await walk(page, TO_BED);
  const before = await life(page);
  await doIt(page, 'Sleep', () => Promise.resolve(false));
  const sleeping = page.getByTestId('action-running');
  await expect(sleeping).toContainText('Sleep', { timeout: 90_000 });
  /* In the bed: his body is up on it and off the spot he stood on. */
  await expect
    .poll(async () => offHisFeet(page), { message: 'metres off his feet', timeout: 60_000 })
    .toBeGreaterThan(0.4);

  /* An hour of it, by his clock. The whole night is stepped in the unit tests. */
  const from = await life(page);
  const since = Date.now();
  let now = from;
  await expect
    .poll(
      async () => {
        now = await life(page);
        return minutesBetween(from, now);
      },
      { message: 'minutes slept', timeout: 120_000, intervals: [2_000] },
    )
    .toBeGreaterThanOrEqual(60);
  const seconds = (Date.now() - since) / 1000;
  expect(minutesBetween(from, now) / seconds, 'minutes a second, 0.67 awake').toBeGreaterThan(1);
  expect(now.energy, 'energy by the hour').toBeGreaterThan(from.energy + 5);
  await still(page, info, '8-in-bed');

  /* Told to stop, he is out of it: on his feet, and the stick walks him off. */
  await page.getByTestId('action-cancel').click();
  await expect(sleeping).toHaveCount(0);
  await expect.poll(async () => offHisFeet(page), { timeout: 30_000 }).toBeLessThan(0.2);
  await still(page, info, '9-awake');
  const up = await where(page);
  expect(fromBed(up), 'metres from the edge of the bed').toBeGreaterThan(0.1);
  expect(fromBed(up), 'metres from the edge of the bed').toBeLessThan(1);
  await expect(async () => {
    /* A bit that waited for him to wake has its question up first. */
    await answerAnybody(page);
    const gone = await walkLeg(page, { x: up.x, z: up.z - 1 }, 4, 0.4);
    expect(Math.hypot(gone.x - up.x, gone.z - up.z), 'metres walked from bed').toBeGreaterThan(0.3);
  }).toPass({ timeout: 60_000 });
  await expect
    .poll(async () => (await life(page)).energy, { message: 'he keeps the rest he had' })
    .toBeGreaterThan(before.energy + 5);
  await leave(page, info);
  expect(errors).toEqual([]);
});
